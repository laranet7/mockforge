import { BadRequestException, Body, Controller, Get, Injectable, NotFoundException, Param, Post, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';
import { DatabaseService } from '../database/database.service';
import { CreateNamespaceDto } from '../common/namespace.dto';
import { object, overlappingPath, parseSeed, settings, type JsonRecord } from '../collections/collection-data';
import { createDefinition, hasNoBody, publicDefinition } from '../mocks/mock-definition';
import { routeShape } from '../phase-five/dynamic-path';
import { CreateMockDto, MOCK_METHODS } from '../mocks/mock.dto';

const LIMIT=240*1024;
function dto<T extends object>(type:new()=>T, input:unknown):T {
  const instance=plainToInstance(type,object(input));
  if(validateSync(instance,{whitelist:true,forbidNonWhitelisted:true,validationError:{target:false,value:false}}).length)throw new BadRequestException('Invalid portable definition or namespace');
  return instance;
}
function array(input:unknown,max:number,label:string):unknown[]{if(!Array.isArray(input)||input.length>max)throw new BadRequestException(label+' must be an array of at most '+max+' items');return input;}
const size=(input:unknown)=>Buffer.byteLength(JSON.stringify(input));
function limited<T>(input:T):T{if(size(input)>LIMIT)throw new BadRequestException('Portable JSON exceeds 240 KiB');return input;}
function namespace(input:unknown){const o=object(input);const n=dto(CreateNamespaceDto,{name:o['name'],slug:o['slug']});return {name:n.name.trim(),slug:n.slug};}
function endpoint(input:unknown){const raw=object(input),parsed=dto(CreateMockDto,input); parsed.response=raw['response']; if (Object.hasOwn(raw,'rules')) parsed.rules=raw['rules']; if(Object.hasOwn(raw,'sequence')) parsed.sequence=raw['sequence']; if(Object.hasOwn(raw,'headers')) parsed.headers=object(raw['headers']); return createDefinition(parsed);}
function portableEndpoint(row:Parameters<typeof publicDefinition>[0]){
  const {id,environmentId,createdAt,updatedAt,sequenceIndex,...definition}=publicDefinition(row);
  return definition;
}
@Injectable()
export class PortabilityService {
  constructor(private readonly db:DatabaseService){}
  async export(id:string,includeRecords:boolean){
    // Read a bounded number of rows in a consistent snapshot, checking the
    // portable byte budget as each environment/collection is assembled.
    return this.db.$transaction(async tx=>{
      const project=await tx.project.findUnique({where:{id},include:{environments:{take:21,orderBy:{slug:'asc'}}}});
      if(!project)throw new NotFoundException('Project not found');
      if(project.environments.length>20)throw new BadRequestException('At most 20 environments per bundle');
      const environments:JsonRecord[]=[];
      const bundle={format:'mockforge-project',version:1,project:{name:project.name,slug:project.slug,environments}};
      for(const e of project.environments){
        const count=await tx.mockEndpoint.count({where:{environmentId:e.id}});
        if(count>200)throw new BadRequestException('At most 200 endpoints per environment');
        const endpoints:JsonRecord[]=[],collections:JsonRecord[]=[];
        environments.push({name:e.name,slug:e.slug,endpoints,collections});
        const ids=await tx.mockEndpoint.findMany({where:{environmentId:e.id},select:{id:true},orderBy:{id:'asc'}});
        for(const {id} of ids){endpoints.push(portableEndpoint(await tx.mockEndpoint.findUniqueOrThrow({where:{id}})));limited(bundle);}
        const cs=await tx.collection.findMany({where:{environmentId:e.id},take:51,select:{id:true},orderBy:{id:'asc'}});
        if(cs.length>50)throw new BadRequestException('At most 50 collections per environment');
        for(const {id} of cs){
          const c=await tx.collection.findUniqueOrThrow({where:{id}});
          const records:unknown[]=[];
          collections.push({name:c.name,basePath:c.basePath,enabled:c.enabled,initialRecords:JSON.parse(c.seedJson),...(includeRecords?{records}:{})});limited(bundle);
          if(includeRecords){const rs=await tx.mockRecord.findMany({where:{collectionId:id},select:{id:true},orderBy:{id:'asc'}});for(const r of rs){records.push(JSON.parse((await tx.mockRecord.findUniqueOrThrow({where:{id:r.id}})).dataJson));limited(bundle);}}
        }
      }
      return limited(bundle);
    },{timeout:15000});
  }
  async import(input:unknown){
    const o=object(input), bundle=object(limited(o['bundle']));
    if(bundle['format']!=='mockforge-project'||bundle['version']!==1)throw new BadRequestException('Unsupported MockForge bundle format');
    const project=object(bundle['project']),n=namespace({name:o['name']??project['name'],slug:o['slug']});
    const envs=array(project['environments'],20,'environments').map(value=>{
      const env=object(value), e=namespace(env), endpoints=array(env['endpoints'],200,'endpoints').map(endpoint);
      if(new Set(endpoints.map(m=>m.method+' '+m.routeShape)).size!==endpoints.length)throw new BadRequestException('Duplicate endpoint in bundle');
      const collections=array(env['collections'],50,'collections').map(value=>{
        const c=object(value), config=settings({name:c['name'],basePath:c['basePath'],enabled:c['enabled'],initialRecords:c['initialRecords']});
        const seed=parseSeed(c['initialRecords']),rows=Object.hasOwn(c,'records')?parseSeed(c['records']):seed;
        return {...config,seedJson:JSON.stringify(seed.map(r=>r.value)),rows};
      });
      if(collections.some((c,i)=>collections.slice(i+1).some(d=>overlappingPath(c.basePath,d.basePath))))throw new BadRequestException('Overlapping collection paths');
      return {...e,endpoints,collections};
    });
    if(new Set(envs.map(e=>e.slug)).size!==envs.length)throw new BadRequestException('Duplicate environment in bundle');
    return this.db.$transaction(async tx=>{
      const created=await tx.project.create({data:n});
      for(const env of envs){
        const e=await tx.environment.create({data:{name:env.name,slug:env.slug,projectId:created.id}});
        if(env.endpoints.length)await tx.mockEndpoint.createMany({data:env.endpoints.map(d=>({...d,environmentId:e.id}))});
        for(const {rows,...config} of env.collections){const c=await tx.collection.create({data:{...config,environmentId:e.id}});if(rows.length)await tx.mockRecord.createMany({data:rows.map(({recordKey,dataJson})=>({collectionId:c.id,recordKey,dataJson}))});}
      }
      return {project:created,warnings:['Runtime keys, mock authentication users/settings, inspector history and traffic metrics are not imported. Configure access before use.','Outbound destinations and sequence progress are not imported.']};
    },{timeout:15000});
  }
  async openapi(input:unknown){
    const o=object(input),n=namespace(o),spec=object(limited(o['document']));
    if(typeof spec['openapi']!=='string'||!/^3\.[01]\.\d+$/.test(spec['openapi']))throw new BadRequestException('Only OpenAPI 3.0/3.1 JSON is supported');
    const paths=object(spec['paths'],'paths'),endpoints:JsonRecord[]=[],warnings:string[]=[];
    const warn=(label:string)=>{if(warnings.length<200)warnings.push(label.slice(0,300));};
    if(Object.keys(paths).length>200)throw new BadRequestException('At most 200 OpenAPI paths');
    for(const [path,value] of Object.entries(paths)){
      const item=object(value,'path item');
      for(const [method,operation] of Object.entries(item)){
        const upper=method.toUpperCase();
        if(!MOCK_METHODS.some(m=>m===upper)){if(['head','options','trace'].includes(method))warn(upper+' '+path+': unsupported method');continue;}
        if(path.includes('{')||path.includes('}')){warn(upper+' '+path+': templated path omitted');continue;}
        try{
          const op=object(operation),responses=object(op['responses']),codes=Object.keys(responses).filter(k=>/^2\d\d$/.test(k)).sort();
          const code=Number(codes[0]??200),raw=responses[String(code)];
          const response=raw===undefined?{}:object(raw);
          if(Object.hasOwn(op,'$ref')||Object.hasOwn(response,'$ref')){warn(upper+' '+path+': reference omitted');continue;}
          const content=response['content']===undefined?{}:object(response['content']);
          const json=content['application/json']===undefined?{}:object(content['application/json']);
          let example=json['example'];
          if(example===undefined&&json['examples']&&typeof json['examples']==='object'){const first=Object.values(object(json['examples']))[0];if(first&&typeof first==='object')example=object(first)['value'];}
          if(example===undefined&&json['schema']&&typeof json['schema']==='object')example=object(json['schema'])['example'];
          if(example===undefined&&!hasNoBody(code))warn(upper+' '+path+': no JSON example; null used');
          const def={name:(typeof op['summary']==='string'&&op['summary'].trim()?op['summary']:upper+' '+path).slice(0,100),method:upper,path,statusCode:code,response:hasNoBody(code)?null:example??null};
          endpoint(def);endpoints.push(def);
        }catch{warn(upper+' '+path+': unsupported operation omitted');}
      }
    }
    if(!endpoints.length||endpoints.length>200)throw new BadRequestException('OpenAPI must contain 1–200 supported operations');
    const result=await this.import({name:n.name,slug:n.slug,bundle:{format:'mockforge-project',version:1,project:{name:n.name,slug:n.slug,environments:[{name:'Development',slug:'dev',endpoints,collections:[]}]}}});
    return {...result,imported:endpoints.length,warnings:[...result.warnings,...warnings]};
  }
  async postman(input:unknown){
    const o=object(input),n=namespace(o),doc=object(limited(o['document'])),info=object(doc['info'],'Postman info');
    if(typeof info['schema']!=='string'||!/^https?:\/\/schema\.getpostman\.com\/json\/collection\/v2\.1\.0\/collection\.json$/.test(info['schema']))throw new BadRequestException('Only Postman collection v2.1 JSON is supported');
    const endpoints:JsonRecord[]=[],warnings:string[]=[],seen=new Set<string>();
    let count=0;
    const warn=(v:string)=>{if(warnings.length<200)warnings.push(v.slice(0,300));};
    function pathOf(value:unknown):string{
      if(value&&typeof value==='object'&&!Array.isArray(value)){
        const url=object(value);
        if(Array.isArray(url['path'])&&url['path'].every(p=>typeof p==='string'))return '/'+url['path'].join('/');
        value=url['raw'];
      }
      if(typeof value!=='string'||value.length>2048)throw new BadRequestException('Invalid Postman URL');
      const raw=value.split(/[?#]/)[0]!.replace(/^\{\{[^{}]+\}\}/,'');
      if(raw.startsWith('/'))return raw;
      // The origin is never used to make a network connection.
      const url=new URL(raw);if(!['http:','https:'].includes(url.protocol))throw new BadRequestException('Invalid Postman URL');return url.pathname;
    }
    function walk(items:unknown,depth:number){
      if(depth>12)throw new BadRequestException('Postman folder nesting exceeds 12 levels');
      for(const item of array(items,200,'Postman items')){
        if(++count>400)throw new BadRequestException('At most 400 Postman items and folders');
        const row=object(item),name=typeof row['name']==='string'&&row['name'].trim()?row['name'].slice(0,100):'Imported request';
        if(Array.isArray(row['item'])){walk(row['item'],depth+1);continue;}
        try{
          const r=object(row['request']),method=String(r['method']).toUpperCase(),path=pathOf(r['url']),shape=routeShape(path),key=method+' '+shape;
          if(!MOCK_METHODS.some(m=>m===method)||seen.has(key)){warn(name+': unsupported or duplicate operation');continue;}
          let statusCode=200,response:unknown=null,found=false;
          if(Array.isArray(row['response']))for(const example of row['response'].slice(0,20)){
            try{const r=object(example),code=r['code'];if(typeof code!=='number'||!Number.isInteger(code)||code<200||code>599)continue;
              const body=hasNoBody(code)?null:typeof r['body']==='string'&&r['body'].trim()?JSON.parse(r['body']):null;
              statusCode=code;response=body;found=true;break;
            }catch{ /* skip non-JSON example */ }
          }
          if(!found)warn(name+': no saved JSON response; null used');
          const definition={name,method,path,statusCode,response};
          endpoint(definition);endpoints.push(definition);seen.add(key);
        }catch{warn(name+': invalid or unsupported request omitted');}
      }
    }
    walk(doc['item'],0);
    if(!endpoints.length||endpoints.length>200)throw new BadRequestException('Postman must contain 1–200 supported operations');
    const result=await this.import({name:n.name,slug:n.slug,bundle:{format:'mockforge-project',version:1,project:{...n,environments:[{name:'Development',slug:'dev',endpoints,collections:[]}]}}});
    return {...result,imported:endpoints.length,warnings:[...result.warnings,...warnings]};
  }

}
@ApiTags('Project portability')
@Controller('api/project-tools')
export class PortabilityController {
  constructor(private readonly portability:PortabilityService){}
  @Get(':id/export') export(@Param('id') id:string,@Query('records') records?:string){return this.portability.export(id,records==='true');}
  @Post('import') import(@Body() input:unknown){return this.portability.import(input);}
  @Post('postman') postman(@Body() input:unknown){return this.portability.postman(input);}
  @Post('openapi') openapi(@Body() input:unknown){return this.portability.openapi(input);}
}
