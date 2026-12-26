import test from 'node:test';
import assert from 'node:assert/strict';
import { scan,sample } from '../engine/scan.mjs';
import { readPublic } from '../engine/network.mjs';
import { guidance } from '../engine/guidance.mjs';
import { counts,keyOf } from '../src/lib/report.ts';

const site={targetUrl:'https://project.example.com',tosAccepted:true};
const read=async url=>({url,status:200,filtered:true,hops:0,headers:{'content-type':'text/html','x-content-type-options':'nosniff'},body:'<title>A</title><h1>Page</h1>'});
test('permission, HTTPS and domain validation before any request',async()=>{
 let called=0;
 for (const value of ['http://project.example.com','localhost','127.0.0.1','https://user@site.example.com','10.1.2.3','https://[::1]/','https://project.example.com/?token=abc','file:///local.html','https://0x7f000001','about:blank','project.example.com:444']) {
   await assert.rejects(scan({...site,targetUrl:value},{read:async()=>{called++}}));
 }
 await assert.rejects(scan({...site,tosAccepted:false},{read:async()=>{called++}}));
 assert.equal(called,0);
});
test('headers not exposed to browser count as unknown',async()=>{
 const g=(await scan(site,{read})).groups[0];
 const status=id=>g.checks.find(c=>c.id===id)?.status;
 assert.equal(status('types'),'passed');
 for(const id of ['referrer','csp','hsts']) assert.equal(status(id),'skipped');
 assert.ok(g.note);
});
test('single browser read omits credentials and stops on redirects',async t=>{
 const mock=t.mock.method(globalThis,'fetch',async ()=>new Response('<html></html>',{headers:{'content-type':'text/html'}}));
 const result=await scan(site);
 assert.equal(result.groups[0].checks.length,14);
 assert.equal(mock.mock.calls.length,1);
 const [,options]=mock.mock.calls[0].arguments;
 assert.equal(options.credentials,'omit');
 assert.equal(options.mode,'cors');
 assert.equal(options.redirect,'error');
 assert.equal(options.referrerPolicy,'no-referrer');
});
test('blocked requests never become passes',async t=>{
 t.mock.method(globalThis,'fetch',async()=>{throw Error('network')});
 const result=await scan(site);
 assert.match(result.groups[0].error,/CORS/);
 assert.equal(result.groups[0].checks.length,0);
});
test('files are read locally and cannot imply delivery or expose raw input',async()=>{
 let reads=0;
 const snapshot=new File(['<html lang="en"><title>Private</title><h1>Here</h1><img src="https://project.example.com/a.png"><script>fetch("secret")</script></html>'],'mine.html');
 const r=await scan({...site,snapshot},{read:async()=>{reads++}});
 assert.equal(reads,0);
 assert.equal(r.groups[0].checks.length,8);
 assert.equal(r.groups[0].snapshot,true);
 assert.doesNotMatch(JSON.stringify(r),/secret|Private|mine.html|a.png/);
 assert.notEqual(keyOf(r),keyOf(await scan(site,{read})));
});
test('reject empty, binary, too large and incorrectly named snapshots',async()=>{
 for(const file of [new File([''],'a.html'),new File(['text'],'a.html'),new File(['<html>'],'a.txt'),new File([new Uint8Array(786433)],'a.html')]){
   const r=await scan({...site,snapshot:file});
   assert.ok(r.groups[0].error);
   assert.equal(r.groups[0].checks.length,0);
 }
});
test('combined mode preserves GitHub results when website is unavailable',async()=>{
 const calls=[];
 const r=await scan({...site,repoUrl:'owner/app'},{read:async(url)=>{
   calls.push(url.hostname);
   if (url.hostname!=='api.github.com') throw Error('unavailable');
   return {status:200,body:JSON.stringify(url.pathname.includes('/git/trees/')?
     {tree:[{type:'blob',mode:'100644',path:'README.md',size:10}],sha:'a'.repeat(40),truncated:false}:
     {full_name:'owner/app',private:false,homepage:site.targetUrl,default_branch:'main'})};
 }});
 assert.equal(calls.length,3);
 assert.ok(r.groups[0].error);
 assert.equal(r.groups[1].checks.find(c=>c.id==='link').status,'passed');
});
test('GitHub API requests are limited to the API origin',async()=>{
 await assert.rejects(readPublic(new URL(site.targetUrl),undefined,true));
});
test('sample has guidance for each check',()=>{
 const r=sample();
 assert.deepEqual(counts(r),{review:4,passed:18,skipped:0});
 for(const c of r.groups.flatMap(g=>g.checks))assert.ok(guidance.get(c.id).verify);
});
