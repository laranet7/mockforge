import { BadRequestException, PayloadTooLargeException } from '@nestjs/common';
import type { Request } from 'express';
import { forbiddenField } from './dynamic-path';
const isObject=(v:unknown):v is Record<string,unknown>=>v!==null&&typeof v==='object'&&!Array.isArray(v);
const MAX=128*1024;
function selector(v:unknown):string[]{
  if(typeof v!=='string'||v.length>128)throw new BadRequestException('Invalid request selector');
  const parts=v.split('.');
  if(parts.length<2||parts.length>9||!['params','query','body'].includes(parts[0]!)||parts.slice(1).some(p=>!/^\w{1,64}$/.test(p)||forbiddenField.test(p)))throw new BadRequestException('Use safe params, query or body scalar selectors');
  if(parts[0]!=='body'&&parts.length!==2)throw new BadRequestException('Only top-level params and query selectors are supported');
  return parts;
}
export function validateTemplate(value:unknown){
  let references=0;
  function walk(v:unknown,depth:number):void{
    if(depth>32)throw new BadRequestException('Template nesting exceeds 32 levels');
    if(Array.isArray(v)){v.forEach(child=>walk(child,depth+1));return;}
    if(!isObject(v))return;
    if(Object.hasOwn(v,'$request')){
      if(Object.keys(v).length!==1||++references>100)throw new BadRequestException('Use at most 100 explicit request markers');
      selector(v['$request']);return;
    }
    Object.values(v).forEach(child=>walk(child,depth+1));
  }
  walk(value,0);
}
export function renderTemplate(value:unknown,req:Request,params:Record<string,string>):unknown{
  const sources:Record<string,unknown>={params,query:req.query,body:req.body};
  function resolve(v:unknown):unknown{
    if(Array.isArray(v))return v.map(resolve);
    if(!isObject(v))return v;
    if(Object.hasOwn(v,'$request')){
      const [source,...keys]=selector(v['$request']);
      let result:unknown=sources[source!];
      for(const key of keys) {result=isObject(result)&&Object.hasOwn(result,key)?result[key]:undefined;}
      if(typeof result==='string')return result.slice(0,1024);
      if(result===null||typeof result==='boolean'||typeof result==='number'&&Number.isFinite(result))return result;
      return null;
    }
    return Object.fromEntries(Object.entries(v).map(([key,child])=>[key,resolve(child)]));
  }
  const result=resolve(value);
  if(Buffer.byteLength(JSON.stringify(result))>MAX)throw new PayloadTooLargeException('Rendered mock response exceeds 128 KiB');
  return result;
}
