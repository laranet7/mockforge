#!/usr/bin/env node
import { open, writeFile } from 'node:fs/promises';
import { parseArgs } from 'node:util';

const HELP = `MockForge CLI (local, synthetic data only)
  mockforge projects list
  mockforge environments list <project>
  mockforge import <file.json> --slug <new-slug> [--name <name>] [--format native|postman|openapi]
  mockforge export <project> [--output <file.json>] [--records]
  mockforge test <METHOD> </path> --project <slug> --environment <slug> [--body <file.json>] [--expect-status <code>] [--status-only]
  mockforge reset <project> <environment> --yes
  mockforge metrics <project> <environment> [--range 1h|6h|24h]
Run with pnpm mockforge or node scripts/mockforge.mjs.
Environment: MOCKFORGE_URL (default http://127.0.0.1:3000),
MOCKFORGE_ADMIN_USERNAME, MOCKFORGE_ADMIN_PASSWORD (management only),
MOCKFORGE_API_KEY, MOCKFORGE_BEARER_TOKEN (runtime only),
MOCKFORGE_PROJECT, MOCKFORGE_ENVIRONMENT (test defaults).
JSON goes to stdout; diagnostics and nonzero exits indicate failures.
`;
const MAX_INPUT = 240 * 1024;
const MAX_OUTPUT = 1024 * 1024;
const string = {type:'string'}, boolean = {type:'boolean'};
const slug = value => {
  if (typeof value !== 'string' || value.length > 64 || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value)) throw new Error('A valid namespace slug is required');
  return value;
};
const segment = value => encodeURIComponent(value);
const output = value => process.stdout.write(JSON.stringify(value,null,2)+'\n');
function args(input, options, count) {
  const parsed = parseArgs({args:input,options,allowPositionals:true,strict:true});
  if(parsed.positionals.length!==count) throw new Error('Invalid command arguments; use --help');
  return parsed;
}
function baseUrl() {
  let url;
  try { url = new URL(process.env.MOCKFORGE_URL || 'http://127.0.0.1:3000'); } catch { throw new Error('Invalid MOCKFORGE_URL'); }
  if(!['http:','https:'].includes(url.protocol)||!['127.0.0.1','localhost'].includes(url.hostname)||url.username||url.password||url.pathname!=='/'||url.search||url.hash) {
    throw new Error('MOCKFORGE_URL must be a loopback HTTP(S) origin without credentials or path');
  }
  return url.origin;
}
async function jsonFile(file) {
  const handle=await open(file,'r');
  try {
    const info=await handle.stat();
    if(!info.isFile()||info.size>MAX_INPUT) throw new Error('Input must be a regular JSON file of at most 240 KiB');
    const buffer=Buffer.alloc(MAX_INPUT+1);
    let length=0;
    while(length<buffer.length) {const {bytesRead}=await handle.read(buffer,length,buffer.length-length,length); if(!bytesRead)break; length+=bytesRead;}
    if(length>MAX_INPUT) throw new Error('Input exceeds 240 KiB');
    try {return JSON.parse(buffer.subarray(0,length).toString('utf8'));} catch {throw new Error('Input is not valid JSON');}
  } finally { await handle.close(); }
}
async function readResponse(response) {
  if(!response.body) return null;
  let size=0; const chunks=[];
  for await(const chunk of response.body) {
    size+=chunk.byteLength;
    if(size>MAX_OUTPUT) throw new Error('Response exceeds 1 MiB');
    chunks.push(chunk);
  }
  const text=Buffer.concat(chunks).toString('utf8');
  if(!text) return null;
  try {return JSON.parse(text);} catch {return text;}
}
function runtimePath(path) {
  if(typeof path!=='string'||path.length>2048||!path.startsWith('/')||path.startsWith('//')||/[#\\\x00-\x20\x7f]/.test(path)) throw new Error('Expected a relative mock path starting with /');
  const pathname=path.split('?')[0];
  for(const part of pathname.split('/').slice(1)) {
    let decoded;
    try {decoded=decodeURIComponent(part);} catch {throw new Error('Invalid encoded mock path');}
    if(!part||decoded==='.'||decoded==='..'||/[\/\\\x00-\x20\x7f]/.test(decoded)) throw new Error('Invalid mock path segment');
  }
  return path;
}
class Client {
  constructor(){this.origin=baseUrl();this.cookie='';}
  async request(path,{method='GET',body,management=false,authenticate=true}={}) {
    const headers={accept:'application/json'};
    if(body!==undefined)headers['content-type']='application/json';
    if(management&&authenticate&&this.cookie)headers.cookie=this.cookie;
    if(!management){
      if(process.env.MOCKFORGE_API_KEY)headers['x-mock-api-key']=process.env.MOCKFORGE_API_KEY;
      if(process.env.MOCKFORGE_BEARER_TOKEN)headers.authorization='Bearer '+process.env.MOCKFORGE_BEARER_TOKEN;
    }
    const started=performance.now();
    let response;
    try {response=await fetch(this.origin+path,{method,headers,body:body===undefined?undefined:JSON.stringify(body),redirect:'manual',signal:AbortSignal.timeout(30000)});}
    catch {throw new Error('Could not reach MockForge (connection, TLS or timeout)');}
    if(management&&!response.ok){await response.body?.cancel();throw new Error('Management request failed: HTTP '+response.status);}
    const data=await readResponse(response);
    return {status:response.status,data,durationMs:Math.round(performance.now()-started),cookies:management?response.headers.getSetCookie():[]};
  }
  async login() {
    const {data}=await this.request('/api/auth/status',{management:true,authenticate:false});
    if(!data||typeof data.enabled!=='boolean')throw new Error('Invalid MockForge authentication response');
    if(!data.enabled)return;
    const password=process.env.MOCKFORGE_ADMIN_PASSWORD;
    if(!password)throw new Error('Set MOCKFORGE_ADMIN_PASSWORD in your environment');
    const {cookies}=await this.request('/api/auth/login',{method:'POST',body:{username:process.env.MOCKFORGE_ADMIN_USERNAME||'admin',password},management:true,authenticate:false});
    const cookie=cookies.map(x=>x.split(';')[0]).find(x=>/^mockforge_admin=[a-f0-9]{64}$/.test(x));
    if(!cookie)throw new Error('Administrator session was not obtained');
    this.cookie=cookie;
  }
  async logout(){if(this.cookie){try{await this.request('/api/auth/logout',{method:'POST',body:{},management:true});}catch{/* Session expires server-side. */}finally{this.cookie='';}}}
  async admin(path,method='GET',body){return (await this.request(path,{method,body,management:true})).data;}
  async project(name){const project=(await this.admin('/api/projects')).find(p=>p.slug===slug(name));if(!project)throw new Error('Project not found');return project;}
  async environment(project,name){const env=(await this.admin('/api/projects/'+segment(project.id)+'/environments')).find(e=>e.slug===slug(name));if(!env)throw new Error('Environment not found');return env;}
  async scope(projectName,environmentName){const p=await this.project(projectName),e=await this.environment(p,environmentName);return '/api/projects/'+segment(p.id)+'/environments/'+segment(e.id);}
}
async function run(argv) {
  if(!argv.length||argv[0]==='--help'||argv[0]==='-h'){process.stdout.write(HELP);return;}
  const [command,...rest]=argv;
  const client=new Client();
  // Runtime tests never obtain an administrative session.
  if(command==='test'){
    const {positionals:[method,path],values}=args(rest,{project:string,environment:string,body:string,'expect-status':string,'status-only':boolean},2);
    if(!['GET','POST','PUT','PATCH','DELETE','HEAD','OPTIONS'].includes(method))throw new Error('Unsupported HTTP method');
    const p=slug(values.project??process.env.MOCKFORGE_PROJECT),e=slug(values.environment??process.env.MOCKFORGE_ENVIRONMENT);
    const target='/mock/'+p+'/'+e+runtimePath(path);
    const expected=values['expect-status'];
    if(expected!==undefined&&!/^[2-5]\d{2}$/.test(expected))throw new Error('Expected status must be 200–599');
    if(values.body&&['GET','HEAD'].includes(method))throw new Error('GET and HEAD cannot send a JSON body');
    const result=await client.request(target,{method,body:values.body?await jsonFile(values.body):undefined});
    output({status:result.status,durationMs:result.durationMs,...(values['status-only']?{}:{body:result.data})});
    if(expected!==undefined?result.status!==Number(expected):result.status<200||result.status>=300)throw new Error('Unexpected HTTP status: '+result.status);
    return;
  }
  // Parse and validate destructive confirmation before performing any HTTP request.
  let action;
  if(command==='projects'&&rest[0]==='list'){
    args(rest.slice(1),{},0);action=async()=>output(await client.admin('/api/projects'));
  }else if(command==='environments'&&rest[0]==='list'){
    const {positionals:[name]}=args(rest.slice(1),{},1);slug(name);
    action=async()=>{const p=await client.project(name);output(await client.admin('/api/projects/'+segment(p.id)+'/environments'));};
  }else if(command==='export'){
    const {positionals:[name],values}=args(rest,{output:string,records:boolean},1);slug(name);
    action=async()=>{const p=await client.project(name),data=await client.admin('/api/project-tools/'+segment(p.id)+'/export?records='+Boolean(values.records));if(values.output){await writeFile(values.output,JSON.stringify(data)+'\n',{flag:'wx',mode:0o600});output({exported:true});}else output(data);};
  }else if(command==='import'){
    const {positionals:[file],values}=args(rest,{slug:string,name:string,format:string},1);
    const newSlug=slug(values.slug),format=values.format??'native';
    if(!['native','postman','openapi'].includes(format))throw new Error('Unsupported import format');
    const data=await jsonFile(file),name=values.name??(format==='native'?data?.project?.name:newSlug);
    if(typeof name!=='string'||!name.trim()||name.length>100)throw new Error('A valid project name is required');
    action=async()=>output(await client.admin('/api/project-tools/'+(format==='native'?'import':format),'POST',{name,slug:newSlug,[format==='native'?'bundle':'document']:data}));
  }else if(command==='reset'){
    const {positionals:[p,e],values}=args(rest,{yes:boolean},2);slug(p);slug(e);
    if(!values.yes)throw new Error('Reset restores all initial records and sequence cursors. Re-run with --yes to confirm.');
    action=async()=>output(await client.admin(await client.scope(p,e)+'/reset','POST',{confirm:true}));
  }else if(command==='metrics'){
    const {positionals:[p,e],values}=args(rest,{range:string},2);slug(p);slug(e);
    const range=values.range??'1h';if(!['1h','6h','24h'].includes(range))throw new Error('Invalid metrics range');
    action=async()=>output(await client.admin(await client.scope(p,e)+'/metrics?range='+range));
  }else throw new Error('Unknown command; use --help');
  try {await client.login();await action();} finally {await client.logout();}
}
run(process.argv.slice(2)).catch(error=>{
  // Native parse/file errors may contain user-supplied values. Report only stable diagnostics.
  const message=error?.code==='EEXIST'?'Output file already exists (not overwritten)':error?.code==='ENOENT'?'Input file or directory not found':error?.code?'Invalid arguments or file operation failed':error?.message||'Command failed';
  process.stderr.write('mockforge: '+message+'\n');process.exitCode=1;
});
