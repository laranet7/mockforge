import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { fileURLToPath } from 'node:url';
const cmd=fileURLToPath(new URL('./mockforge.mjs',import.meta.url));
const run=promisify(execFile);
const call=(env,...args)=>run(process.execPath,[cmd,...args],{env:{...process.env,...env},timeout:5000});

test('refuses remote origins, namespace escape and unconfirmed reset',async()=>{
  await assert.rejects(call({MOCKFORGE_URL:'https://example.invalid'},'projects','list'),/loopback/);
  for(const path of ['/../api/projects','/%2e%2e/api','//elsewhere','/a%2fb','/a#fragment'])
    await assert.rejects(call({},'test','GET',path,'--project','demo','--environment','dev'),/mock path/);
  await assert.rejects(call({},'reset','demo','dev'),/--yes/);
});
test('does not follow redirects or send management credentials to runtime',async()=>{
  const seen=[];
  const server=createServer((req,res)=>{
    seen.push({url:req.url,headers:req.headers});
    if(req.url==='/mock/demo/dev/redirect'){res.writeHead(302,{location:'/api/auth/login'}).end();return;}
    res.writeHead(404,{'content-type':'application/json'}).end('{}');
  });
  await new Promise(r=>server.listen(0,'127.0.0.1',r));
  try{
    const env={MOCKFORGE_URL:'http://127.0.0.1:'+server.address().port,MOCKFORGE_ADMIN_PASSWORD:'not-for-runtime',MOCKFORGE_API_KEY:'synthetic-key',MOCKFORGE_BEARER_TOKEN:'synthetic-token'};
    const result=await call(env,'test','GET','/redirect','--project','demo','--environment','dev','--expect-status','302');
    assert.equal(JSON.parse(result.stdout).status,302);
    assert.equal(seen.length,1);
    assert.equal(seen[0].headers.cookie,undefined);
    assert.equal(seen[0].headers['x-mock-api-key'],'synthetic-key');
    assert.equal(seen[0].headers.authorization,'Bearer synthetic-token');
  }finally{server.closeAllConnections();await new Promise(r=>server.close(r));}
});
test('does not forward runtime secrets to admin or follow management redirects',async()=>{
  const seen=[];
  const server=createServer((req,res)=>{
    seen.push(req.headers);
    res.writeHead(302,{location:'/mock/demo/dev/redirect'}).end();
  });
  await new Promise(r=>server.listen(0,'127.0.0.1',r));
  try{
    await assert.rejects(call({MOCKFORGE_URL:'http://127.0.0.1:'+server.address().port,MOCKFORGE_API_KEY:'synthetic-key',MOCKFORGE_BEARER_TOKEN:'synthetic-token'},'projects','list'),/HTTP 302/);
    assert.equal(seen.length,1);
    assert.equal(seen[0]['x-mock-api-key'],undefined);
    assert.equal(seen[0].authorization,undefined);
  }finally{server.closeAllConnections();await new Promise(r=>server.close(r));}
});
