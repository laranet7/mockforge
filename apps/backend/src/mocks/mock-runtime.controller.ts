import { All, Controller, NotFoundException, Param, Req, Res, UnsupportedMediaTypeException } from '@nestjs/common';
import { ApiExcludeController } from '@nestjs/swagger';
import type { Request, Response } from 'express';
import { setTimeout } from 'node:timers/promises';
import { CollectionsService } from '../collections/collections.service';
import { renderTemplate } from '../phase-five/request-template';
import { OutboundService } from '../phase-five/outbound';
import { generate, matchRule, networkOutcome } from './response-controls';
import { hasNoBody } from './mock-definition';
import { MocksService } from './mocks.service';

import { MetricsService } from '../phase-six/metrics';
import { InspectorService } from '../phase-four/inspector';
import { MockAuthenticationService } from '../phase-four/mock-auth';
import { PublicRoute } from '../auth/admin-auth';
import { RuntimeAccessService } from '../runtime-access/runtime-access';

@PublicRoute()
@ApiExcludeController()
@Controller('mock')
export class MockRuntimeController {
  constructor(private readonly mocks: MocksService, private readonly collections: CollectionsService, private readonly access: RuntimeAccessService, private readonly inspector: InspectorService, private readonly auth: MockAuthenticationService, private readonly outbound:OutboundService, private readonly metrics:MetricsService) {}

  @All(':projectSlug/:environmentSlug/*path')
  async dispatch(@Param('projectSlug') projectSlug: string, @Param('environmentSlug') environmentSlug: string,
    @Req() req: Request, @Res() res: Response): Promise<void> {
    // Match the literal raw path; active static definitions have exact-method precedence.
    const path = '/' + req.path.split('/').slice(4).join('/');
    const env = await this.access.resolve(projectSlug, environmentSlug);
    if (env) { this.inspector.capture(env, req, res, path); this.metrics.capture(env, req, res); }
    await this.access.authorize(env, req.get('x-mock-api-key'));
    if (env && await this.auth.dispatch(env, req, res, path)) return;
    const endpoint = await this.mocks.tryResolve(projectSlug, environmentSlug, req.method, path);
    if (endpoint) {
      res.locals['metricRoute'] = endpoint.method + ' ' + endpoint.path;
      res.locals['mockVariant'] = endpoint.path.includes(':')?'parameterized':'static';
      const network = networkOutcome(endpoint.delayMs, endpoint.jitterMs, endpoint.failureRate, endpoint.failureStatus);
      if (network.delay > 0) await setTimeout(network.delay);
      if (res.destroyed) return;
      if (network.failure) { res.locals['mockVariant'] = 'network-failure'; res.status(network.failure).json({ statusCode: network.failure, message: 'Simulated network failure' }); return; }
      const rule = matchRule(endpoint.rules, req, endpoint.params);
      const sequence = !rule && endpoint.sequence.length ? await this.mocks.advance(endpoint.id,endpoint.environmentId,endpoint.sequence,endpoint.sequenceMode) : null;
      const selected = rule ?? sequence?.step ?? endpoint;
      if(sequence) res.locals['mockVariant']='sequence-'+(sequence.index+1);
      if (rule) res.locals['mockVariant'] = 'rule-' + (endpoint.rules.indexOf(rule) + 1);
      const payload = selected.responseMode === 'generated' ? generate(selected.response) : selected.responseMode === 'template' ? renderTemplate(selected.response,req,endpoint.params) : selected.response;
      res.set(endpoint.headers).status(selected.statusCode);
      if (hasNoBody(selected.statusCode)) res.end();
      else res.type('application/json').end(JSON.stringify(payload));
      return;
    }
    const scope = await this.collections.match(projectSlug, environmentSlug, path);
    if (!scope) { if(env&&await this.outbound.proxy(env,req,res,path))return; throw new NotFoundException('Mock endpoint not found'); }
    res.locals['mockVariant'] = 'collection';
    res.locals['metricRoute'] = 'Collection ' + scope.basePath;
    const { projectId: p, environmentId: e, collectionId: c, key } = scope;
    if (['POST','PUT','PATCH'].includes(req.method) && !req.is('application/json')) {
      throw new UnsupportedMediaTypeException('Use application/json for record mutations');
    }
    if (req.method === 'GET') {
      if (key !== undefined) { res.json(await this.collections.getRecord(p, e, c, key)); return; }
      const result = await this.collections.listRecords(p, e, c, req.query);
      res.set({ 'x-total-count': String(result.total), 'x-page': String(result.page), 'x-page-size': String(result.pageSize) }).json(result.items);
      return;
    }
    if (key === undefined && req.method === 'POST') {
      const record = await this.collections.createRecord(p, e, c, req.body);
      res.status(201).set('Location', pathForRecord(req.path, record['id'])).json(record);
      return;
    }
    if (key !== undefined && (req.method === 'PUT' || req.method === 'PATCH')) {
      res.json(await this.collections.updateRecord(p, e, c, key, req.body, req.method === 'PATCH')); return;
    }
    if (key !== undefined && req.method === 'DELETE') {
      await this.collections.deleteRecord(p, e, c, key); res.status(204).end(); return;
    }
    res.set('Allow', key === undefined ? 'GET, POST' : 'GET, PUT, PATCH, DELETE').status(405).json({ statusCode: 405, message: 'Method not allowed for this collection route' });
  }
}

function pathForRecord(path: string, id: unknown): string { return path + '/' + encodeURIComponent(String(id)); }
