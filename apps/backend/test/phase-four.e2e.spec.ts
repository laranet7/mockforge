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
const dir = mkdtempSync(join(tmpdir(), 'mockforge-phase4-'));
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
  const slug = 'phase4-' + (++counter);
  const p = (await client.post('/api/projects').send({name:'Synthetic',slug}).expect(201)).body;
  const envs = '/api/projects/' + p.id + '/environments';
  const e = (await client.post(envs).send({name:'Dev',slug:'dev'}).expect(201)).body;
  const prefix = envs + '/' + e.id;
  return {p,e,prefix,endpoints:prefix + '/endpoints',settings:prefix + '/runtime-settings',runtime:'/mock/' + slug + '/dev'};
}
const definition = { name:'Example', method:'GET', path:'/data', response:{ default:true } };

describe('Phase 4',()=>{
  it('captures only opt-in isolated bounded metadata and redacted previews, including matched rule and failed key',async()=>{
    const n=await namespace(), other=await namespace();
    await api().post(n.endpoints).send({...definition,method:'POST',response:{nested:{accessToken:'secret-response',name:'synthetic'}},rules:[{when:{query:{mode:'sample'}},statusCode:201,response:{password:'secret-response',ok:true}}]}).expect(201);
    await api().post(n.runtime+'/data').send({password:'secret-request'}).expect(200);
    const inspector=n.prefix+'/inspector';
    expect((await api().get(inspector)).body.total).toBe(0);
    await api().patch(inspector+'/settings').send({enabled:true,bodies:true}).expect(200);
    await api().post(n.runtime+'/data?mode=sample&token=secret-query').set('Authorization','Bearer secret-header').send({password:'secret-request',nested:{name:'synthetic'}}).expect(201);
    const result=(await api().get(inspector+'?method=POST&status=201')).body;
    expect(result.total).toBe(1);expect(result.items[0]).toMatchObject({variant:'rule-1',status:201,requestBody:{password:'[redacted]',nested:{name:'synthetic'}},responseBody:{password:'[redacted]',ok:true}});
    expect(JSON.stringify(result)).not.toMatch(/secret-(request|response|query|header)/);
    expect((await api().get(other.prefix+'/inspector')).body.total).toBe(0);
    await api().patch(n.settings).send({requireApiKey:true}).expect(200);
    await api().post(n.runtime+'/data').send({}).expect(401);
    expect((await api().get(inspector+'?status=401')).body.total).toBe(1);
    await api().delete(inspector).expect(204);expect((await api().get(inspector)).body.total).toBe(0);
  });
  it('simulates login, roles, permissions, refresh rotation, logout, blocking and namespace isolation',async()=>{
    const n=await namespace(),other=await namespace(), auth=n.prefix+'/mock-auth';
    await api().post(n.endpoints).send(definition).expect(201);
    await api().post(other.endpoints).send(definition).expect(201);
    const cfg={enabled:true,ttlSeconds:60,policies:[{path:'/data',roles:['reader'],permissions:['data.read']}]};
    await api().patch(auth).send(cfg).expect(200);
    await api().patch(other.prefix+'/mock-auth').send(cfg).expect(200);
    const user={username:'demo.reader',password:'synthetic-password',roles:['reader'],permissions:['data.read']};
    const u=(await api().post(auth+'/users').send(user).expect(201)).body;
    expect(u).not.toHaveProperty('passwordHash');
    await api().post(n.endpoints).send({...definition,path:'/auth/login'}).expect(409);
    await api().get(n.runtime+'/data').expect(401);
    await api().post(n.runtime+'/auth/login').send({...user,password:'incorrect'}).expect(401);
    await api().patch(n.prefix+'/inspector/settings').send({enabled:true,bodies:true}).expect(200);
    const login=(await api().post(n.runtime+'/auth/login').send(user).expect(200)).body;
    const bearer=(token:string)=>'Bearer '+token;
    await api().get(n.runtime+'/data').set('Authorization',bearer(login.accessToken)).expect(200);
    await api().get(other.runtime+'/data').set('Authorization',bearer(login.accessToken)).expect(401);
    await api().get(n.runtime+'/auth/me').set('Authorization',bearer(login.accessToken)).expect(200);
    const refreshed=(await api().post(n.runtime+'/auth/refresh').send({refreshToken:login.refreshToken}).expect(200)).body;
    await api().post(n.runtime+'/auth/refresh').send({refreshToken:login.refreshToken}).expect(401);
    await api().get(n.runtime+'/data').set('Authorization',bearer(login.accessToken)).expect(401);
    await api().post(n.runtime+'/auth/logout').set('Authorization',bearer(refreshed.accessToken)).expect(204);
    await api().get(n.runtime+'/data').set('Authorization',bearer(refreshed.accessToken)).expect(401);
    await api().patch(auth+'/users/'+u.id).send({roles:['reader'],permissions:[],blocked:false}).expect(200);
    const denied=(await api().post(n.runtime+'/auth/login').send(user).expect(200)).body;
    await api().get(n.runtime+'/data').set('Authorization',bearer(denied.accessToken)).expect(403);
    await api().patch(auth+'/users/'+u.id).send({roles:['reader'],permissions:[],blocked:true}).expect(200);
    await api().get(n.runtime+'/auth/me').set('Authorization',bearer(denied.accessToken)).expect(401);
    await api().post(n.runtime+'/auth/login').send(user).expect(401);
    const history=(await api().get(n.prefix+'/inspector')).body;
    expect(JSON.stringify(history)).not.toContain(user.password);expect(JSON.stringify(history)).not.toContain(login.accessToken);
    expect(history.items.filter((r:{path:string})=>r.path.startsWith('/auth/')).every((r:Record<string,unknown>)=>!Object.hasOwn(r,'requestBody')&&!Object.hasOwn(r,'responseBody'))).toBe(true);
  });
  it('rejects expired access tokens and still allows refresh',async()=>{
    const n=await namespace(),auth=n.prefix+'/mock-auth';
    await api().patch(auth).send({enabled:true,ttlSeconds:5,policies:[]}).expect(200);
    await api().post(auth+'/users').send({username:'reader',password:'synthetic-password'}).expect(201);
    const t=(await api().post(n.runtime+'/auth/login').send({username:'reader',password:'synthetic-password'}).expect(200)).body;
    await new Promise(r=>setTimeout(r,5100));
    await api().get(n.runtime+'/auth/me').set('Authorization','Bearer '+t.accessToken).expect(401);
    await api().post(n.runtime+'/auth/refresh').send({refreshToken:t.refreshToken}).expect(200);
  },12000);
  it('round trips portable endpoints, records and seed into new namespaces without managed access or traffic',async()=>{
    const n=await namespace();
    await api().post(n.endpoints).send({...definition,response:{demo:true},rules:[{when:{query:{mode:'error'}},statusCode:400,response:{error:true}}]}).expect(201);
    await api().post(n.prefix+'/collections').send({name:'Products',basePath:'/products',initialRecords:[{id:1,name:'Seed'}]}).expect(201);
    await api().post(n.runtime+'/products').send({id:2,name:'Current'}).expect(201);
    await api().post(n.settings+'/keys').send({name:'Temporary'}).expect(201);
    await api().patch(n.settings).send({requireApiKey:true}).expect(200);
    const bundle=(await api().get('/api/project-tools/'+n.p.id+'/export?records=true').expect(200)).body;
    expect(JSON.stringify(bundle)).not.toContain('requireApiKey');expect(JSON.stringify(bundle)).not.toContain('digest');
    await api().post('/api/project-tools/import').send({slug:'portable-copy',bundle}).expect(201);
    await api().get('/mock/portable-copy/dev/data?mode=error').expect(400);
    await api().get('/mock/portable-copy/dev/products').expect(200,[{id:1,name:'Seed'},{id:2,name:'Current'}]);
    await api().post('/api/project-tools/import').send({slug:'portable-copy',bundle}).expect(409);
    bundle.project.environments[0].endpoints.push({...definition,path:'/invalid/{param}'});
    await api().post('/api/project-tools/import').send({slug:'invalid-copy',bundle}).expect(400);
    expect((await api().get('/api/projects')).body.some((p:{slug:string})=>p.slug==='invalid-copy')).toBe(false);
  });
  it('imports literal OpenAPI response examples; reports templated paths and unsupported methods',async()=>{
    const result=(await api().post('/api/project-tools/openapi').send({name:'OpenAPI',slug:'openapi-example',document:{openapi:'3.0.3',paths:{'/api/products':{get:{responses:{200:{content:{'application/json':{example:[{id:1}]}}}}},head:{}},'/api/products/{id}':{get:{responses:{200:{}}}}}}}).expect(201)).body;
    expect(result.imported).toBe(1);expect(result.warnings.length).toBeGreaterThanOrEqual(3);
    await api().get('/mock/openapi-example/dev/api/products').expect(200,[{id:1}]);
    await api().get('/ready').expect(200,{status:'ready'});
  });
});
