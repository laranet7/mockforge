import { All, Controller, NotFoundException, Param, Req, Res, UnsupportedMediaTypeException } from '@nestjs/common';
import { ApiExcludeController } from '@nestjs/swagger';
import type { Request, Response } from 'express';
import { setTimeout } from 'node:timers/promises';
import { CollectionsService } from '../collections/collections.service';
import { generate, matchRule, networkOutcome } from './response-controls';
import { hasNoBody } from './mock-definition';
import { MocksService } from './mocks.service';

import { PublicRoute } from '../auth/admin-auth';
import { RuntimeAccessService } from '../runtime-access/runtime-access';

@PublicRoute()
@ApiExcludeController()
@Controller('mock')
export class MockRuntimeController {
  constructor(private readonly mocks: MocksService, private readonly collections: CollectionsService, private readonly access: RuntimeAccessService) {}

  @All(':projectSlug/:environmentSlug/*path')
  async dispatch(@Param('projectSlug') projectSlug: string, @Param('environmentSlug') environmentSlug: string,
    @Req() req: Request, @Res() res: Response): Promise<void> {
    // Match the literal raw path; active static definitions have exact-method precedence.
    await this.access.authorize(projectSlug, environmentSlug, req.get('x-mock-api-key'));
    const path = '/' + req.path.split('/').slice(4).join('/');
    const endpoint = await this.mocks.tryResolve(projectSlug, environmentSlug, req.method, path);
    if (endpoint) {
      const network = networkOutcome(endpoint.delayMs, endpoint.jitterMs, endpoint.failureRate, endpoint.failureStatus);
      if (network.delay > 0) await setTimeout(network.delay);
      if (res.destroyed) return;
      if (network.failure) { res.status(network.failure).json({ statusCode: network.failure, message: 'Simulated network failure' }); return; }
      const selected = matchRule(endpoint.rules, req) ?? endpoint;
      res.set(endpoint.headers).status(selected.statusCode);
      if (hasNoBody(selected.statusCode)) res.end();
      else res.type('application/json').end(JSON.stringify(selected.responseMode === 'generated' ? generate(selected.response) : selected.response));
      return;
    }
    const scope = await this.collections.match(projectSlug, environmentSlug, path);
    if (!scope) throw new NotFoundException('Mock endpoint not found');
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
