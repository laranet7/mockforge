import 'reflect-metadata';
import { Test } from '@nestjs/testing';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { mkdtempSync, rmSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { execFileSync } from 'node:child_process';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { configureApp } from '../src/configure-app';
import { encodeHeaders, encodeResponse, createDefinition } from '../src/mocks/mock-definition';

const prismaEntry = join(dirname(require.resolve('prisma/package.json')), 'build', 'index.js');
const envBefore = process.env.DATABASE_URL;
const authBefore = process.env.MOCKFORGE_ADMIN_PASSWORD;
const corsBefore = process.env.CORS_ORIGINS;
let dir: string;
let app: NestExpressApplication;
let counter = 0;
const api = () => request(app.getHttpServer());
const createApp = async () => {
  const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
  const instance = moduleRef.createNestApplication<NestExpressApplication>({ bodyParser: false, logger: false });
  configureApp(instance);
  await instance.init();
  return instance;
};
const migrate = () => execFileSync(process.execPath, [prismaEntry, 'migrate', 'deploy', '--schema', 'prisma/schema.prisma'], { env: { ...process.env, RUST_LOG: 'info' }, encoding: 'utf8', stdio: 'pipe' });
async function namespace() {
  const slug = `project-${++counter}`;
  const p = (await api().post('/api/projects').send({ name: 'Synthetic project', slug }).expect(201)).body as {id: string; slug: string};
  const envs = `/api/projects/${p.id}/environments`;
  const e = (await api().post(envs).send({ name: 'Development', slug: 'dev' }).expect(201)).body as {id: string};
  return { p, e, envs, endpoints: `${envs}/${e.id}/endpoints`, runtime: `/mock/${slug}/dev` };
}
const definition = { name: 'List products', method: 'GET', path: '/api/products', response: [{ id: 1, name: 'Demo' }] };

beforeAll(async () => {
  process.env.MOCKFORGE_ADMIN_PASSWORD = '';
  dir = mkdtempSync(join(tmpdir(), 'mockforge-e2e-'));
  process.env.DATABASE_URL = `file:${join(dir, 'test.db').replace(/\\/g, '/')}`;
  process.env.CORS_ORIGINS = 'http://localhost:4200';
  app = await createApp();
}, 30000);
afterAll(async () => {
  await app?.close();
  if (dir) rmSync(dir, { recursive: true, force: true });
  if (authBefore === undefined) delete process.env.MOCKFORGE_ADMIN_PASSWORD; else process.env.MOCKFORGE_ADMIN_PASSWORD = authBefore;
  if (envBefore === undefined) delete process.env.DATABASE_URL; else process.env.DATABASE_URL = envBefore;
  if (corsBefore === undefined) delete process.env.CORS_ORIGINS; else process.env.CORS_ORIGINS = corsBefore;
});

describe('00001 and 00002: foundation and SQLite', () => {
  it('serves liveness with no database, no sensitive headers, and a clean 404', async () => {
    expect(existsSync(join(dir, 'test.db'))).toBe(false);
    const response = await api().get('/health').expect(200, { status: 'ok' });
    expect(response.headers['x-powered-by']).toBeUndefined();
    const missing = await api().get('/missing').expect(404);
    expect(missing.text).not.toMatch(/stack|node_modules/);
  });
  it('applies all versioned migrations to a fresh file and can redeploy', async () => {
    expect(migrate()).toContain('7 migrations');
    expect(existsSync(join(dir, 'test.db'))).toBe(true);
    expect(migrate()).toContain('No pending migrations');
    await api().get('/api/projects').expect(200, []);
  }, 30000);
  it('publishes a management OpenAPI document and interactive UI', async () => {
    await api().get('/docs').expect(200);
    const res = await api().get('/docs-json').expect(200);
    expect(res.body.paths['/api/projects'].post).toBeDefined();
    expect(res.body.paths['/api/projects/{projectId}/environments/{environmentId}/endpoints'].post).toBeDefined();
  });
});

describe('00003: projects and environments', () => {
  it('creates, lists, retrieves, renames and deletes empty resources', async () => {
    const n = await namespace();
    await api().get(`/api/projects/${n.p.id}`).expect(200).expect(res => expect(res.body.slug).toBe(n.p.slug));
    await api().get('/api/projects').expect(200).expect(res => expect(res.body.some((p: {id: string}) => p.id === n.p.id)).toBe(true));
    await api().get(n.envs).expect(200).expect(res => expect(res.body[0].id).toBe(n.e.id));
    await api().patch(`/api/projects/${n.p.id}`).send({ name: 'Renamed' }).expect(200).expect(res => expect(res.body.name).toBe('Renamed'));
    await api().patch(`${n.envs}/${n.e.id}`).send({ slug: 'staging' }).expect(200).expect(res => expect(res.body.slug).toBe('staging'));
    await api().delete(`/api/projects/${n.p.id}`).expect(409);
    await api().delete(`${n.envs}/${n.e.id}`).expect(204);
    await api().delete(`/api/projects/${n.p.id}`).expect(204);
    await api().get(`/api/projects/${n.p.id}`).expect(404);
  });
  it('rejects duplicates and malformed fields; the same environment slug is legal in another project', async () => {
    const a = await namespace(); const b = await namespace();
    await api().post('/api/projects').send({ name: 'Duplicate', slug: a.p.slug }).expect(409);
    await api().post(a.envs).send({ name: 'Duplicate', slug: 'dev' }).expect(409);
    expect(b.e.id).not.toBe(a.e.id);
    for (const body of [{ name: '  ', slug: 'valid' }, { name: 'A', slug: 'Bad slug' }, { name: 'A', slug: 'ok', extra: true }]) {
      await api().post('/api/projects').send(body).expect(400);
    }
    await api().patch(`/api/projects/${a.p.id}`).send({ name: null }).expect(400);
    await api().patch(`/api/projects/${a.p.id}`).send({}).expect(400);
  });
  it('scopes reads, writes and deletes by project', async () => {
    const a = await namespace(); const b = await namespace();
    const other = `${a.envs}/${b.e.id}`;
    await api().get(other).expect(404);
    await api().patch(other).send({ name: 'Forbidden' }).expect(404);
    await api().delete(other).expect(404);
    await api().get(`${b.envs}/${b.e.id}`).expect(200);
    await api().get('/api/projects/unknown/environments').expect(404);
  });
});

describe('00004: static mocks', () => {
  it('creates and serves nested literal JSON, queries, status and headers', async () => {
    const n = await namespace();
    const created = await api().post(n.endpoints).send({ ...definition, statusCode: 201, headers: { 'X-Mock-Version': '1' } }).expect(201);
    expect(created.body.response).toEqual(definition.response);
    expect(created.body.responseJson).toBeUndefined();
    const result = await api().get(`${n.runtime}/api/products?limit=2`).expect(201);
    expect(result.body).toEqual(definition.response);
    expect(result.headers['x-mock-version']).toBe('1');
    await api().get(`${n.endpoints}/${created.body.id}`).expect(200);
    await api().get(n.endpoints).expect(200).expect(res => expect(res.body).toHaveLength(1));
    await api().get(`${n.runtime}/api/products/`).expect(404);
    await api().get(`${n.runtime}/api/Products`).expect(404);
    await api().get(`${n.runtime}/api/%70roducts`).expect(404);
    await api().post(`${n.runtime}/api/products`).send({}).expect(404);
  });
  it('supports five HTTP methods and a configured error, without mutating records', async () => {
    const n = await namespace();
    for (const method of ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'] as const) {
      await api().post(n.endpoints).send({ ...definition, method, statusCode: method === 'DELETE' ? 404 : 200, response: { method } }).expect(201);
      const call = api()[method.toLowerCase() as 'get'|'post'|'put'|'patch'|'delete'](`${n.runtime}/api/products`);
      await call.expect(method === 'DELETE' ? 404 : 200, { method });
    }
    await api().get(n.endpoints).expect(200).expect(res => expect(res.body).toHaveLength(5));
  });
  it('handles arrays, scalars, null, literal JSON property names and no-content responses', async () => {
    const n = await namespace();
    for (const [index, value] of [false, 0, '', null, ['a'], JSON.parse('{"constructor":1,"__proto__":{"safe":true}}')].entries()) {
      const path = `/value/${index}`;
      await api().post(n.endpoints).send({ ...definition, path, response: value }).expect(201);
      const response = await api().get(`${n.runtime}${path}`).expect(200);
      expect(JSON.parse(response.text)).toEqual(value);
    }
    await api().post(n.endpoints).send({ ...definition, path: '/empty', statusCode: 204, response: null }).expect(201);
    await api().get(`${n.runtime}/empty`).expect(204).expect(res => expect(res.text).toBe(''));
    await api().post(n.endpoints).send({ ...definition, path: '/bad-empty', statusCode: 204 }).expect(400);
  });
  it('isolates endpoints by namespace, prevents duplicates and rejects cross-project writes', async () => {
    const a = await namespace(); const b = await namespace();
    const first = (await api().post(a.endpoints).send(definition).expect(201)).body;
    await api().post(a.endpoints).send(definition).expect(409);
    await api().post(b.endpoints).send({ ...definition, response: ['other'] }).expect(201);
    await api().get(`${a.runtime}/api/products`).expect(200, definition.response);
    await api().get(`${b.runtime}/api/products`).expect(200, ['other']);
    await api().get(`${b.endpoints}/${first.id}`).expect(404);
    await api().patch(`${b.endpoints}/${first.id}`).send({ enabled: false }).expect(404);
    await api().delete(`${b.endpoints}/${first.id}`).expect(404);
    await api().delete(`${a.envs}/${a.e.id}`).expect(409);
    const env2 = (await api().post(a.envs).send({ name: 'QA', slug: 'qa' }).expect(201)).body;
    await api().post(`${a.envs}/${env2.id}/endpoints`).send({ ...definition, response: ['qa'] }).expect(201);
    await api().get(`/mock/${a.p.slug}/qa/api/products`).expect(200, ['qa']);
  });
  it('validates input, safe headers, limits, body size, origin and host', async () => {
    const n = await namespace();
    for (const extra of [{ path: '/api/:bad-parameter' }, { path: '/api/../product' }, { path: '/a/' }, { method: 'TRACE' }, { statusCode: 100 }, { statusCode: 600 }, { delayMs: -1 }, { delayMs: 5001 }, { statusCode: null }, { enabled: null }, { headers: { 'Set-Cookie': 'a=1' } }, { headers: { 'x-test': 'bad\r\nline' } }, { headers: { 'Content-Length': '0' } }, { response: 'x'.repeat(131073) }]) {
      await api().post(n.endpoints).send({ ...definition, ...extra }).expect(400);
    }
    const { response: _, ...withoutResponse } = definition;
    await api().post(n.endpoints).send(withoutResponse).expect(400);
    await api().post(n.endpoints).send({ ...definition, response: 'x'.repeat(270000) }).expect(413);
    await api().post(n.endpoints).send({ ...definition, response: JSON.parse('['.repeat(40) + '0' + ']'.repeat(40)) }).expect(400);
    await api().post('/api/projects').type('form').send({ name: 'A', slug: 'form' }).expect(415);
    await api().post('/api/projects').set('Origin', 'http://untrusted.example').send({ name: 'A', slug: 'origin' }).expect(403);
    await api().get('/health').set('Host', 'untrusted.example').expect(403);
    const cors = await api().options('/api/projects').set('Origin', 'http://localhost:4200').set('Access-Control-Request-Method', 'POST').expect(204);
    expect(cors.headers['access-control-allow-origin']).toBe('http://localhost:4200');
  });
  it('updates, disables, reenables and persists endpoints across a restarted application and repeated migrations', async () => {
    const n = await namespace();
    const id = (await api().post(n.endpoints).send(definition).expect(201)).body.id;
    await api().patch(`${n.endpoints}/${id}`).send({ enabled: false }).expect(200);
    await api().get(`${n.runtime}/api/products`).expect(404);
    await api().patch(`${n.endpoints}/${id}`).send({ enabled: true, response: { persisted: true }, delayMs: 100 }).expect(200);
    await app.close();
    expect(migrate()).toContain('No pending migrations');
    app = await createApp();
    const start = performance.now();
    await api().get(`${n.runtime}/api/products`).expect(200, { persisted: true });
    expect(performance.now() - start).toBeGreaterThanOrEqual(90);
    await api().patch(`${n.endpoints}/${id}`).send({ response: null }).expect(200).expect(res => expect(res.body.response).toBeNull());
    await api().get(`${n.runtime}/api/products`).expect(200).expect(res => expect(res.text).toBe('null'));
    await api().delete(`${n.endpoints}/${id}`).expect(204);
    await api().get(`${n.runtime}/api/products`).expect(404);
  }, 30000);
});

describe('Mock definition unit checks', () => {
  it('validates and encodes response values and headers', () => {
    expect(encodeResponse(false)).toBe('false');
    expect(encodeResponse(null)).toBe('null');
    expect(() => encodeResponse(undefined)).toThrow();
    expect(encodeHeaders({ 'X-Test': 'ok' })).toBe('{"x-test":"ok"}');
    expect(() => encodeHeaders({ 'X-Test': 'a', 'x-test': 'b' })).toThrow();
    expect(createDefinition(definition)).toMatchObject({ enabled: true, statusCode: 200, delayMs: 0 });
  });
});
