import 'reflect-metadata';
import { Test } from '@nestjs/testing';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { cpSync, mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { PrismaClient } from '@prisma/client';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { execFileSync } from 'node:child_process';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { configureApp } from '../src/configure-app';
import { encodeRecord, queryRecords } from '../src/collections/collection-data';

const original = process.env.DATABASE_URL;
const authBefore = process.env.MOCKFORGE_ADMIN_PASSWORD;
const dir = mkdtempSync(join(tmpdir(), 'mockforge-phase2-'));
let app: NestExpressApplication;
let count = 0;
const api = () => request(app.getHttpServer());
async function start() {
  const mod = await Test.createTestingModule({ imports: [AppModule] }).compile();
  const a = mod.createNestApplication<NestExpressApplication>({ bodyParser: false, logger: false });
  configureApp(a); await a.init(); return a;
}
beforeAll(async () => {
  process.env.MOCKFORGE_ADMIN_PASSWORD = '';
  process.env.DATABASE_URL = 'file:' + join(dir, 'data.db').replace(/\\/g, '/');
  const prisma = join(dirname(require.resolve('prisma/package.json')), 'build/index.js');
  execFileSync(process.execPath, [prisma, 'migrate', 'deploy', '--schema', 'prisma/schema.prisma'], { env: { ...process.env, RUST_LOG: 'info' }, stdio: 'pipe' });
  app = await start();
}, 30000);
afterAll(async () => { await app?.close(); if (authBefore === undefined) delete process.env.MOCKFORGE_ADMIN_PASSWORD; else process.env.MOCKFORGE_ADMIN_PASSWORD = authBefore; rmSync(dir, { recursive: true, force: true }); if (original === undefined) delete process.env.DATABASE_URL; else process.env.DATABASE_URL = original; });
async function namespace() {
  const slug = 'demo-' + (++count);
  const p = (await api().post('/api/projects').send({ name: 'Demo', slug }).expect(201)).body;
  const ep = '/api/projects/' + p.id + '/environments';
  const e = (await api().post(ep).send({ name: 'Dev', slug: 'dev' }).expect(201)).body;
  return { p, e, ep, prefix: ep + '/' + e.id, runtime: '/mock/' + slug + '/dev' };
}
const seed = [{ id: 1, name: 'Notebook', price: 90, category: 'Tech' }, { id: 'two', name: 'Monitor', price: 40, category: 'Tech' }, { id: 3, name: 'Chair', price: 30, category: 'Home' }];
async function collection(n: Awaited<ReturnType<typeof namespace>>, records: unknown[] = seed) {
  const body = (await api().post(n.prefix + '/collections').send({ name: 'Products', basePath: '/api/products', initialRecords: records }).expect(201)).body;
  return { management: n.prefix + '/collections/' + body.id, runtime: n.runtime + '/api/products', id: body.id };
}

describe('Phase 2 migration upgrade', () => {
  it('adds generic collections to a Phase 1 database without changing saved static responses', async () => {
    const legacy = join(dir, 'legacy');
    mkdirSync(join(legacy, 'migrations'), { recursive: true });
    cpSync('prisma/schema.prisma', join(legacy, 'schema.prisma'));
    for (const file of ['migration_lock.toml', '20261216000100_projects_environments', '20261216000200_mock_endpoints']) {
      cpSync(join('prisma/migrations', file), join(legacy, 'migrations', file), { recursive: true });
    }
    const url = 'file:' + join(legacy, 'legacy.db').replace(/\\/g, '/');
    const prisma = join(dirname(require.resolve('prisma/package.json')), 'build/index.js');
    const deploy = (schema: string) => execFileSync(process.execPath, [prisma, 'migrate', 'deploy', '--schema', schema], { env: { ...process.env, DATABASE_URL: url, RUST_LOG: 'info' }, stdio: 'pipe' });
    deploy(join(legacy, 'schema.prisma'));
    const db = new PrismaClient({ datasourceUrl: url });
    try {
      const project = await db.project.create({ data: { name: 'Legacy', slug: 'legacy' } });
      const environment = { id: 'legacy-env' }, endpoint = { id: 'legacy-endpoint' };
      await db.$executeRaw`INSERT INTO Environment (id, projectId, name, slug, updatedAt) VALUES (${environment.id}, ${project.id}, 'Dev', 'dev', CURRENT_TIMESTAMP)`;
      await db.$executeRaw`INSERT INTO MockEndpoint (id, environmentId, name, method, path, responseJson, updatedAt) VALUES (${endpoint.id}, ${environment.id}, 'Preserved', 'GET', '/legacy', '{"preserved":true}', CURRENT_TIMESTAMP)`;
      await db.$disconnect();
      deploy('prisma/schema.prisma');
      expect(await db.mockEndpoint.findUnique({ where: { id: endpoint.id } })).toMatchObject({ responseJson: '{"preserved":true}', environmentId: environment.id });
      expect(await db.collection.count()).toBe(0);
    } finally { await db.$disconnect(); }
  }, 30000);
});
describe('Phase 2 collection management', () => {
  it('creates a collection, scopes it and exposes seed/current counts', async () => {
    const n = await namespace(); const c = await collection(n); const other = await namespace();
    await api().get(c.management).expect(200).expect(r => { expect(r.body.recordCount).toBe(3); expect(r.body.initialCount).toBe(3); expect(r.body.seedJson).toBeUndefined(); });
    await api().get(n.prefix + '/collections').expect(200).expect(r => expect(r.body).toHaveLength(1));
    await api().get(other.prefix + '/collections/' + c.id).expect(404);
    await api().patch(other.prefix + '/collections/' + c.id).send({ name: 'Bad' }).expect(404);
    await api().get(other.prefix + '/collections/' + c.id + '/records/1').expect(404);
    await api().delete(other.prefix + '/collections/' + c.id).expect(404);
    await api().delete(n.ep + '/' + n.e.id).expect(409);
    await api().patch(c.management).send({ name: 'Updated', enabled: false }).expect(200);
    await api().get(c.runtime).expect(404);
    await api().patch(c.management).send({ enabled: true, basePath: '/products' }).expect(200);
    await api().get(n.runtime + '/products').expect(200);
    await api().get(c.runtime).expect(404);
    await api().delete(c.management).expect(204);
    await api().delete(n.ep + '/' + n.e.id).expect(204);
  });
  it('rejects overlapping paths, duplicate seeds and invalid collections atomically', async () => {
    const n = await namespace(); await collection(n);
    for (const basePath of ['/api/products', '/api/products/special', '/api']) {
      await api().post(n.prefix + '/collections').send({ name: 'Duplicate', basePath }).expect(409);
    }
    await api().post(n.prefix + '/collections').send({ name: 'Duplicate IDs', basePath: '/ids', initialRecords: [{ id: 1 }, { id: '1' }] }).expect(409);
    await api().post(n.prefix + '/collections').send({ name: 'Bad path', basePath: '/api/..' }).expect(400);
    await api().post(n.prefix + '/collections').send({ name: 'Bad seed', basePath: '/bad', initialRecords: [null] }).expect(400);
    await api().get(n.prefix + '/collections').expect(200).expect(r => expect(r.body).toHaveLength(1));
    const other = await namespace(); await collection(other);
  });
  it('manages records and restores exactly the original snapshot', async () => {
    const c = await collection(await namespace());
    await api().get(c.management + '/records?pageSize=2').expect(200).expect(r => { expect(r.body.total).toBe(3); expect(r.body.items).toHaveLength(2); });
    await api().post(c.management + '/records').send({ id: 'new', name: 'Pencil' }).expect(201);
    await api().put(c.management + '/records/1').send({ name: 'Updated' }).expect(200, { id: 1, name: 'Updated' });
    await api().delete(c.management + '/records/two').expect(204);
    await api().post(c.management + '/reset').send({}).expect(200).expect(r => expect(r.body.recordCount).toBe(3));
    await api().get(c.runtime + '/1').expect(200, seed[0]);
    await api().get(c.runtime + '/two').expect(200, seed[1]);
    await api().get(c.runtime + '/new').expect(404);
  });
});
describe('Phase 2 stateful HTTP runtime', () => {
  it('supports CRUD, immutable IDs, generated IDs, and persistence after restart', async () => {
    const c = await collection(await namespace(), []);
    const created = await api().post(c.runtime).send({ name: 'New', price: 20 }).expect(201);
    const id = created.body.id;
    expect(created.headers.location).toBe(c.runtime + '/' + id);
    await api().get(c.runtime + '/' + id).expect(200, { id, name: 'New', price: 20 });
    await api().patch(c.runtime + '/' + id).send({ price: 25 }).expect(200, { id, name: 'New', price: 25 });
    await api().put(c.runtime + '/' + id).send({ name: 'Replacement' }).expect(200, { id, name: 'Replacement' });
    await api().patch(c.runtime + '/' + id).send({ id: 'other' }).expect(400);
    await app.close(); app = await start();
    await api().get(c.runtime + '/' + id).expect(200, { id, name: 'Replacement' });
    await api().delete(c.runtime + '/' + id).expect(204);
    await api().get(c.runtime + '/' + id).expect(404);
  });
  it('filters, searches, sorts and paginates with stable metadata', async () => {
    const c = await collection(await namespace());
    const r = await api().get(c.runtime + '?filter.category=Tech&sort=price&order=desc&pageSize=1&page=2').expect(200, [seed[1]]);
    expect(r.headers['x-total-count']).toBe('2');
    expect(r.headers['x-page']).toBe('2');
    expect(r.headers['x-page-size']).toBe('1');
    await api().get(c.runtime + '?q=CHAIR').expect(200, [seed[2]]);
    await api().get(c.runtime + '?pageSize=101').expect(400);
    await api().get(c.runtime + '?order=bad').expect(400);
    await api().get(c.runtime + '?page=1&page=2').expect(400);
  });
  it('prioritizes active static mocks, respects namespaces, rejects invalid writes and unsupported methods', async () => {
    const n = await namespace(), c = await collection(n), other = await namespace(), d = await collection(other, [{ id: 1, name: 'Other' }]);
    const stat = (await api().post(n.prefix + '/endpoints').send({ name: 'Override', method: 'GET', path: '/api/products/1', response: { override: true } }).expect(201)).body;
    await api().get(c.runtime + '/1').expect(200, { override: true });
    await api().patch(n.prefix + '/endpoints/' + stat.id).send({ enabled: false }).expect(200);
    await api().get(c.runtime + '/1').expect(200, seed[0]);
    await api().get(d.runtime + '/1').expect(200, { id: 1, name: 'Other' });
    await api().post(c.runtime).send({ id: 1, name: 'Duplicate' }).expect(409);
    await api().post(c.runtime).send({ id: 'bad/id' }).expect(400);
    await api().post(c.runtime).send({ name: 'x'.repeat(16500) }).expect(400);
    await api().post(c.runtime).type('text').send('bad').expect(415);
    await api().post(c.runtime + '/1').send({}).expect(405);
    await api().delete(c.runtime).expect(405);
    await api().get(c.runtime + '/').expect(404);
    await api().get(c.runtime + '/a/b').expect(404);
    await api().get(c.runtime + '/1').expect(200, seed[0]);
  });
  it('preserves literal JSON keys without prototype mutation', async () => {
    const c = await collection(await namespace(), []);
    const payload = '{"id":"literal","__proto__":{"polluted":true},"constructor":"data"}';
    await api().post(c.runtime).type('json').send(payload).expect(201);
    const result = await api().get(c.runtime + '/literal').expect(200);
    expect(JSON.parse(result.text)).toEqual(JSON.parse(payload));
    expect(({} as Record<string, unknown>)['polluted']).toBeUndefined();
  });
});
describe('Generic data unit checks', () => {
  it('validates IDs, rejects mutations and sorts missing fields after values', () => {
    expect(() => encodeRecord({ id: [] })).toThrow();
    expect(() => encodeRecord({ id: '2' }, { id: 2 }, true)).toThrow();
    const data = queryRecords([{ id: 1 }, { id: 2, price: 3 }, { id: 3, price: 7 }], { sort: 'price', order: 'desc' });
    expect(data.items.map(x => x['id'])).toEqual([3, 2, 1]);
  });
});
