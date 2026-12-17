import { BadRequestException } from '@nestjs/common';

const SEGMENT=/^[A-Za-z0-9_~.-]+$/;
const PARAM=/^:[A-Za-z_][A-Za-z0-9_]{0,31}$/;
export const forbiddenField = /^(?:__proto__|prototype|constructor)$|password|passwd|credential|secret|token|authorization|cookie|api.?key|session|private.?key|otp|signature/i;
export function literalPath(path:unknown): path is string {
  return typeof path==='string' && path.length>=2 && path.length<=256 && path.startsWith('/') && path.slice(1).split('/').every(segment=>SEGMENT.test(segment)&&segment!=='.'&&segment!=='..');
}
export function routeShape(path:string):string{
  if(typeof path!=='string'||path.length<2||path.length>256||!path.startsWith('/'))throw new BadRequestException('Invalid route path');
  const names=new Set<string>();
  return '/'+path.slice(1).split('/').map(segment=>{
    if(PARAM.test(segment)){
      const name=segment.slice(1);
      if(names.has(name)||forbiddenField.test(name)||names.size>=10)throw new BadRequestException('Invalid or duplicate route parameter');
      names.add(name);return ':';
    }
    if(!SEGMENT.test(segment)||segment==='.'||segment==='..')throw new BadRequestException('Invalid route path');
    return segment;
  }).join('/');
}
export function matchPath(pattern:string,path:string):Record<string,string>|null {
  if(!literalPath(path))return null;
  const source=pattern.slice(1).split('/'),actual=path.slice(1).split('/');
  if(source.length!==actual.length)return null;
  const params:Record<string,string>=Object.create(null);
  for(let i=0;i<source.length;i++){
    if(source[i]!.startsWith(':'))params[source[i]!.slice(1)]=actual[i]!;
    else if(source[i]!==actual[i])return null;
  }
  return params;
}
export function comparePaths(a:string,b:string):number{
  const left=a.split('/').slice(1),right=b.split('/').slice(1);
  const score=(segments:string[])=>segments.filter(s=>!s.startsWith(':')).length;
  const diff=score(right)-score(left);if(diff)return diff;
  for(let i=0;i<Math.min(left.length,right.length);i++) {
    const order=Number(left[i]!.startsWith(':'))-Number(right[i]!.startsWith(':'));if(order)return order;
  }
  return a<b?-1:a>b?1:0;
}
