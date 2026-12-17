import { BadRequestException, Body, ConflictException, Controller, Delete, ForbiddenException, Get, HttpCode, HttpException, Injectable, NotFoundException, Param, Patch, Post, UnauthorizedException } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import type { Environment, MockUser } from '@prisma/client';
import { createHash, createHmac, randomBytes, randomUUID, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import type { Request, Response } from 'express';
import { DatabaseService } from '../database/database.service';
import { EnvironmentsService } from '../environments/environments.service';
import { object } from '../collections/collection-data';
const derive = promisify(scrypt);
const AUTH = '/auth/';
const ROUTES = new Set(['/auth/login','/auth/refresh','/auth/me','/auth/logout']);
const pathPattern = /^\/(?:[A-Za-z0-9_~.-]+\/)*[A-Za-z0-9_~.-]+$/;
interface Policy { path:string; roles:string[]; permissions:string[] }
interface Session { environmentId:string; userId:string; expires:number; refreshHash:string; generation:number }
const digest=(v:string)=>createHash('sha256').update(v).digest('hex');
const equals=(a:string,b:string)=>Buffer.byteLength(a)===Buffer.byteLength(b)&&timingSafeEqual(Buffer.from(a),Buffer.from(b));
const validName=(v:unknown):v is string=>typeof v==='string'&&/^[A-Za-z0-9_.@-]{1,64}$/.test(v);
function names(v:unknown):string[] {
  if(!Array.isArray(v)||v.length>20||!v.every(validName)||new Set(v).size!==v.length) throw new BadRequestException('Use up to 20 unique role or permission names');
  return v;
}
function password(v:unknown):v is string {return typeof v==='string'&&v.length>=8&&v.length<=128;}
async function hash(v:string,salt=randomBytes(16).toString('hex')) {return salt+':'+(await derive(v,salt,32) as Buffer).toString('hex');}
function publicUser(u:MockUser) {return {id:u.id,username:u.username,roles:JSON.parse(u.rolesJson) as string[],permissions:JSON.parse(u.permissionsJson) as string[],blocked:u.blocked};}
function policies(input:unknown):Policy[] {
  if(!Array.isArray(input)||input.length>50) throw new BadRequestException('At most 50 policies');
  const result=input.map(x=>{const o=object(x); const path=o['path']; if(typeof path!=='string'||path.length>256||!pathPattern.test(path)||path.split('/').some(s=>s==='.'||s==='..')||path==='/auth'||path.startsWith(AUTH))throw new BadRequestException('Invalid protected path'); return {path,roles:names(o['roles']??[]),permissions:names(o['permissions']??[])};});
  if(new Set(result.map(p=>p.path)).size!==result.length) throw new BadRequestException('Duplicate protected path');
  return result;
}

@Injectable()
export class MockAuthenticationService {
  private readonly key=randomBytes(32);
  private readonly sessions=new Map<string,Session>();
  private activeHashes=0;
  constructor(private readonly db:DatabaseService,private readonly envs:EnvironmentsService){}
  private prune(){for(const [id,s] of this.sessions) if(s.expires<=Date.now())this.sessions.delete(id);}
  private revoke(environmentId:string,userId?:string){for(const [id,s] of this.sessions)if(s.environmentId===environmentId&&(!userId||s.userId===userId))this.sessions.delete(id);}
  async settings(p:string,e:string){const env=await this.envs.get(p,e);return {enabled:env.mockAuthEnabled,ttlSeconds:env.mockAuthTtl,policies:JSON.parse(env.mockAuthPolicies) as Policy[],users:(await this.db.mockUser.findMany({where:{environmentId:e},orderBy:{username:'asc'}})).map(publicUser)};}
  async configure(p:string,e:string,input:unknown){
    const env=await this.envs.get(p,e), o=object(input), enabled=o['enabled'], ttl=o['ttlSeconds'];
    if(typeof enabled!=='boolean'||typeof ttl!=='number'||!Number.isInteger(ttl)||ttl<5||ttl>3600)throw new BadRequestException('ttlSeconds must be an integer from 5 to 3600 and enabled must be boolean');
    const rules=policies(o['policies']);
    await this.db.$transaction(async tx=>{
      if(enabled){
        const ep=await tx.mockEndpoint.findFirst({where:{environmentId:e,OR:[{path:'/auth'},{path:{startsWith:AUTH}}]}});
        const collection=await tx.collection.findFirst({where:{environmentId:e,OR:[{basePath:'/auth'},{basePath:{startsWith:AUTH}}]}});
        if(ep||collection)throw new ConflictException('Remove existing /auth mocks before enabling simulated authentication');
      }
      await tx.environment.update({where:{id:e,projectId:p},data:{mockAuthEnabled:enabled,mockAuthTtl:ttl,mockAuthPolicies:JSON.stringify(rules)}});
    });
    if(env.mockAuthEnabled!==enabled||env.mockAuthTtl!==ttl)this.revoke(e);
    return this.settings(p,e);
  }
  async create(p:string,e:string,input:unknown){
    await this.envs.get(p,e);const o=object(input),username=o['username'],pw=o['password'];
    if(!validName(username)||!password(pw))throw new BadRequestException('Use a synthetic username and password of 8–128 characters');
    const rolesJson=JSON.stringify(names(o['roles']??[])),permissionsJson=JSON.stringify(names(o['permissions']??[]));
    if(this.activeHashes>=8)throw new HttpException('Try again later',429);
    this.activeHashes++;let passwordHash:string;try{passwordHash=await hash(pw);}finally{this.activeHashes--;}
    return this.db.$transaction(async tx=>{if(await tx.mockUser.count({where:{environmentId:e}})>=50)throw new BadRequestException('At most 50 synthetic users');
      return publicUser(await tx.mockUser.create({data:{environmentId:e,username,passwordHash,rolesJson,permissionsJson}}));});
  }
  async update(p:string,e:string,id:string,input:unknown){
    await this.envs.get(p,e);const o=object(input),blocked=o['blocked'];
    if(typeof blocked!=='boolean')throw new BadRequestException('blocked must be boolean');
    const user=await this.db.mockUser.update({where:{id,environmentId:e},data:{blocked,rolesJson:JSON.stringify(names(o['roles'])),permissionsJson:JSON.stringify(names(o['permissions']))}});
    this.revoke(e,id);return publicUser(user);
  }
  async delete(p:string,e:string,id:string){await this.envs.get(p,e);await this.db.mockUser.delete({where:{id,environmentId:e}});this.revoke(e,id);}
  private async sessionUser(env:Environment,id:string,s:Session|undefined){if(!s||s.environmentId!==env.id||s.expires<=Date.now())throw new UnauthorizedException('Invalid or expired mock session');const user=await this.db.mockUser.findFirst({where:{id:s.userId,environmentId:env.id,blocked:false}});if(!user){this.sessions.delete(id);throw new UnauthorizedException('Invalid or expired mock session');}return user;}
  private sign(value:string){return createHmac('sha256',this.key).update(value).digest('base64url');}
  private tokens(env:Environment,id:string,s:Session,u:MockUser,refreshToken:string){
    const now=Math.floor(Date.now()/1000),header=Buffer.from(JSON.stringify({alg:'HS256',typ:'JWT'})).toString('base64url');
    const payload=Buffer.from(JSON.stringify({iss:'mockforge-synthetic',aud:env.id,sub:u.id,sid:id,gen:s.generation,iat:now,exp:now+env.mockAuthTtl,roles:JSON.parse(u.rolesJson),permissions:JSON.parse(u.permissionsJson)})).toString('base64url');
    const data=header+'.'+payload;
    return {accessToken:data+'.'+this.sign(data),refreshToken,tokenType:'Bearer',expiresIn:env.mockAuthTtl,user:publicUser(u)};
  }
  private async bearer(env:Environment,req:Request){
    const value=req.get('authorization')??'';
    if(value.length>4096||!/^Bearer [A-Za-z0-9_.-]+$/.test(value))throw new UnauthorizedException('Mock bearer token required');
    let claims:Record<string,unknown>;
    try{const [h,p,s,...extra]=value.slice(7).split('.');if(!h||!p||!s||extra.length||!equals(s,this.sign(h+'.'+p)))throw Error();claims=object(JSON.parse(Buffer.from(p,'base64url').toString()));if(claims['iss']!=='mockforge-synthetic'||claims['aud']!==env.id||typeof claims['exp']!=='number'||claims['exp']<=Math.floor(Date.now()/1000)||typeof claims['sid']!=='string')throw Error();}catch{throw new UnauthorizedException('Invalid or expired mock token');}
    const id=String(claims['sid']),session=this.sessions.get(id);
    if(!session||session.generation!==claims['gen']||session.userId!==claims['sub'])throw new UnauthorizedException('Invalid or revoked mock token');
    return {id,user:await this.sessionUser(env,id,session)};
  }
  async dispatch(env:Environment,req:Request,res:Response,path:string):Promise<boolean>{
    if(!env.mockAuthEnabled)return false;
    if(path==='/auth'||path.startsWith(AUTH)){
      if(!ROUTES.has(path))throw new NotFoundException('Mock auth route not found');
      const expected=path==='/auth/me'?'GET':'POST';if(req.method!==expected){res.set('Allow',expected).status(405).json({statusCode:405,message:'Method not allowed'});return true;}
      res.locals['mockVariant']='auth';res.set('Cache-Control','no-store');
      if(path==='/auth/login'){
        const o=object(req.body),username=o['username'],pw=o['password'];
        if(!validName(username)||!password(pw))throw new UnauthorizedException('Invalid mock credentials');
        if(this.activeHashes>=8)throw new HttpException('Try again later',429);
        this.activeHashes++;
        let u:MockUser|null;let valid:boolean;
        try{u=await this.db.mockUser.findUnique({where:{environmentId_username:{environmentId:env.id,username}}});const stored=u?.passwordHash??'00000000000000000000000000000000:'+ '0'.repeat(64);valid=equals(await hash(pw,stored.split(':')[0]),stored);}finally{this.activeHashes--;}
        if(!u||u.blocked||!valid)throw new UnauthorizedException('Invalid mock credentials');
        this.prune();if(this.sessions.size>=1000)throw new HttpException('Mock session capacity reached',429);
        const id=randomUUID(),refreshToken=randomBytes(32).toString('hex'),s={environmentId:env.id,userId:u.id,expires:Date.now()+24*60*60*1000,refreshHash:digest(refreshToken),generation:0};this.sessions.set(id,s);res.json(this.tokens(env,id,s,u,refreshToken));return true;
      }
      if(path==='/auth/refresh'){
        const token=object(req.body)['refreshToken'];if(typeof token!=='string'||!/^\w{64}$/.test(token))throw new UnauthorizedException('Invalid mock refresh token');
        const tokenHash=digest(token);
        const entry=[...this.sessions].find(([,s])=>s.environmentId===env.id&&equals(s.refreshHash,tokenHash));
        if(!entry)throw new UnauthorizedException('Invalid mock refresh token');
        const [id,s]=entry,user=await this.sessionUser(env,id,s);
        // Check again after the asynchronous user lookup to prevent concurrent refresh reuse.
        if(this.sessions.get(id)!==s||!equals(s.refreshHash,tokenHash))throw new UnauthorizedException('Invalid mock refresh token');
        const rotated=randomBytes(32).toString('hex');s.refreshHash=digest(rotated);s.generation++;res.json(this.tokens(env,id,s,user,rotated));return true;
      }
      const {id,user}=await this.bearer(env,req);
      if(path==='/auth/logout'){this.sessions.delete(id);res.status(204).end();}else res.json(publicUser(user));return true;
    }
    const matching=(JSON.parse(env.mockAuthPolicies) as Policy[]).filter(p=>path===p.path||path.startsWith(p.path+'/')).sort((a,b)=>b.path.length-a.path.length)[0];
    if(matching){const {user}=await this.bearer(env,req),u=publicUser(user);if((matching.roles.length&&!matching.roles.some(r=>u.roles.includes(r)))||!matching.permissions.every(p=>u.permissions.includes(p)))throw new ForbiddenException('Insufficient mock permissions');}
    return false;
  }
}
@ApiTags('Mock authentication')
@Controller('api/projects/:p/environments/:e/mock-auth')
export class MockAuthenticationController {
  constructor(private readonly auth:MockAuthenticationService){}
  @Get() settings(@Param('p') p:string,@Param('e') e:string){return this.auth.settings(p,e);}
  @Patch() configure(@Param('p') p:string,@Param('e') e:string,@Body() input:unknown){return this.auth.configure(p,e,input);}
  @Post('users') create(@Param('p') p:string,@Param('e') e:string,@Body() input:unknown){return this.auth.create(p,e,input);}
  @Patch('users/:id') update(@Param('p') p:string,@Param('e') e:string,@Param('id') id:string,@Body() input:unknown){return this.auth.update(p,e,id,input);}
  @Delete('users/:id') @HttpCode(204) delete(@Param('p') p:string,@Param('e') e:string,@Param('id') id:string){return this.auth.delete(p,e,id);}
}
