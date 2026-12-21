// Homepage regression: v27 replaces the v24/v26 native/online flow.
import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
for(const variant of ["native-present","native-absent","model-error","cancel","unsupported"])test("v27 local-only homepage: "+variant,async()=>{
 const html=await readFile(new URL("../index.html",import.meta.url),"utf8");
 const label={textContent:""};
 const make=()=>({value:"",disabled:false,hidden:false,textContent:"",handlers:{},addEventListener(k,fn){this.handlers[k]=fn;},focus(){},closest(){return label;}});
 const elements=new Map([...html.matchAll(/<[^>]+\bid="([^"]+)"[^>]*>/g)].map(m=>[m[1],make()]));
 const get=id=>elements.get(id)||null;
 get("source-language").value="ko";get("target-language").value="zh-Hans";
 const saved={document:Object.getOwnPropertyDescriptor(globalThis,"document"),window:Object.getOwnPropertyDescriptor(globalThis,"window"),location:Object.getOwnPropertyDescriptor(globalThis,"location"),Translator:Object.getOwnPropertyDescriptor(globalThis,"Translator"),Worker:Object.getOwnPropertyDescriptor(globalThis,"Worker"),fetch:Object.getOwnPropertyDescriptor(globalThis,"fetch")};
 let workers=0,terminations=0,translations=0;
 class MockWorker{
  constructor(){workers++;}
  postMessage(m){if(variant==="cancel")return;queueMicrotask(()=>{if(m.type==="load")this.onmessage?.({data:{type:variant==="model-error"?"error":"ready",id:m.id,message:"download failed"}});else{translations++;this.onmessage?.({data:{type:"translation-result",id:m.id,text:"你好。"}});}});}
  terminate(){terminations++;}
 }
 try{
  Object.defineProperties(globalThis,{
   document:{configurable:true,value:{getElementById:get,querySelector:()=>label}},
   window:{configurable:true,value:{addEventListener(){}}},
   location:{configurable:true,value:{search:""}},
   Translator:{configurable:true,value:variant==="native-present"?{create(){assert.fail("native called");}}:undefined},
   Worker:{configurable:true,value:variant==="unsupported"?undefined:MockWorker},
   fetch:{configurable:true,value:()=>assert.fail("external API called")}
  });
  await import("../js/pages/translator.js?v27test="+variant);
  assert.equal(get("translate-submit").disabled,true);
  get("source-text").value="안녕하세요.";get("source-text").handlers.input();
  if(variant==="unsupported"){assert.equal(get("translate-submit").disabled,true);assert.match(get("service-status").textContent,/WebAssembly/);return;}
  assert.equal(get("translate-submit").disabled,false);assert.match(get("service-status").textContent,/원문 외부 전송 없음/);assert.equal(workers,0);
  const work=get("translate-submit").handlers.click();assert.equal(workers,1);assert.equal(get("translate-submit").disabled,true);
  if(variant==="cancel"){get("fallback-cancel").handlers.click();await work;assert.equal(terminations,1);assert.equal(get("translate-submit").disabled,false);return;}
  await work;
  if(variant==="model-error"){assert.match(get("service-status").textContent,/자체 번역 실패/);assert.equal(translations,0);}
  else{assert.equal(get("translation-result").textContent,"你好。");assert.equal(translations,1);assert.match(get("service-status").textContent,/자체 번역 완료/);}
  get("source-text").value="가".repeat(201);get("source-text").handlers.input();assert.equal(get("translate-submit").disabled,true);
 }finally{for(const [name,descriptor] of Object.entries(saved)){if(descriptor)Object.defineProperty(globalThis,name,descriptor);else delete globalThis[name];}}
});
