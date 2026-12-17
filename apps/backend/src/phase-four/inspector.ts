import { BadRequestException, Body, Controller, Delete, Get, HttpCode, Injectable, Param, Patch, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { IsBoolean } from 'class-validator';
import { randomUUID } from 'node:crypto';
import type { Environment } from '@prisma/client';
import type { Request, Response } from 'express';
import { DatabaseService } from '../database/database.service';
import { EnvironmentsService } from '../environments/environments.service';

const SENSITIVE = /password|passwd|credential|secret|token|authorization|cookie|api.?key|session|private.?key|pin|otp/i;
const TTL = 24 * 60 * 60 * 1000;
const OMITTED = '[omitted]';
function preview(value: unknown): unknown {
  let budget = 120;
  function redact(v: unknown, depth = 0): unknown {
    if (--budget < 0 || depth > 8) return OMITTED;
    if (Array.isArray(v)) return v.slice(0, 30).map(item => redact(item, depth + 1));
    if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).slice(0,30).map(([k,x]) => [k.slice(0,80), SENSITIVE.test(k) ? '[redacted]' : redact(x,depth+1)]));
    return typeof v === 'string' ? v.slice(0,256) : v;
  }
  const result = redact(value);
  return Buffer.byteLength(JSON.stringify(result) ?? '') <= 4096 ? result : OMITTED;
}
function headers(source: Record<string, unknown>) {
  return Object.fromEntries(Object.entries(source).filter(([k]) => ['content-type','accept','x-scenario','x-total-count','x-page','x-page-size'].includes(k.toLowerCase())).map(([k,v])=>[k,preview(v)]));
}
interface Entry { id:string; environmentId:string; at:number; method:string; path:string; status:number; durationMs:number; variant:string; queryKeys:string[]; requestHeaders:unknown; responseHeaders:unknown; requestBody?:unknown; responseBody?:unknown }
class InspectorDto { @IsBoolean() enabled!:boolean; @IsBoolean() bodies!:boolean; }

@Injectable()
export class InspectorService {
  private entries: Entry[] = [];
  private readonly versions = new Map<string, number>();
  constructor(private readonly db:DatabaseService,private readonly envs:EnvironmentsService) {}
  private prune() { this.entries = this.entries.filter(e=>e.at>Date.now()-TTL); }
  async settings(p:string,e:string) { const env=await this.envs.get(p,e); return {enabled:env.inspectorEnabled,bodies:env.inspectorBodies}; }
  async update(p:string,e:string,dto:InspectorDto) {
    await this.envs.get(p,e); await this.db.environment.update({where:{id:e,projectId:p},data:{inspectorEnabled:dto.enabled,inspectorBodies:dto.enabled&&dto.bodies}});
    if (!dto.enabled || !dto.bodies) this.erase(e);
    return this.settings(p,e);
  }
  private erase(e:string) { this.entries=this.entries.filter(row=>row.environmentId!==e); this.versions.set(e,(this.versions.get(e)??0)+1); if(this.versions.size>2000) this.versions.delete(this.versions.keys().next().value!); }
  async clear(p:string,e:string) { await this.envs.get(p,e); this.erase(e); }
  async list(p:string,e:string,query:Record<string,unknown>) {
    await this.envs.get(p,e); this.prune();
    const page=Number(query['page']??1), status=query['status'], method=query['method'], q=query['q'];
    if(!Number.isInteger(page)||page<1||page>1000|| (status!==undefined&&(typeof status!=='string'||!/^\d{3}$/.test(status))) || (method!==undefined&&(typeof method!=='string'||!/^([A-Z]{1,12})$/.test(method))) || (q!==undefined&&(typeof q!=='string'||q.length>256))) throw new BadRequestException('Invalid inspector filter');
    const filtered=this.entries.filter(row=>row.environmentId===e&&(!status||row.status===Number(status))&&(!method||row.method===method)&&(!q||row.path.includes(String(q)))).reverse();
    return {items:filtered.slice((page-1)*25,page*25).map(({environmentId,...row})=>({...row,at:new Date(row.at).toISOString()})),total:filtered.length,page,pageSize:25};
  }
  capture(env:Environment,req:Request,res:Response,path:string) {
    if(!env.inspectorEnabled) return;
    const start=performance.now(), version=this.versions.get(env.id)??0;
    const bodies=env.inspectorBodies&&path!=='/auth'&&!path.startsWith('/auth/');
    const requestBody=bodies?preview(req.body):undefined;
    const requestHeaders=headers(req.headers);
    let responseBody:unknown;
    // Runtime JSON is sent by Express's json or end. Capture only bounded parsed JSON.
    const end=res.end.bind(res);
    res.end=((chunk?:unknown,...args:unknown[])=>{
      if(bodies && (typeof chunk==='string'||Buffer.isBuffer(chunk)) && Buffer.byteLength(chunk)<=128*1024) {
        try {responseBody=preview(JSON.parse(chunk.toString()));} catch {responseBody=OMITTED;}
      }
      return Reflect.apply(end,res,[chunk,...args]);
    }) as typeof res.end;
    res.once('finish',()=>{
      if((this.versions.get(env.id)??0)!==version) return;
      this.prune();
      if(this.entries.filter(e=>e.environmentId===env.id).length>=200) this.entries.splice(this.entries.findIndex(e=>e.environmentId===env.id),1);
      this.entries.push({id:randomUUID(),environmentId:env.id,at:Date.now(),method:req.method.slice(0,12),path:path.slice(0,256),status:res.statusCode,durationMs:Math.round(performance.now()-start),variant:String(res.locals['mockVariant']??'unmatched'),queryKeys:Object.keys(req.query).slice(0,30).map(k=>k.slice(0,80)),requestHeaders,responseHeaders:headers(res.getHeaders()),requestBody,responseBody});
      if(this.entries.length>1000) this.entries.shift();
    });
  }
}
@ApiTags('Request inspector')
@Controller('api/projects/:p/environments/:e/inspector')
export class InspectorController {
  constructor(private readonly inspector:InspectorService){}
  @Get('settings') settings(@Param('p') p:string,@Param('e') e:string){return this.inspector.settings(p,e);}
  @Patch('settings') update(@Param('p') p:string,@Param('e') e:string,@Body() dto:InspectorDto){return this.inspector.update(p,e,dto);}
  @Get() list(@Param('p') p:string,@Param('e') e:string,@Query() q:Record<string,unknown>){return this.inspector.list(p,e,q);}
  @Delete() @HttpCode(204) clear(@Param('p') p:string,@Param('e') e:string){return this.inspector.clear(p,e);}
}
