import 'reflect-metadata';
import { Test } from '@nestjs/testing';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { cpSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname, resolve } from 'node:path';
import { execFileSync, execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { EventEmitter } from 'node:events';
import { PrismaClient, type Environment } from '@prisma/client';
import type { Request, Response } from 'express';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { configureApp } from '../src/configure-app';
import { MetricsService } from '../src/phase-six/metrics';
import { DatabaseService } from '../src/database/database.service';
import type { EnvironmentsService } from '../src/environments/environments.service';

const before={...process.env};
const dir=mkdtempSync(join(tmpdir(),'mockforge-phase6-'));
const password='synthetic-testing-password';
const prisma=join(dirname(require.resolve('prisma/package.json')),'build/index.js');
const run=promisify(execFile);
let app:NestExpressApplication;
let count=0;
async function start(){
  const module=await Test.createTestingModule({imports:[AppModule]}).compile();
  const a=module.createNestApplication<NestExpressApplication>({bodyParser:false,logger:false});
  configureApp(a);await a.listen(0,'127.0.0.1');return a;
}
beforeAll(async()=>{
  process.env.DATABASE_URL='file:'+join(dir,'phase6.db').replace(/\\/g,'/');
  process.env.MOCKFORGE_ADMIN_PASSWORD=password;process.env.MOCKFORGE_ADMIN_USERNAME='admin';
  execFileSync(process.execPath,[prisma,'migrate','deploy','--schema','prisma/schema.prisma'],{env:{...process.env,RUST_LOG:'info'},stdio:'pipe'});
  app=await start();
},30000);
afterAll(async()=>{
  await app?.close();rmSync(dir,{recursive:true,force:true});
  for(const key of ['DATABASE_URL','MOCKFORGE_ADMIN_PASSWORD','MOCKFORGE_ADMIN_USERNAME']){
    if(before[key]===undefined)delete process.env[key];else process.env[key]=before[key];
  }
});
const api=()=>request(app.getHttpServer());
async function logged(){const client=request.agent(app.getHttpServer());await client.post('/api/auth/login').send({username:'admin',password}).expect(200);return client;}
async function scope(client:Awaited<ReturnType<typeof logged>>,existing?:{id:string;slug:string}){
  const p=existing??(await client.post('/api/projects').send({name:'Synthetic',slug:'metrics-'+(++count)}).expect(201)).body;
  const envs='/api/projects/'+p.id+'/environments',slug=existing?'qa':'dev';
  const e=(await client.post(envs).send({name:slug,slug}).expect(201)).body;
  return {p,e,path:envs+'/'+e.id,runtime:'/mock/'+p.slug+'/'+slug};
}
describe('Phase 6',()=>{
  it('counts only enabled environment traffic, groups parameterized routes and hides concrete inputs',async()=>{
    const client=await logged(),n=await scope(client),q=await scope(client,n.p);
    const url=n.path+'/metrics';
    await api().get(url).expect(401);
    await client.get(url+'?range=30d').expect(400);
    await client.get('/api/projects/wrong/environments/'+n.e.id+'/metrics').expect(404);
    await client.post(n.path+'/endpoints').send({name:'Users',method:'GET',path:'/users/:id',response:{ok:true},delayMs:10}).expect(201);
    await api().get(n.runtime+'/users/disabled').expect(200);
    expect((await client.get(url).expect(200)).body).toMatchObject({enabled:false,total:0});
    await client.patch(url+'/settings').send({enabled:true}).expect(200);
    await api().get(n.runtime+'/users/synthetic-secret-id?token=synthetic-secret-query').set('Authorization','Bearer synthetic-secret-token').expect(200);
    await api().get(n.runtime+'/users/second').expect(200);
    await api().get(n.runtime+'/missing/sensitive').expect(404);
    await api().get(q.runtime+'/missing').expect(404);
    const result=(await client.get(url+'?range=24h').expect(200)).body;
    expect(result).toMatchObject({enabled:true,total:3,success:2,failed:1,topRoutes:[{label:'GET /users/:id',count:2},{label:'[unmatched or rejected]',count:1}],methods:[{label:'GET',count:3}],statuses:[{label:'200',count:2},{label:'404',count:1}]});
    expect(result.averageDurationMs).toBeGreaterThan(0);
    expect(result.traffic).toHaveLength(24);
    expect(result.traffic.reduce((sum:number,p:{total:number})=>sum+p.total,0)).toBe(3);
    expect(JSON.stringify(result)).not.toMatch(/secret|sensitive|second/);
    expect((await client.get(q.path+'/metrics').expect(200)).body.total).toBe(0);
    await client.delete(url).expect(204);
    expect((await client.get(url).expect(200)).body.total).toBe(0);
    await api().get(n.runtime+'/users/another').expect(200);
    await client.patch(url+'/settings').send({enabled:false}).expect(200);
    expect((await client.get(url).expect(200)).body).toMatchObject({enabled:false,total:0});
  });
  it('does not restore cleared in-flight metrics and bounds time, route keys and active environments',async()=>{
    const env={id:'one',metricsEnabled:true} as Environment;
    const service=new MetricsService({} as DatabaseService,{get:async()=>env} as unknown as EnvironmentsService);
    const now=jest.spyOn(Date,'now').mockReturnValue(100_000_000);
    function capture(e:Environment,route:string){
      const r=Object.assign(new EventEmitter(),{statusCode:200,locals:{metricRoute:route}});service.capture(e,{method:'GET'} as Request,r as unknown as Response);return r;
    }
    try{
      const pending=capture(env,'old');
      await service.clear('p',env.id);pending.emit('finish');
      expect((await service.summary('p',env.id,'1h')).total).toBe(0);
      for(let i=0;i<30;i++)capture(env,'route-'+i).emit('finish');
      const grouped=await service.summary('p',env.id,'1h');
      expect(grouped.total).toBe(30);expect(grouped.otherRoutes).toBe(5);
      now.mockReturnValue(100_000_000+25*60*60_000);
      expect((await service.summary('p',env.id,'24h')).total).toBe(0);
      capture(env,'new').emit('finish');
      for(let i=0;i<20;i++)capture({...env,id:'other-'+i},'other').emit('finish');
      expect((await service.summary('p',env.id,'24h')).total).toBe(0);
    }finally{now.mockRestore();service.onModuleDestroy();}
  });
  it('restores only selected environment seeds and sequence cursors with explicit confirmation',async()=>{
    const client=await logged(),n=await scope(client),q=await scope(client,n.p);
    for(const s of [n,q]){
      await client.post(s.path+'/collections').send({name:'Products',basePath:'/products',initialRecords:[{id:1,name:'initial'}]}).expect(201);
      await client.post(s.path+'/endpoints').send({name:'Sequence',method:'GET',path:'/state',response:null,sequence:[{statusCode:202,response:{state:'pending'}},{statusCode:200,response:{state:'done'}}],sequenceMode:'hold'}).expect(201);
      await api().patch(s.runtime+'/products/1').send({name:'changed'}).expect(200);
      await api().post(s.runtime+'/products').send({id:2,name:'new'}).expect(201);
      await api().get(s.runtime+'/state').expect(202);
    }
    await api().post(n.path+'/reset').send({confirm:true}).expect(401);
    await client.post(n.path+'/reset').send({confirm:false}).expect(400);
    await api().get(n.runtime+'/products/2').expect(200);
    await client.post(n.path+'/reset').send({confirm:true}).expect(201,{collections:1,records:1,sequenceCursors:1});
    await api().get(n.runtime+'/products/1').expect(200,{id:1,name:'initial'});
    await api().get(n.runtime+'/products/2').expect(404);
    await api().get(n.runtime+'/state').expect(202);
    await api().get(q.runtime+'/products/2').expect(200);
    await api().get(q.runtime+'/state').expect(200,{state:'done'});
  });
  it('rolls back environment reset if a later stored seed is invalid',async()=>{
    const client=await logged(),n=await scope(client);
    const c1=(await client.post(n.path+'/collections').send({name:'First',basePath:'/first',initialRecords:[{id:1,name:'initial'}]}).expect(201)).body;
    const c2=(await client.post(n.path+'/collections').send({name:'Second',basePath:'/second',initialRecords:[{id:1}]}).expect(201)).body;
    await api().patch(n.runtime+'/first/1').send({name:'changed'}).expect(200);
    // Simulate a legacy/corrupt storage row using only an isolated test database.
    const db=app.get(DatabaseService);
    await db.collection.update({where:{id:c2.id},data:{seedJson:'[{"id":1},{"id":1}]'}});
    await client.post(n.path+'/reset').send({confirm:true}).expect(409);
    expect((await db.mockRecord.findFirstOrThrow({where:{collectionId:c1.id}})).dataJson).toContain('changed');
  });
  it('upgrades a phase five SQLite database without losing existing rows or enabling telemetry',async()=>{
    const schemaDir=join(dir,'previous');mkdirSync(schemaDir,{recursive:true});
    const migrationDir=join(schemaDir,'migrations');mkdirSync(migrationDir);
    cpSync('prisma/migrations',migrationDir,{recursive:true});
    rmSync(join(migrationDir,'20261217000300_traffic_metrics'),{recursive:true});
    cpSync('prisma/schema.prisma',join(schemaDir,'schema.prisma'));
    const database='file:'+join(dir,'upgrade.db').replace(/\\/g,'/');
    const env={...process.env,DATABASE_URL:database,RUST_LOG:'info'};
    execFileSync(process.execPath,[prisma,'migrate','deploy','--schema',join(schemaDir,'schema.prisma')],{env,stdio:'pipe'});
    const db=new PrismaClient({datasourceUrl:database});
    try{
      await db.$executeRaw`INSERT INTO Project (id,name,slug,createdAt,updatedAt) VALUES ('legacy-p','Legacy demo','legacy-demo',CURRENT_TIMESTAMP,CURRENT_TIMESTAMP)`;
      await db.$executeRaw`INSERT INTO Environment (id,projectId,name,slug,createdAt,updatedAt) VALUES ('legacy-e','legacy-p','Dev','dev',CURRENT_TIMESTAMP,CURRENT_TIMESTAMP)`;
      await db.$executeRaw`INSERT INTO MockEndpoint (id,environmentId,name,method,path,routeShape,responseJson,createdAt,updatedAt) VALUES ('legacy-m','legacy-e','Existing','GET','/legacy','/legacy','{"ok":true}',CURRENT_TIMESTAMP,CURRENT_TIMESTAMP)`;
      execFileSync(process.execPath,[prisma,'migrate','deploy','--schema','prisma/schema.prisma'],{env,stdio:'pipe'});
      expect(await db.environment.findUnique({where:{id:'legacy-e'}})).toMatchObject({metricsEnabled:false,slug:'dev'});
      expect(await db.mockEndpoint.findUnique({where:{id:'legacy-m'}})).toMatchObject({responseJson:'{"ok":true}'});
    }finally{await db.$disconnect();}
  },30000);
  it('runs the actual Node CLI against authenticated NestJS, exports/imports and checks runtime status',async()=>{
    const client=await logged(),n=await scope(client);
    await client.post(n.path+'/endpoints').send({name:'Demo',method:'GET',path:'/demo',response:{ok:true}}).expect(201);
    const address=app.getHttpServer().address();
    if(!address||typeof address==="string")throw new Error("Unexpected server address");
    const env={...process.env,MOCKFORGE_URL:'http://127.0.0.1:'+address.port,MOCKFORGE_ADMIN_USERNAME:'admin',MOCKFORGE_ADMIN_PASSWORD:password,MOCKFORGE_API_KEY:'',MOCKFORGE_BEARER_TOKEN:''};
    const cli=(...args:string[])=>run(process.execPath,[resolve('../../scripts/mockforge.mjs'),...args],{env,timeout:15000});
    expect(JSON.parse((await cli('projects','list')).stdout)).toEqual(expect.arrayContaining([expect.objectContaining({slug:n.p.slug})]));
    expect(JSON.parse((await cli('environments','list',n.p.slug)).stdout)).toEqual(expect.arrayContaining([expect.objectContaining({slug:'dev'})]));
    const file=join(dir,'bundle.json');
    await cli('export',n.p.slug,'--output',file);
    await expect(cli('export',n.p.slug,'--output',file)).rejects.toMatchObject({code:1});
    const imported=JSON.parse((await cli('import',file,'--slug','cli-import')).stdout);
    expect(imported.project.slug).toBe('cli-import');
    const result=JSON.parse((await cli('test','GET','/demo','--project','cli-import','--environment','dev')).stdout);
    expect(result).toMatchObject({status:200,body:{ok:true}});
    const statusOnly=JSON.parse((await cli('test','GET','/demo','--project','cli-import','--environment','dev','--status-only')).stdout);
    expect(statusOnly).not.toHaveProperty('body');
    const postman=join(dir,'postman.json'),openapi=join(dir,'openapi.json');
    writeFileSync(postman,JSON.stringify({info:{name:'Synthetic',schema:'https://schema.getpostman.com/json/collection/v2.1.0/collection.json'},item:[{name:'Demo',request:{method:'GET',url:'https://example.invalid/demo'},response:[{code:200,body:'{"ok":true}'}]}]}));
    writeFileSync(openapi,JSON.stringify({openapi:'3.0.3',info:{title:'Synthetic',version:'1'},paths:{'/demo':{get:{responses:{'200':{description:'OK',content:{'application/json':{example:{ok:true}}}}}}}}}));
    expect(JSON.parse((await cli('import',postman,'--format','postman','--slug','cli-postman')).stdout).project.slug).toBe('cli-postman');
    expect(JSON.parse((await cli('import',openapi,'--format','openapi','--slug','cli-openapi')).stdout).project.slug).toBe('cli-openapi');
    await expect(cli('test','GET','/missing','--project','cli-import','--environment','dev')).rejects.toMatchObject({code:1});
    expect(JSON.parse((await cli('test','GET','/missing','--project','cli-import','--environment','dev','--expect-status','404')).stdout).status).toBe(404);
    expect(JSON.parse((await cli('metrics',n.p.slug,'dev')).stdout).total).toBe(0);
    await expect(cli('reset',n.p.slug,'dev')).rejects.toMatchObject({code:1});
    expect(JSON.parse((await cli('reset',n.p.slug,'dev','--yes')).stdout).collections).toBe(0);
  },30000);
});
