import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";

for(const variant of ["fresh","legacy","unsupported","download-failure","pair-unsupported","forced-local"])test("homepage one-click translation: "+variant,async()=>{
 const html=await readFile(new URL("../index.html",import.meta.url),"utf8");
 const label={textContent:""};
 const make=()=>({value:"",disabled:false,hidden:false,textContent:"",handlers:{},addEventListener(k,fn){this.handlers[k]=fn;},focus(){},closest(){return label;}});
 const elements=new Map([...html.matchAll(/<[^>]+\bid="([^"]+)"[^>]*>/g)].map(m=>[m[1],make()]));
 if(variant==="legacy")elements.set("native-consent",make());
 const get=id=>elements.get(id)||null;
 get("source-language").value="ko";get("target-language").value="zh-Hans";
 const saved={document:Object.getOwnPropertyDescriptor(globalThis,"document"),window:Object.getOwnPropertyDescriptor(globalThis,"window"),location:Object.getOwnPropertyDescriptor(globalThis,"location"),Translator:Object.getOwnPropertyDescriptor(globalThis,"Translator"),Worker:Object.getOwnPropertyDescriptor(globalThis,"Worker"),fetch:Object.getOwnPropertyDescriptor(globalThis,"fetch")};
 let creates=0,translations=0,workers=0,requests=0;
 class MockWorker{
  constructor(){workers++;}
  postMessage(m){queueMicrotask(()=>{if(m.type==="load")this.onmessage?.({data:{type:"ready"}});else if(m.type==="translate")this.onmessage?.({data:{type:"translation-result",id:m.id,text:"你好。"}});});}
  terminate(){}
 }
 const api=variant==="unsupported"?undefined:{create(){
  creates++;
  if(variant==="download-failure")return Promise.reject(new DOMException("failed","NetworkError"));
  if(variant==="pair-unsupported")return Promise.reject(new DOMException("failed","NotSupportedError"));
  return Promise.resolve({translate:async()=>{translations++;return "你好。";},destroy(){}});
 }};
 try{
  Object.defineProperty(globalThis,"document",{configurable:true,value:{getElementById:get,querySelector:()=>label}});
  Object.defineProperty(globalThis,"window",{configurable:true,value:{addEventListener(){}}});
  Object.defineProperty(globalThis,"location",{configurable:true,value:{search:variant==="forced-local"?"?engine=local":""}});
  Object.defineProperty(globalThis,"Translator",{configurable:true,value:api});
  Object.defineProperty(globalThis,"Worker",{configurable:true,value:MockWorker});
  Object.defineProperty(globalThis,"fetch",{configurable:true,value:async url=>{requests++;assert.equal(url.hostname,"api.mymemory.translated.net");return {ok:true,status:200,json:async()=>({responseStatus:200,responseData:{translatedText:"你好。"}})};}});
  await import("../js/pages/translator.js?v26test="+variant);
  assert.equal(get("translate-submit").disabled,true);
  get("source-text").value="안녕하세요.";get("source-text").handlers.input();
  if(variant==="unsupported"||variant==="forced-local"){
   assert.equal(get("translate-submit").disabled,false);assert.match(get("service-status").textContent,variant==="forced-local"?/764MB/:/외부 서비스로 전송/);
   assert.equal(workers,0);assert.equal(requests,0);await get("translate-submit").handlers.click();
   assert.equal(workers,variant==="forced-local"?1:0);assert.equal(requests,variant==="forced-local"?0:1);assert.equal(creates,0);assert.equal(get("translation-result").textContent,"你好。");return;
  }
  assert.equal(get("translate-submit").disabled,false);
  if(variant==="legacy")assert.equal(label.hidden,true);
  assert.match(get("service-status").textContent,/번역하기를 누르면/);
  assert.equal(creates,0);
  const work=get("translate-submit").handlers.click();
  assert.equal(creates,1,"model create must start inside direct click");
  assert.equal(get("translate-submit").disabled,true);
  await work;
  assert.equal(get("translate-submit").disabled,false);
  if(variant==="download-failure"||variant==="pair-unsupported"){
   assert.match(get("service-status").textContent,/외부 서비스로 전송/);
   assert.equal(workers,0);assert.equal(requests,0,"no remote request without a second click");
   assert.equal(translations,0);
   await get("translate-submit").handlers.click();
   assert.equal(requests,1);assert.equal(workers,0);assert.equal(get("translation-result").textContent,"你好。");assert.match(get("service-status").textContent,/온라인 번역 완료/);
  }else{
   assert.equal(get("translation-result").textContent,"你好。");
   assert.equal(translations,1);
  }
  get("source-text").value="가".repeat(201);get("source-text").handlers.input();
  assert.equal(get("translate-submit").disabled,true);
  assert.match(get("service-status").textContent,/200자 이내/);
 }finally{
  for(const [name,descriptor] of Object.entries(saved)){if(descriptor)Object.defineProperty(globalThis,name,descriptor);else delete globalThis[name];}
 }
});
