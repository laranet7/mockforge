import 'reflect-metadata';
import { Test } from '@nestjs/testing';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { cpSync, mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { execFileSync } from 'node:child_process';
import { PrismaClient } from '@prisma/client';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { configureApp } from '../src/configure-app';
import { generate, validateResponse, networkOutcome } from '../src/mocks/response-controls';

const envBefore = { db: process.env.DATABASE_URL, password: process.env.MOCKFORGE_ADMIN_PASSWORD, username: process.env.MOCKFORGE_ADMIN_USERNAME };
const dir = mkdtempSync(join(tmpdir(), 'mockforge-phase3-'));
const prisma = join(dirname(require.resolve('prisma/package.json')), 'build/index.js');
const testPassword = 'synthetic-test-password-123';
let app: NestExpressApplication;
let counter = 0;
const api = () => request(app.getHttpServer());
async function start(password = '') {
  process.env.MOCKFORGE_ADMIN_PASSWORD = password;
  process.env.MOCKFORGE_ADMIN_USERNAME = 'admin';
  const m = await Test.createTestingModule({ imports: [AppModule] }).compile();
  const a = m.createNestApplication<NestExpressApplication>({ bodyParser: false, logger: false });
  configureApp(a); await a.init(); return a;
}
function deploy(schema: string, database: string) {
  return execFileSync(process.execPath,[prisma,'migrate','deploy','--schema',schema],{ env: {...process.env, DATABASE_URL: database, RUST_LOG:'info'}, stdio:'pipe',encoding:'utf8' });
}
beforeAll(async () => {
  process.env.DATABASE_URL = 'file:' + join(dir, 'main.db').replace(/\\/g, '/');
  deploy('prisma/schema.prisma', process.env.DATABASE_URL); app = await start();
},30000);
afterAll(async () => {
  await app?.close(); rmSync(dir,{recursive:true,force:true});
  for (const [key,value] of Object.entries({ DATABASE_URL:envBefore.db, MOCKFORGE_ADMIN_PASSWORD:envBefore.password, MOCKFORGE_ADMIN_USERNAME:envBefore.username })) {
    if (value === undefined) delete process.env[key]; else process.env[key] = value;
  }
});
async function namespace(client = api()) {
  const slug = 'phase3-' + (++counter);
  const p = (await client.post('/api/projects').send({name:'Synthetic',slug}).expect(201)).body;
  const envs = '/api/projects/' + p.id + '/environments';
  const e = (await client.post(envs).send({name:'Dev',slug:'dev'}).expect(201)).body;
  const prefix = envs + '/' + e.id;
  return {p,e,prefix,endpoints:prefix + '/endpoints',settings:prefix + '/runtime-settings',runtime:'/mock/' + slug + '/dev'};
}
const definition = { name:'Example', method:'GET', path:'/data', response:{ default:true } };

describe('Phase 3 migration', () => {
  it('upgrades Phase 2 records and static definitions with neutral defaults', async () => {
    const old = join(dir,'legacy'); mkdirSync(join(old,'migrations'),{recursive:true});
    cpSync('prisma/schema.prisma',join(old,'schema.prisma'));
    for (const name of ['migration_lock.toml','20261216000100_projects_environments','20261216000200_mock_endpoints','20261216000300_collections_records']) cpSync(join('prisma/migrations',name),join(old,'migrations',name),{recursive:true});
    const url = 'file:' + join(old,'legacy.db').replace(/\\/g,'/');
    deploy(join(old,'schema.prisma'),url);
    const db = new PrismaClient({datasourceUrl:url});
    try {
      await db.$executeRaw`INSERT INTO Project (id,name,slug,updatedAt) VALUES ('p','Demo','demo',CURRENT_TIMESTAMP)`;
      await db.$executeRaw`INSERT INTO Environment (id,projectId,name,slug,updatedAt) VALUES ('e','p','Dev','dev',CURRENT_TIMESTAMP)`;
      await db.$executeRaw`INSERT INTO MockEndpoint (id,environmentId,name,method,path,responseJson,updatedAt) VALUES ('m','e','Data','GET','/data','{"ok":true}',CURRENT_TIMESTAMP)`;
      await db.$executeRaw`INSERT INTO Collection (id,environmentId,name,basePath,seedJson,updatedAt) VALUES ('c','e','Records','/records','[{"id":1}]',CURRENT_TIMESTAMP)`;
      await db.$executeRaw`INSERT INTO MockRecord (id,collectionId,recordKey,dataJson,updatedAt) VALUES ('r','c','1','{"id":1}',CURRENT_TIMESTAMP)`;
      await db.$disconnect(); deploy('prisma/schema.prisma',url);
      expect(await db.environment.findUnique({where:{id:'e'}})).toMatchObject({requireApiKey:false});
      expect(await db.mockEndpoint.findUnique({where:{id:'m'}})).toMatchObject({responseJson:'{"ok":true}',responseMode:'static',rulesJson:'[]',jitterMs:0,failureRate:0});
      expect(await db.mockRecord.findUnique({where:{id:'r'}})).toMatchObject({dataJson:'{"id":1}'});
      expect(deploy('prisma/schema.prisma',url)).toContain('No pending migrations');
    } finally { await db.$disconnect(); }
  },30000);
});

describe('00009 optional administrative login', () => {
  it('keeps unauthenticated local administration when disabled', async () => {
    await api().get('/api/auth/status').expect(200,{enabled:false,authenticated:true});
    await api().get('/api/projects').expect(200);
    await api().post('/api/auth/login').send({username:'admin',password:testPassword}).expect(409);
  });
  it('requires valid session, rejects case-variant paths and keeps public runtime separate', async () => {
    const n = await namespace();
    await api().post(n.endpoints).send(definition).expect(201);
    await app.close(); app = await start(testPassword);
    const plain = api();
    await plain.get('/api/auth/status').expect(200,{enabled:true,authenticated:false});
    await plain.get('/API/projects').expect(401);
    await plain.get('/api/projects').expect(401);
    await plain.get('/health').expect(200);
    await plain.get(n.runtime + '/data').expect(200,{default:true});
    await plain.post('/api/auth/login').set('Origin','http://attacker.invalid').send({username:'admin',password:testPassword}).expect(403);
    await plain.post('/api/auth/login').send({username:'admin',password:'incorrect'}).expect(401);
    const login = await plain.post('/api/auth/login').send({username:'admin',password:testPassword}).expect(200);
    const cookie = String(login.headers['set-cookie']?.[0]);
    expect(cookie).toMatch(/HttpOnly/i); expect(cookie).toMatch(/SameSite=Strict/i); expect(cookie).toMatch(/Path=\/api/i);
    const token = cookie.split(';')[0]!;
    await plain.get('/api/projects').set('Cookie',token).expect(200);
    await plain.get('/api/auth/status').set('Cookie',token).expect(200,{enabled:true,authenticated:true});
    await plain.post('/api/auth/logout').set('Cookie',token).send({}).expect(204);
    await plain.get('/api/projects').set('Cookie',token).expect(401);
    for(let i=0;i<8;i++) await plain.post('/api/auth/login').send({username:'admin',password:'wrong'}).expect(401);
    await plain.post('/api/auth/login').send({username:'admin',password:testPassword}).expect(429);
    await app.close(); app = await start();
  });
});

describe('00010 environment API keys', () => {
  it('authorizes both static and stateful routes only within the scoped environment', async () => {
    const n = await namespace(), other = await namespace();
    await api().post(n.endpoints).send(definition).expect(201);
    await api().post(other.endpoints).send(definition).expect(201);
    await api().post(n.prefix + '/collections').send({name:'Records',basePath:'/records',initialRecords:[{id:1}]}).expect(201);
    const created = (await api().post(n.settings + '/keys').send({name:'Test client'}).expect(201)).body;
    expect(created.token).toMatch(/^mf_[a-f0-9]{64}$/);
    expect(created.digest).toBeUndefined();
    await api().get(n.settings).expect(200).expect(r=>{expect(r.body.keys[0].prefix).toBe(created.token.slice(0,11));expect(r.text).not.toContain(created.token);expect(r.text).not.toContain('digest');});
    const db = new PrismaClient({datasourceUrl:process.env.DATABASE_URL});
    try { expect(await db.mockApiKey.findUnique({where:{id:created.id}})).toMatchObject({digest:expect.stringMatching(/^[a-f0-9]{64}$/)}); expect(JSON.stringify(await db.mockApiKey.findUnique({where:{id:created.id}}))).not.toContain(created.token); } finally { await db.$disconnect(); }
    await api().patch(n.settings).send({requireApiKey:true}).expect(200);
    await api().patch(other.settings).send({requireApiKey:true}).expect(200);
    await api().get(n.runtime+'/data').expect(401);
    await api().get(n.runtime+'/data?key='+created.token).expect(401);
    await api().get(n.runtime+'/data').set('X-Mock-Api-Key',created.token).expect(200,{default:true});
    await api().post(n.runtime+'/records').send({name:'Denied'}).expect(401);
    await api().get(n.runtime+'/records').set('X-Mock-Api-Key',created.token).expect(200,[{id:1}]);
    await api().post(n.runtime+'/records').set('X-Mock-Api-Key',created.token).send({id:2}).expect(201);
    await api().get(other.runtime+'/data').set('X-Mock-Api-Key',created.token).expect(401);
    await api().delete(other.settings+'/keys/'+created.id).expect(404);
    await api().delete(n.settings+'/keys/'+created.id).expect(204);
    await api().get(n.runtime+'/data').set('X-Mock-Api-Key',created.token).expect(401);
    await api().patch(n.settings).send({requireApiKey:false}).expect(200);
    await api().get(n.runtime+'/data').expect(200);
  });
});

describe('00011 request matching', () => {
  it('selects first strict query/header/body match and falls back to original', async () => {
    const n = await namespace(), path = n.runtime+'/data';
    const ep = (await api().post(n.endpoints).send({...definition,method:'POST',rules:[
      {when:{query:{mode:'test'},headers:{'X-Scenario':'error'},body:{flag:true}},statusCode:422,response:{matched:1}},
      {when:{query:{mode:'test'}},statusCode:202,response:{matched:2}}
    ]}).expect(201)).body;
    await api().post(path+'?mode=test').set('X-Scenario','error').send({flag:true}).expect(422,{matched:1});
    await api().post(path+'?mode=test').set('X-Scenario','error').send({flag:'true'}).expect(202,{matched:2});
    await api().post(path+'?mode=test&mode=test').send({}).expect(200,{default:true});
    await api().post(path).send({}).expect(200,{default:true});
    for(const rules of [[{when:{},statusCode:200,response:1}],[{when:{headers:{'X-Mock-Api-Key':'secret'}},statusCode:200,response:1}],[{when:{body:{flag:[]}},statusCode:200,response:1}],[{when:{query:{mode:'test'}},statusCode:204,response:1}]]) {
      await api().patch(n.endpoints+'/'+ep.id).send({rules}).expect(400);
    }
    await api().post(path+'?mode=test').send({}).expect(202,{matched:2});
  });
});

describe('00012 simulation and 00013 generation', () => {
  it('supports deterministic total failure, zero failure, and bounded jitter', async () => {
    const n = await namespace();
    const ep = (await api().post(n.endpoints).send({...definition,delayMs:15,jitterMs:5,failureRate:100,failureStatus:504}).expect(201)).body;
    const start = Date.now();
    await api().get(n.runtime+'/data').expect(504).expect(r=>expect(r.body.message).toBe('Simulated network failure'));
    expect(Date.now()-start).toBeGreaterThanOrEqual(15);
    await api().patch(n.endpoints+'/'+ep.id).send({failureRate:0}).expect(200);
    await api().get(n.runtime+'/data').expect(200,{default:true});
    await api().patch(n.endpoints+'/'+ep.id).send({delayMs:5000,jitterMs:1}).expect(400);
    await api().patch(n.endpoints+'/'+ep.id).send({failureRate:101}).expect(400);
    for(let i=0;i<30;i++){ const out = networkOutcome(10,20,0,503);expect(out.delay).toBeGreaterThanOrEqual(10);expect(out.delay).toBeLessThanOrEqual(30);expect(out.failure).toBeNull(); }
  });
  it('validates and generates bounded synthetic data without evaluating arbitrary strings', async () => {
    const n = await namespace();
    const template = { id:{$generate:'uuid'}, qty:{$generate:'integer',min:2,max:2}, active:{$generate:'boolean'}, email:{$generate:'email'}, name:{$generate:'name'}, timestamp:{$generate:'timestamp'}, tags:{$generate:'repeat',count:3,template:{$generate:'choice',values:['a','b']}}, literal:'process.exit()' };
    const ep = (await api().post(n.endpoints).send({...definition,responseMode:'generated',response:template,rules:[{when:{query:{mode:'specific'}},statusCode:201,responseMode:'generated',response:{$generate:'integer',min:7,max:7}}]}).expect(201)).body;
    const a = (await api().get(n.runtime+'/data').expect(200)).body;
    const b = (await api().get(n.runtime+'/data').expect(200)).body;
    expect(a.id).toMatch(/^[a-f0-9-]{36}$/);expect(b.id).not.toEqual(a.id);expect(a.qty).toBe(2);expect(typeof a.active).toBe('boolean');expect(a.email).toMatch(/@example\.invalid$/);expect(a.name).toMatch(/^Demo User /);expect(a.tags).toHaveLength(3);expect(a.literal).toBe('process.exit()');expect(Date.parse(a.timestamp)).not.toBeNaN();
    await api().get(n.runtime+'/data?mode=specific').expect(201).expect(r=>expect(r.text).toBe('7'));
    for(const response of [{$generate:'execute'},{$generate:'integer',min:5,max:1},{$generate:'repeat',count:100,template:{$generate:'repeat',count:100,template:{$generate:'uuid'}}}]) {
      await api().patch(n.endpoints+'/'+ep.id).send({response}).expect(400);
    }
    await api().patch(n.endpoints+'/'+ep.id).send({responseMode:'static',response:{$generate:'uuid'}}).expect(200);
    await api().get(n.runtime+'/data').expect(200,{$generate:'uuid'});
    const special = JSON.parse('{"__proto__":{"safe":true},"constructor":{"$generate":"integer","min":1,"max":1}}');
    validateResponse(special,'generated',200); const result = generate(special) as Record<string,unknown>;
    expect(Object.hasOwn(result,'__proto__')).toBe(true);expect(result.constructor).toBe(1);expect({}).not.toHaveProperty('safe');
  });
});
