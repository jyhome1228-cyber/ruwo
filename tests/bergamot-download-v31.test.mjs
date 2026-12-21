import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {runInThisContext} from "node:vm";
import {createHash} from "node:crypto";
const make=runInThisContext(readFileSync(new URL("../js/engine/bergamot/asset-loader.js",import.meta.url),"utf8")+"\ncreateAssetLoader");
const bytes=new Uint8Array([11,22,33,44]),entry={size:bytes.length,filename:"weights.bin",location:"weights-original.bin",hash:createHash("sha256").update(bytes).digest("hex")};
const base="https://origin.test/",mirror="https://mirror.test/";
const options={base,mirror,cacheName:"test",cacheStorage:null,idleMs:25,cacheMs:25};
test("body stall after partial download retries alternate origin, reports actual progress, verifies content",async()=>{
 const urls=[],events=[];let signal;
 const loader=make({...options,fetcher:async(url,opts)=>{
  urls.push(url);
  if(url.startsWith(mirror)){signal=opts.signal;return new Response(new ReadableStream({start(c){c.enqueue(bytes.slice(0,2));}}));}
  return new Response(new ReadableStream({start(c){c.enqueue(bytes.slice(0,2));c.enqueue(bytes.slice(2));c.close();}}));
 }});
 assert.deepEqual(new Uint8Array(await loader(entry,(n,s)=>events.push([n,s]))),bytes);
 assert.deepEqual(urls,[mirror+entry.filename,base+entry.location]);assert.equal(signal.aborted,true);
 assert.deepEqual(events,[[2,"download"],[0,"retry"],[2,"download"],[4,"download"]]);
});
test("corrupt cached asset and bad mirror body recover from verified alternate host",async()=>{
 let deleted=0,writes=0,urls=[];
 const loader=make({...options,cacheStorage:{open:async()=>({match:async()=>new Response(new Uint8Array([0,0,0,0])),delete:async()=>{deleted++;},put:async()=>{writes++;}})},fetcher:async url=>{urls.push(url);return new Response(url.startsWith(mirror)?new Uint8Array([1,2]):bytes);}});
 assert.deepEqual(new Uint8Array(await loader(entry)),bytes);
 assert.equal(deleted,1);assert.equal(writes,1);assert.equal(urls.length,2);
});
test("hanging headers use fallback, cache write timeout does not block translation",async()=>{
 const loader=make({...options,cacheStorage:{open:async()=>({match:async()=>null,put:()=>new Promise(()=>{})})},fetcher:async url=>url.startsWith(mirror)?new Promise(()=>{}):new Response(bytes)});
 assert.deepEqual(new Uint8Array(await loader(entry)),bytes);
});
test("both bad hosts fail explicitly rather than returning invalid model data",async()=>{
 const loader=make({...options,fetcher:async()=>new Response(new Uint8Array([1,2,3,4]))});
 await assert.rejects(loader(entry),/무결성/);
});
test("warm verified cache bypasses network and reports progress",async()=>{
 const events=[];
 const loader=make({...options,cacheStorage:{open:async()=>({match:async()=>new Response(bytes)})},fetcher:()=>{throw Error("network must not be requested");}});
 assert.deepEqual(new Uint8Array(await loader(entry,(n,s)=>events.push([n,s]))),bytes);
 assert.deepEqual(events,[[4,"cache"]]);
});
test("secondary local database fallback reuses verified data when CacheStorage unavailable",async()=>{
 const db=new Map();let requests=0;
 const secondaryStorage={match:async k=>db.has(k)?new Response(db.get(k)):null,put:async(k,v)=>db.set(k,v),delete:async k=>db.delete(k)};
 const opts={...options,secondaryStorage,fetcher:async()=>{requests++;return new Response(bytes);}};
 await make(opts)(entry);
 assert.deepEqual(new Uint8Array(await make(opts)(entry)),bytes);
 assert.equal(requests,1);
});
