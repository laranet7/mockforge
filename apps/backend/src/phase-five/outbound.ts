import { BadGatewayException, BadRequestException, Body, Controller, Delete, ForbiddenException, GatewayTimeoutException, Get, HttpCode, HttpException, Injectable, Param, Patch, Post } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import type { Environment, MockWebhook } from '@prisma/client';
import type { Request, Response } from 'express';
import { DatabaseService } from '../database/database.service';
import { EnvironmentsService } from '../environments/environments.service';
import { object } from '../collections/collection-data';
import { forbiddenField, literalPath } from './dynamic-path';
import { MOCK_METHODS } from '../mocks/mock.dto';
import { hasNoBody } from '../mocks/mock-definition';

const MAX_OUT=64*1024, MAX_IN=128*1024;
function originOf(value:unknown):string {
  if(typeof value!=='string'||!value||value.length>256)throw new BadRequestException('Invalid outbound origin');
  try{
    const u=new URL(value);
    if(!['http:','https:'].includes(u.protocol)||u.username||u.password||u.pathname!=='/'||u.search||u.hash||value.replace(/\/$/,'')!==u.origin)throw Error();
    // Do not allow direct calls to MockForge's usual API and UI listeners.
    if(['127.0.0.1','localhost','[::1]','host.docker.internal','backend','frontend','0.0.0.0'].includes(u.hostname)&&[String(process.env.PORT??3000),'3000','4200','8080'].includes(u.port))throw Error();
    return u.origin;
  }catch{throw new BadRequestException('Invalid outbound origin');}
}
function allowedOrigins():string[]{
  // Trust only origins deliberately provisioned by the local process operator.
  return [...new Set((process.env.MOCKFORGE_OUTBOUND_ORIGINS??'').split(',').slice(0,20).map(x=>x.trim()).filter(Boolean).flatMap(v=>{try{return [originOf(v)];}catch{return [];}}))];
}
function checkOrigin(value:unknown):string{
  const origin=originOf(value);
  if(!allowedOrigins().includes(origin))throw new ForbiddenException('Outbound destination is not allowlisted');
  return origin;
}
function safePath(path:unknown):string{if(!literalPath(path))throw new BadRequestException('Use a literal outbound path');return path;}
function validatePayload(value:unknown){
  const data=JSON.stringify(value);
  if(data===undefined||Buffer.byteLength(data)>MAX_OUT)throw new BadRequestException('Outbound JSON must be at most 64 KiB');
  // Explicitly reject common credential fields, even nested. Only synthetic payloads are supported.
  const queue=[value];while(queue.length){const node=queue.pop();if(node&&typeof node==='object'){for(const [key,child] of Object.entries(node)){if(forbiddenField.test(key))throw new BadRequestException('Credential-like outbound fields are not allowed');queue.push(child);}}}
  return data;
}
function queryString(req:Request):string{
  const raw=req.originalUrl.split('?').slice(1).join('?');
  if(!raw)return '';
  if(raw.length>2048)throw new BadRequestException('Outbound query is too large');
  const params=new URLSearchParams(raw);
  if([...params].length>30||[...params.keys()].some(k=>forbiddenField.test(k)||k.length>64))throw new BadRequestException('Invalid or credential-like outbound query');
  return '?'+params.toString();
}
function depthSafe(value:unknown){
  const pending=[{value,depth:0}];while(pending.length){const item=pending.pop()!;if(item.value&&typeof item.value==='object'){if(item.depth>=32)throw Error();for(const v of Object.values(item.value))pending.push({value:v,depth:item.depth+1});}}
}
interface Delivery {status:number;durationMs:number;ok:boolean;body?:unknown}
@Injectable()
export class OutboundService {
  private active=0;
  constructor(private readonly db:DatabaseService,private readonly envs:EnvironmentsService){}
  private async deliver(origin:string,path:string,method:string,body:string|undefined,query='',webhook=false):Promise<Delivery>{
    const verified=checkOrigin(origin),literal=safePath(path);
    if(this.active>=8)throw new HttpException('Outbound concurrency limit reached',429);
    this.active++;
    const start=performance.now(),signal=AbortSignal.timeout(5000);
    let response:globalThis.Response|undefined;
    try{
      const target=new URL(verified+literal+query);
      if(target.origin!==verified)throw new BadRequestException('Invalid outbound destination');
      response=await fetch(target,{method,headers:{accept:'application/json','x-mockforge-outbound':'1',...(webhook?{'x-mockforge-event':'synthetic'}:{}),...(body!==undefined?{'content-type':'application/json'}:{})},body,redirect:'manual',signal,credentials:'omit'});
      if(response.status>=300&&response.status<400&&response.status!==304)throw new BadGatewayException('Upstream redirect blocked');
      const result:Delivery={status:response.status,ok:response.ok,durationMs:0};
      if(webhook||hasNoBody(response.status)){await response.body?.cancel();result.durationMs=Math.round(performance.now()-start);return result;}
      const type=response.headers.get('content-type')??'';
      if(!/^application\/(?:json|[a-z0-9.+-]+\+json)(?:;|$)/i.test(type))throw new BadGatewayException('Upstream must return JSON');
      const declared=Number(response.headers.get('content-length')??0);
      if(declared>MAX_IN)throw new BadGatewayException('Upstream response exceeds 128 KiB');
      const chunks:Uint8Array[]=[];let size=0;
      const reader=response.body?.getReader();
      if(reader)try{for(;;){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>MAX_IN)throw new BadGatewayException('Upstream response exceeds 128 KiB');chunks.push(value);}}finally{await reader.cancel().catch(()=>{});reader.releaseLock();}
      try{result.body=JSON.parse(Buffer.concat(chunks).toString('utf8'));depthSafe(result.body);}catch{throw new BadGatewayException('Upstream returned invalid or deeply nested JSON');}
      result.durationMs=Math.round(performance.now()-start);return result;
    }catch(error){
      if(error instanceof HttpException)throw error;
      if(signal.aborted)throw new GatewayTimeoutException('Outbound request timed out');
      throw new BadGatewayException('Outbound request failed');
    }finally{this.active--;if(response?.body&&!response.body.locked)void response.body.cancel().catch(()=>{});}
  }
  async settings(p:string,e:string){
    const env=await this.envs.get(p,e);
    return {enabled:env.proxyEnabled,origin:env.proxyOrigin,methods:JSON.parse(env.proxyMethods) as string[],paths:JSON.parse(env.proxyPaths) as string[],origins:allowedOrigins(),requireApiKey:env.requireApiKey};
  }
  async update(p:string,e:string,input:unknown){
    const env=await this.envs.get(p,e),o=object(input),enabled=o['enabled'],methods=o['methods'],paths=o['paths'];
    if(typeof enabled!=='boolean'||!Array.isArray(methods)||!methods.length||methods.length>MOCK_METHODS.length||!methods.every(m=>MOCK_METHODS.some(v=>v===m))||new Set(methods).size!==methods.length||!Array.isArray(paths)||paths.length>20||!paths.every(literalPath)||new Set(paths).size!==paths.length)throw new BadRequestException('Invalid upstream methods or path prefixes');
    const origin=enabled?checkOrigin(o['origin']):o['origin']===''?'':originOf(o['origin']);
    if(enabled&&(!env.requireApiKey||!paths.length))throw new BadRequestException('Enable runtime API key and configure an upstream path prefix first');
    await this.db.environment.update({where:{id:e,projectId:p},data:{proxyEnabled:enabled,proxyOrigin:origin,proxyMethods:JSON.stringify(methods),proxyPaths:JSON.stringify(paths)}});
    return this.settings(p,e);
  }
  async proxy(env:Environment,req:Request,res:Response,path:string){
    if(!env.proxyEnabled)return false;
    const methods=JSON.parse(env.proxyMethods) as string[],paths=JSON.parse(env.proxyPaths) as string[];
    if(!methods.includes(req.method)||!literalPath(path)||path==='/auth'||path.startsWith('/auth/')||!paths.some(p=>path===p||path.startsWith(p+'/')))return false;
    res.locals['mockVariant']='upstream';
    if(!env.requireApiKey)throw new ForbiddenException('Upstream fallback requires runtime API key');
    if(req.get('x-mockforge-outbound'))throw new BadGatewayException('Recursive outbound request blocked');
    const query=queryString(req);
    let body:string|undefined;
    if(['POST','PUT','PATCH'].includes(req.method)){
      if(!req.is('application/json'))throw new BadRequestException('Outbound mutations require application/json');
      body=validatePayload(req.body);
    }
    const result=await this.deliver(env.proxyOrigin,path,req.method,body,query);
    res.status(result.status);
    if(hasNoBody(result.status))res.end();else res.json(result.body);
    return true;
  }
  private view({payloadJson,...row}:MockWebhook){return {...row,payload:JSON.parse(payloadJson) as unknown};}
  async hooks(p:string,e:string){await this.envs.get(p,e);return (await this.db.mockWebhook.findMany({where:{environmentId:e},orderBy:{name:'asc'}})).map(r=>this.view(r));}
  private definition(input:unknown){
    const o=object(input),name=o['name'],enabled=o['enabled'];
    if(typeof name!=='string'||!name.trim()||name.length>100||typeof enabled!=='boolean')throw new BadRequestException('Invalid webhook name or enabled state');
    return {name:name.trim(),origin:checkOrigin(o['origin']),path:safePath(o['path']),payloadJson:validatePayload(o['payload']),enabled};
  }
  async createHook(p:string,e:string,input:unknown){
    await this.envs.get(p,e);const data=this.definition(input);
    return this.db.$transaction(async tx=>{
      if(await tx.mockWebhook.count({where:{environmentId:e}})>=50)throw new BadRequestException('At most 50 webhooks per environment');
      return this.view(await tx.mockWebhook.create({data:{...data,environmentId:e}}));
    });
  }
  async updateHook(p:string,e:string,id:string,input:unknown){await this.envs.get(p,e);return this.view(await this.db.mockWebhook.update({where:{id,environmentId:e},data:this.definition(input)}));}
  async deleteHook(p:string,e:string,id:string){await this.envs.get(p,e);await this.db.mockWebhook.delete({where:{id,environmentId:e}});}
  async sendHook(p:string,e:string,id:string){
    await this.envs.get(p,e);const hook=await this.db.mockWebhook.findUniqueOrThrow({where:{id,environmentId:e}});
    if(!hook.enabled)throw new BadRequestException('Webhook is disabled');
    // Revalidate configuration on each outbound delivery; never accept a destination from runtime traffic.
    return this.deliver(hook.origin,hook.path,'POST',validatePayload(JSON.parse(hook.payloadJson)),'',true);
  }
}
@ApiTags('Outbound mock tools')
@Controller('api/projects/:p/environments/:e/outbound')
export class OutboundController{
  constructor(private readonly outbound:OutboundService){}
  @Get('proxy') settings(@Param('p') p:string,@Param('e') e:string){return this.outbound.settings(p,e);}
  @Patch('proxy') update(@Param('p') p:string,@Param('e') e:string,@Body() input:unknown){return this.outbound.update(p,e,input);}
  @Get('webhooks') hooks(@Param('p') p:string,@Param('e') e:string){return this.outbound.hooks(p,e);}
  @Post('webhooks') create(@Param('p') p:string,@Param('e') e:string,@Body() input:unknown){return this.outbound.createHook(p,e,input);}
  @Patch('webhooks/:id') edit(@Param('p') p:string,@Param('e') e:string,@Param('id') id:string,@Body() input:unknown){return this.outbound.updateHook(p,e,id,input);}
  @Delete('webhooks/:id') @HttpCode(204) delete(@Param('p') p:string,@Param('e') e:string,@Param('id') id:string){return this.outbound.deleteHook(p,e,id);}
  @Post('webhooks/:id/send') @HttpCode(200) send(@Param('p') p:string,@Param('e') e:string,@Param('id') id:string){return this.outbound.sendHook(p,e,id);}
}
