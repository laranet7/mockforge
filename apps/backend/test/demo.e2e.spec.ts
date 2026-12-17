import 'reflect-metadata';
import { Test } from '@nestjs/testing';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { execFileSync } from 'node:child_process';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { configureApp } from '../src/configure-app';
import { DatabaseService } from '../src/database/database.service';

const dir = mkdtempSync(join(tmpdir(), 'mockforge-demo-'));
const previous = { DATABASE_URL: process.env.DATABASE_URL, MOCKFORGE_ADMIN_PASSWORD: process.env.MOCKFORGE_ADMIN_PASSWORD, MOCKFORGE_ADMIN_USERNAME: process.env.MOCKFORGE_ADMIN_USERNAME };
const password = 'synthetic-demo-test-password';
let app: NestExpressApplication;
let db: DatabaseService;
let cookie: string;
const api = () => request(app.getHttpServer());
async function createDemo() {
  return (await api().post('/api/demo-projects').set('Cookie', cookie).send({}).expect(201)).body;
}
const runtime = (demo: { project: { slug: string }; environment: { slug: string } }) => '/mock/' + demo.project.slug + '/' + demo.environment.slug;
beforeAll(async () => {
  process.env.DATABASE_URL = 'file:' + join(dir, 'demo.db').replace(/\\/g, '/');
  process.env.MOCKFORGE_ADMIN_USERNAME = 'admin';
  process.env.MOCKFORGE_ADMIN_PASSWORD = password;
  const cli = join(dirname(require.resolve('prisma/package.json')), 'build/index.js');
  execFileSync(process.execPath, [cli, 'migrate', 'deploy', '--schema', 'prisma/schema.prisma'], { env: { ...process.env, RUST_LOG: 'info' }, stdio: 'pipe' });
  const module = await Test.createTestingModule({ imports: [AppModule] }).compile();
  app = module.createNestApplication<NestExpressApplication>({ bodyParser: false, logger: false });
  configureApp(app); await app.init();
  db = app.get(DatabaseService);
  const login = await api().post('/api/auth/login').send({ username: 'admin', password }).expect(200);
  cookie = String(login.headers['set-cookie']?.[0]).split(';')[0]!;
}, 30000);
afterAll(async () => {
  await app?.close();
  rmSync(dir, { recursive: true, force: true });
  for (const [key, value] of Object.entries(previous)) {
    if (value === undefined) delete process.env[key]; else process.env[key] = value;
  }
});
describe('00015 synthetic demo project', () => {
  it('rejects missing login, hostile origin and caller-controlled input without writes', async () => {
    const before = await db.project.count();
    await api().post('/api/demo-projects').send({}).expect(401);
    await api().post('/api/demo-projects').set('Cookie', cookie).set('Origin', 'http://attacker.invalid').send({}).expect(403);
    await api().post('/api/demo-projects').set('Cookie', cookie).send({ slug: 'overwrite' }).expect(400);
    expect(await db.project.count()).toBe(before);
  });
  it('installs all documented demos, supports CRUD and reset, and never overwrites earlier projects', async () => {
    const first = await createDemo();
    const base = runtime(first);
    expect(first.project.slug).toMatch(/^demo-store-[a-f0-9]{16}$/);
    await api().get(base + '/api/countries').expect(200, [{ code: 'CL', name: 'Chile' }, { code: 'AR', name: 'Argentina' }]);
    await api().get(base + '/api/availability').expect(200, { available: true });
    await api().get(base + '/api/availability?state=missing').expect(404, { message: 'Not found' });
    const generated = (await api().get(base + '/api/customers').expect(200)).body;
    expect(generated).toHaveLength(3);
    expect(generated[0].email).toMatch(/@example\.invalid$/);
    expect((await api().get(base + '/api/customers').expect(200)).body[0].id).not.toEqual(generated[0].id);
    await api().get(base + '/api/slow').expect(200, { ok: true });
    await api().get(base + '/api/products?page=1&pageSize=10&sort=price&order=desc&filter.category=Tech').expect(200).expect(r => {
      expect(r.body.map((p: { id: number }) => p.id)).toEqual([1, 2]);
    });
    await api().post(base + '/api/products').send({ id: 3, name: 'Demo keyboard', price: 25, category: 'Tech' }).expect(201);
    await api().patch(base + '/api/products/3').send({ price: 30 }).expect(200).expect(r => expect(r.body.price).toBe(30));
    await api().put(base + '/api/products/3').send({ name: 'Demo keyboard', price: 31, category: 'Tech' }).expect(200).expect(r => expect(r.body.price).toBe(31));
    const second = await createDemo();
    expect(second.project.id).not.toBe(first.project.id);
    await api().get(runtime(second) + '/api/products/3').expect(404);
    await api().get(base + '/api/products/3').expect(200);
    await api().delete(base + '/api/products/3').expect(204);
    await api().get(base + '/api/products/3').expect(404);
    await api().patch(base + '/api/products/1').send({ price: 123 }).expect(200);
    const prefix = '/api/projects/' + first.project.id + '/environments/' + first.environment.id;
    const collections = (await api().get(prefix + '/collections').set('Cookie', cookie).expect(200)).body;
    await api().post(prefix + '/collections/' + collections[0].id + '/reset').set('Cookie', cookie).send({}).expect(200);
    await api().get(base + '/api/products/1').expect(200).expect(r => expect(r.body.price).toBe(90));
  });
  it('rolls back the entire project if seeding a child fails', async () => {
    const before = await db.project.count();
    await db.$executeRawUnsafe("CREATE TRIGGER demo_test_abort BEFORE INSERT ON MockEndpoint WHEN NEW.path = '/api/customers' BEGIN SELECT RAISE(ABORT, 'synthetic failure'); END");
    try {
      const result = await api().post('/api/demo-projects').set('Cookie', cookie).send({});
      expect(result.status).toBeGreaterThanOrEqual(400);
      expect(await db.project.count()).toBe(before);
    } finally {
      await db.$executeRawUnsafe('DROP TRIGGER demo_test_abort');
    }
  });
});
