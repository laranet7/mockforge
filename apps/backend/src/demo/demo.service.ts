import { Injectable } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { DatabaseService } from '../database/database.service';
import { parseSeed, settings } from '../collections/collection-data';
import { createDefinition } from '../mocks/mock-definition';

// Fixed, synthetic examples; never accept data, paths, IDs or credentials from the caller.
const definitions = [
  createDefinition({ name: 'List countries', method: 'GET', path: '/api/countries',
    response: [{ code: 'CL', name: 'Chile' }, { code: 'AR', name: 'Argentina' }] }),
  createDefinition({ name: 'Check availability', method: 'GET', path: '/api/availability',
    response: { available: true }, rules: [{ when: { query: { state: 'missing' } }, statusCode: 404, response: { message: 'Not found' } }] }),
  createDefinition({ name: 'Generate customers', method: 'GET', path: '/api/customers', responseMode: 'generated',
    response: { $generate: 'repeat', count: 3, template: { id: { $generate: 'uuid' }, name: { $generate: 'name' }, email: { $generate: 'email' } } } }),
  createDefinition({ name: 'Slow service', method: 'GET', path: '/api/slow', response: { ok: true },
    delayMs: 300, jitterMs: 200, failureRate: 0, failureStatus: 503 }),
];
const collection = settings({ name: 'Products', basePath: '/api/products', enabled: true });
const records = parseSeed([
  { id: 1, name: 'Demo notebook', price: 90, category: 'Tech' },
  { id: 2, name: 'Demo monitor', price: 40, category: 'Tech' },
]);

@Injectable()
export class DemoService {
  constructor(private readonly db: DatabaseService) {}

  async create() {
    const suffix = randomUUID().replace(/-/g, '').slice(0, 16);
    const slug = 'demo-store-' + suffix;
    return this.db.$transaction(async tx => {
      const project = await tx.project.create({ data: { name: 'Demo store · ' + suffix.slice(0, 6), slug } });
      const environment = await tx.environment.create({ data: { name: 'Development', slug: 'dev', projectId: project.id } });
      await tx.mockEndpoint.createMany({ data: definitions.map(definition => ({ ...definition, environmentId: environment.id })) });
      const products = await tx.collection.create({ data: { ...collection, environmentId: environment.id, seedJson: JSON.stringify(records.map(row => row.value)) } });
      await tx.mockRecord.createMany({ data: records.map(({ recordKey, dataJson }) => ({ collectionId: products.id, recordKey, dataJson })) });
      return { project, environment };
    });
  }
}
