import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { main } from '../../skills/line-richmenu/scripts/validate.mjs';
import { allowedBase, validateObject } from '../../shared/line-api.mjs';
const TOKEN='test-secret-richmenu';
const script=new URL('../../skills/line-richmenu/scripts/validate.mjs',import.meta.url).pathname;
const menu={size:{width:1200,height:400},name:'test',chatBarText:'選單',selected:false,areas:[]};
const fake=(status,body)=>async()=>new Response(body,{status});
test('allowlist rejects credential/redirect/hostname/port tricks before requesting',async()=>{
  for(const base of ['http://api.line.me','https://api.line.me/','https://api.line.me.evil','https://api.line.me@evil','http://localhost:123','http://127.0.0.1:0','http://127.0.0.1:65536','http://127.0.0.1:12/x']){
    assert.equal(allowedBase(base),false);
    assert.equal((await validateObject(menu,TOKEN,{base,fetcher:()=>assert.fail('must not fetch')})).valid,'error');
  }
});
test('in-process fake transport verifies POST path, payload, Authorization, redirect and timeout',async()=>{
  const r=await validateObject(menu,TOKEN,{base:'http://127.0.0.1:1234',fetcher:async(url,opts)=>{
    assert.equal(url,'http://127.0.0.1:1234/v2/bot/richmenu/validate');assert.equal(opts.method,'POST');
    assert.equal(opts.headers.Authorization,`Bearer ${TOKEN}`);assert.equal(opts.redirect,'error');assert.ok(opts.signal);
    assert.deepEqual(JSON.parse(opts.body),menu);return new Response('{}',{status:200});
  }});assert.deepEqual(r,{valid:'yes'});
});
test('official yes/no versus malformed/auth/server/transport error and skipped',async()=>{
  for(const [status,body,valid] of [[200,'{}','yes'],[200,'[]','error'],[200,'{} {}','error'],[200,'null','error'],[400,'{"message":"bad","details":[{"property":"name","message":"required"}]}','no'],[400,'{}','error'],[400,'<html>','error'],[401,'{"message":"bad token"}','error'],[413,'{}','error'],[500,'{}','error']]) {
    assert.equal((await validateObject(menu,TOKEN,{fetcher:fake(status,body)})).valid,valid);
  }
  assert.equal((await validateObject(menu,'',{fetcher:()=>assert.fail('must not fetch')})).valid,'skipped');
  const r=await validateObject(menu,TOKEN,{fetcher:()=>{throw new Error(TOKEN);}});assert.equal(r.valid,'error');assert.ok(!JSON.stringify(r).includes(TOKEN));
});
test('token never appears even if remote error echoes it or contains terminal escapes',async()=>{
  const body=JSON.stringify({message:TOKEN+'\n',details:[null,{message:TOKEN,property:TOKEN}]});
  const r=await validateObject(menu,TOKEN,{fetcher:fake(400,body)}); assert.equal(r.valid,'no');
  assert.ok(!JSON.stringify(r).includes(TOKEN));assert.match(r.message,/REDACTED/);assert.ok(!r.message.includes('\n'));
});
test('CLI skipped, required, invalid base and parse error have honest exit codes, no token leak',async()=>{
  const env={PATH:process.env.PATH,LINE_VALIDATE_NO_STORE:'1'};
  for(const [patch,code,verdict] of [[{},0,'skipped'],[{LINE_VALIDATE_REQUIRED:'1'},2,'error'],[{LINE_VALIDATE_BASE:'https://evil',LINE_VALIDATE_TOKEN:TOKEN},2,'error'],[{LINE_VALIDATE_TOKEN:TOKEN},2,'error']]){
    let output=''; const original=console.log; console.log=s=>{output+=s;};
    try {assert.equal(await main(['/missing/input.json'],{...env,...patch}),code);} finally {console.log=original;}
    assert.match(output,new RegExp(`valid=${verdict}`));assert.ok(!output.includes(TOKEN));
  }
});
test('loopback fake LINE server integration', {skip:process.env.LINE_TEST_NO_LISTEN==='1'?'not run in sandbox':false},async()=>{
  let answer={status:200,body:'{}'};const seen=[];
  const server=createServer(async(req,res)=>{let body='';for await(const c of req)body+=c;seen.push({url:req.url,headers:req.headers,body:JSON.parse(body)});res.writeHead(answer.status,{'content-type':'application/json'}).end(answer.body);});
  await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',resolve);});
  try {
    const base=`http://127.0.0.1:${server.address().port}`;
    for(const [status,body,valid] of [[200,'{}','yes'],[400,'{"message":"invalid","details":[]}','no'],[401,'{}','error'],[200,'broken','error']]){
      answer={status,body};const result=await validateObject(menu,TOKEN,{base});assert.equal(result.valid,valid);assert.ok(!JSON.stringify(result).includes(TOKEN));
    }
    assert.equal((await validateObject(menu,'',{base})).valid,'skipped');assert.equal(seen.length,4);
    assert.equal(seen[0].url,'/v2/bot/richmenu/validate');assert.equal(seen[0].headers.authorization,`Bearer ${TOKEN}`);assert.deepEqual(seen[0].body,menu);
  } finally {server.closeAllConnections();await new Promise(r=>server.close(r));}
});
