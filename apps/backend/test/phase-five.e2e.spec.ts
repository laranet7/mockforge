import 'reflect-metadata';
import { Test } from '@nestjs/testing';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { cpSync, mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { createServer, type Server } from 'node:http';
import { join, dirname } from 'node:path';
import { execFileSync } from 'node:child_process';
import { PrismaClient } from '@prisma/client';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { configureApp } from '../src/configure-app';
import { generate, validateResponse, networkOutcome } from '../src/mocks/response-controls';

const envBefore = { db: process.env.DATABASE_URL, password: process.env.MOCKFORGE_ADMIN_PASSWORD, username: process.env.MOCKFORGE_ADMIN_USERNAME };
const dir = mkdtempSync(join(tmpdir(), 'mockforge-phase5-'));
const prisma = join(dirname(require.resolve('prisma/package.json')), 'build/index.js');
const testPassword = 'synthetic-test-password-123';
let app: NestExpressApplication;
let counter = 0;
let upstream:Server;
let origin:string;
const received:{path:string;headers:Record<string,unknown>;body:string}[]=[];
const outboundBefore=process.env.MOCKFORGE_OUTBOUND_ORIGINS;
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
  deploy('prisma/schema.prisma', process.env.DATABASE_URL);
  upstream=createServer((req,res)=>{
    let body='';req.on('data',chunk=>{body+=chunk.toString();});req.on('end',()=>{
      received.push({path:req.url??'',headers:req.headers,body});
      if(req.url?.startsWith('/api/slow'))return;
      if(req.url?.startsWith('/api/redirect')){res.writeHead(302,{Location:origin+'/api/target'}).end();return;}
      if(req.url?.startsWith('/api/text')){res.writeHead(200,{'Content-Type':'text/plain'}).end('not JSON');return;}
      if(req.url?.startsWith('/api/large')){res.writeHead(200,{'Content-Type':'application/json'}).end(JSON.stringify('a'.repeat(140000)));return;}
      if(req.url?.startsWith('/events')){res.writeHead(202,{'Content-Type':'text/plain'}).end('accepted');return;}
      res.writeHead(200,{'Content-Type':'application/json','Set-Cookie':'test=ignored'}).end(JSON.stringify({source:'upstream',path:req.url,body:body?JSON.parse(body):null,authorization:req.headers.authorization??null}));
    });
  });
  await new Promise<void>(resolve=>upstream.listen(0,'127.0.0.1',resolve));
  const address=upstream.address();if(!address||typeof address==='string')throw Error('Upstream setup failed');
  origin='http://127.0.0.1:'+address.port;process.env.MOCKFORGE_OUTBOUND_ORIGINS=origin;
  app = await start();
},30000);
afterAll(async () => {
  await app?.close(); if(upstream){upstream.closeAllConnections();await new Promise<void>(r=>upstream.close(()=>r()));} if(outboundBefore===undefined)delete process.env.MOCKFORGE_OUTBOUND_ORIGINS;else process.env.MOCKFORGE_OUTBOUND_ORIGINS=outboundBefore; rmSync(dir,{recursive:true,force:true});
  for (const [key,value] of Object.entries({ DATABASE_URL:envBefore.db, MOCKFORGE_ADMIN_PASSWORD:envBefore.password, MOCKFORGE_ADMIN_USERNAME:envBefore.username })) {
    if (value === undefined) delete process.env[key]; else process.env[key] = value;
  }
});
async function namespace(client = api()) {
  const slug = 'phase5-' + (++counter);
  const p = (await client.post('/api/projects').send({name:'Synthetic',slug}).expect(201)).body;
  const envs = '/api/projects/' + p.id + '/environments';
  const e = (await client.post(envs).send({name:'Dev',slug:'dev'}).expect(201)).body;
  const prefix = envs + '/' + e.id;
  return {p,e,prefix,endpoints:prefix + '/endpoints',settings:prefix + '/runtime-settings',runtime:'/mock/' + slug + '/dev'};
}
const definition = { name:'Example', method:'GET', path:'/data', response:{ default:true } };


describe('Phase 5',()=>{
  it('matches exact paths before parameterized paths, ranks overlaps and rejects equivalent shapes',async()=>{
    const n=await namespace(),other=await namespace();
    await api().post(n.endpoints).send({name:'Parameter',method:'GET',path:'/users/:id',responseMode:'template',response:{id:{$request:'params.id'}}}).expect(201);
    await api().post(n.endpoints).send({name:'Literal',method:'GET',path:'/users/me',response:{me:true}}).expect(201);
    await api().get(n.runtime+'/users/me').expect(200,{me:true});
    await api().get(n.runtime+'/users/42').expect(200,{id:'42'});
    await api().get(other.runtime+'/users/42').expect(404);
    await api().get(n.runtime+'/users/a%2Fb').expect(404);
    await api().post(n.endpoints).send({...definition,path:'/users/:another'}).expect(409);
    await api().post(n.endpoints).send({...definition,path:'/users/:id/:id'}).expect(400);
    await api().post(n.endpoints).send({...definition,path:'/:area/list',response:{winner:'right'}}).expect(201);
    await api().post(n.endpoints).send({...definition,path:'/users/:type/detail',response:{winner:'more'}}).expect(201);
    await api().post(n.endpoints).send({...definition,path:'/users/:id/extra',response:{winner:'more'}}).expect(201);
    await api().get(n.runtime+'/users/list').expect(200,{id:'list'});
    await api().get(n.runtime+'/users/42/detail').expect(200,{winner:'more'});
    await api().post(n.prefix+'/collections').send({name:'Users',basePath:'/users',initialRecords:[{id:42,name:'Record'}]}).expect(201);
    await api().get(n.runtime+'/users/42').expect(200,{id:'42'});
  });
  it('renders only request scalar markers, matches params and rejects credential or prototype selectors',async()=>{
    const n=await namespace();
    await api().post(n.endpoints).send({name:'Echo synthetic',method:'POST',path:'/users/:id',responseMode:'template',response:{id:{$request:'params.id'},view:{$request:'query.view'},name:{$request:'body.profile.name'},missing:{$request:'body.missing'},notScalar:{$request:'body.profile'},literal:'process.exit()'},rules:[{when:{params:{id:'special'}},statusCode:201,responseMode:'template',response:{special:{$request:'params.id'}}}]}).expect(201);
    await api().post(n.runtime+'/users/42?view=summary').send({profile:{name:'Demo'}}).expect(200,{id:'42',view:'summary',name:'Demo',missing:null,notScalar:null,literal:'process.exit()'});
    await api().post(n.runtime+'/users/special').send({}).expect(201,{special:'special'});
    for(const selector of ['body.password','headers.authorization','body.__proto__.polluted','body.constructor','query.api_key']){
      await api().post(n.endpoints).send({...definition,path:'/bad',responseMode:'template',response:{$request:selector}}).expect(400);
    }
    const oversized=Array.from({length:100},()=>({$request:'body.value'}));
    await api().post(n.endpoints).send({...definition,method:'POST',path:'/oversized',responseMode:'template',response:oversized}).expect(201);
    await api().post(n.runtime+'/oversized').send({value:'\u0000'.repeat(1024)}).expect(413);
    await api().post(n.endpoints).send({...definition,path:'/literal',response:{$request:'body.password'}}).expect(201);
    await api().get(n.runtime+'/literal').expect(200,{$request:'body.password'});
  });
  it('persists independent sequential state, rules and network failures do not advance, cycles and resets',async()=>{
    const n=await namespace(),other=await namespace();
    const sequence=[{statusCode:202,response:{state:'pending'}},{statusCode:200,response:{state:'ready'}}];
    const endpoint=(await api().post(n.endpoints).send({...definition,sequence,rules:[{when:{query:{mode:'rule'}},statusCode:400,response:{rule:true}}]}).expect(201)).body;
    await api().post(other.endpoints).send({...definition,sequence}).expect(201);
    await api().get(n.runtime+'/data?mode=rule').expect(400,{rule:true});
    await api().patch(n.endpoints+'/'+endpoint.id).send({failureRate:100}).expect(200);
    await api().get(n.runtime+'/data').expect(503);
    await api().patch(n.endpoints+'/'+endpoint.id).send({failureRate:0}).expect(200);
    await api().get(n.runtime+'/data').expect(202,{state:'pending'});
    await api().get(n.runtime+'/data').expect(200,{state:'ready'});
    await api().get(n.runtime+'/data').expect(200,{state:'ready'});
    await api().get(other.runtime+'/data').expect(202,{state:'pending'});
    await app.close();app=await start();
    await api().get(n.runtime+'/data').expect(200,{state:'ready'});
    await api().post(n.endpoints+'/'+endpoint.id+'/reset-sequence').send({}).expect(200);
    await api().get(n.runtime+'/data').expect(202);
    await api().patch(n.endpoints+'/'+endpoint.id).send({sequenceMode:'cycle'}).expect(200);
    const calls=await Promise.all(Array.from({length:4},()=>api().get(n.runtime+'/data')));
    expect(calls.map(r=>r.status).sort()).toEqual([200,200,202,202]);
    await api().get(n.runtime+'/data').expect(202);
    const bundle=(await api().get('/api/project-tools/'+n.p.id+'/export').expect(200)).body;
    expect(bundle.project.environments[0].endpoints[0].sequenceIndex).toBeUndefined();
    await api().post('/api/project-tools/import').send({slug:'sequence-copy',bundle}).expect(201);
    await api().get('/mock/sequence-copy/dev/data').expect(202);
    await api().post(other.endpoints+'/'+endpoint.id+'/reset-sequence').send({}).expect(404);
  });
  it('imports nested Postman v2.1 collections without executing scripts, auth or network',async()=>{
    const before=received.length;
    const collection={info:{name:'Demo',schema:'https://schema.getpostman.com/json/collection/v2.1.0/collection.json'},item:[{name:'Folder',item:[{name:'Get user',event:[{listen:'prerequest',script:{exec:['throw Error("never run")']}}],request:{method:'GET',url:{raw:'{{baseUrl}}/users/:id',path:['users',':id']},auth:{type:'bearer',bearer:[{key:'token',value:'synthetic-secret'}]}},response:[{code:201,body:JSON.stringify({name:'Demo'})}]},{name:'Duplicate',request:{method:'GET',url:'https://example.invalid/users/:userId'}},{name:'Unsupported',request:{method:'HEAD',url:'https://example.invalid/users'}}]}]};
    const result=(await api().post('/api/project-tools/postman').send({name:'Postman example',slug:'postman-example',document:collection}).expect(201)).body;
    expect(result.imported).toBe(1);expect(result.warnings.length).toBeGreaterThanOrEqual(2);
    await api().get('/mock/postman-example/dev/users/1').expect(201,{name:'Demo'});
    expect(received.length).toBe(before);
    const exported=(await api().get('/api/project-tools/'+result.project.id+'/export').expect(200)).body;
    expect(JSON.stringify(exported)).not.toContain('synthetic-secret');
    await api().post('/api/project-tools/postman').send({name:'Duplicate',slug:'postman-example',document:collection}).expect(409);
  });
  it('uses explicitly allowlisted upstream only after mock matches and access checks; bounds response and strips credentials',async()=>{
    const n=await namespace(),out=n.prefix+'/outbound/proxy';
    const settings={enabled:true,origin,methods:['GET','POST'],paths:['/api']};
    await api().patch(out).send(settings).expect(400);
    await api().patch(n.settings).send({requireApiKey:true}).expect(200);
    const key=(await api().post(n.settings+'/keys').send({name:'Client'}).expect(201)).body.token;
    await api().patch(out).send({...settings,origin:'http://127.0.0.1:1'}).expect(403);
    await api().patch(out).send(settings).expect(200);
    await api().get(n.runtime+'/api/data').expect(401);
    const before=received.length;
    await api().post(n.endpoints).send({...definition,path:'/api/local',response:{mock:true}}).expect(201);
    await api().get(n.runtime+'/api/local').set('X-Mock-Api-Key',key).expect(200,{mock:true});
    expect(received.length).toBe(before);
    const proxied=await api().get(n.runtime+'/api/data?q=demo').set('X-Mock-Api-Key',key).set('Authorization','Bearer synthetic-secret').set('Cookie','auth=ignored').expect(200);
    expect(proxied.body).toMatchObject({source:'upstream',path:'/api/data?q=demo',authorization:null});
    expect(proxied.headers['set-cookie']).toBeUndefined();expect(received.at(-1)?.headers['x-mock-api-key']).toBeUndefined();expect(received.at(-1)?.headers['cookie']).toBeUndefined();
    await api().post(n.runtime+'/api/data').set('X-Mock-Api-Key',key).send({name:'Demo'}).expect(200,{source:'upstream',path:'/api/data',body:{name:'Demo'},authorization:null});
    await api().post(n.runtime+'/api/data').set('X-Mock-Api-Key',key).send({password:'synthetic'}).expect(400);
    await api().get(n.runtime+'/api/data?api_key=test').set('X-Mock-Api-Key',key).expect(400);
    await api().get(n.runtime+'/api/redirect').set('X-Mock-Api-Key',key).expect(502);
    expect(received.some(r=>r.path==='/api/target')).toBe(false);
    await api().get(n.runtime+'/api/text').set('X-Mock-Api-Key',key).expect(502);
    await api().get(n.runtime+'/api/large').set('X-Mock-Api-Key',key).expect(502);
    await api().delete(n.runtime+'/api/data').set('X-Mock-Api-Key',key).expect(404);
    await api().get(n.runtime+'/private').set('X-Mock-Api-Key',key).expect(404);
    await api().get(n.runtime+'/api/data').set('X-Mock-Api-Key',key).set('x-mockforge-outbound','1').expect(502);
    await api().patch(n.settings).send({requireApiKey:false}).expect(200);
    await api().get(n.runtime+'/api/data').expect(403);
  });
  it('times out a stalled allowlisted upstream',async()=>{
    const n=await namespace();
    await api().patch(n.settings).send({requireApiKey:true}).expect(200);
    const key=(await api().post(n.settings+'/keys').send({name:'Timeout client'}).expect(201)).body.token;
    await api().patch(n.prefix+'/outbound/proxy').send({enabled:true,origin,methods:['GET'],paths:['/api']}).expect(200);
    await api().get(n.runtime+'/api/slow').set('X-Mock-Api-Key',key).expect(504);
  },10000);
  it('creates and manually delivers synthetic webhooks only within the owning environment',async()=>{
    const n=await namespace(),other=await namespace(),base=n.prefix+'/outbound/webhooks';
    const definition={name:'Order created',origin,path:'/events',payload:{event:'order.created',id:'demo-1'},enabled:true};
    await api().post(base).send({...definition,origin:'http://127.0.0.1:1'}).expect(403);
    const h=(await api().post(base).send(definition).expect(201)).body;
    await api().post(other.prefix+'/outbound/webhooks/'+h.id+'/send').send({}).expect(404);
    const result=(await api().post(base+'/'+h.id+'/send').send({}).expect(200)).body;
    expect(result).toMatchObject({status:202,ok:true});expect(result.body).toBeUndefined();expect(JSON.parse(received.at(-1)!.body)).toEqual(definition.payload);
    await api().patch(base+'/'+h.id).send({...definition,enabled:false}).expect(200);
    await api().post(base+'/'+h.id+'/send').send({}).expect(400);
    await api().delete(base+'/'+h.id).expect(204);
    await api().post(base+'/'+h.id+'/send').send({}).expect(404);
  });
});
