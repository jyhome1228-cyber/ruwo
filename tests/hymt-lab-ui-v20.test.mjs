import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
for(const legacy of [false,true])test("lab initializes without WebGPU and allows Chrome-only single comparison"+(legacy?" with older HTML":""),async()=>{
 const html=await readFile(new URL("../lab/hymt/index.html",import.meta.url),"utf8");
 const elements=new Map([...html.matchAll(/<[^>]+\bid="([^"]+)"[^>]*>/g)].map(m=>[m[1],{value:"",checked:/\bchecked\b/.test(m[0]),disabled:false,textContent:"",handlers:{},addEventListener(k,fn){this.handlers[k]=fn;}}]));
 if(legacy)for(const id of ["mode-v20","v20-output","lab-version","advice"])elements.delete(id);
 const get=id=>elements.get(id)||null;
 get("direction").value="ko";
 const saved={document:Object.getOwnPropertyDescriptor(globalThis,"document"),window:Object.getOwnPropertyDescriptor(globalThis,"window"),navigator:Object.getOwnPropertyDescriptor(globalThis,"navigator"),Translator:Object.getOwnPropertyDescriptor(globalThis,"Translator")};
 try{
  Object.defineProperty(globalThis,"document",{configurable:true,value:{getElementById:get}});
  Object.defineProperty(globalThis,"window",{configurable:true,value:{addEventListener(){}}});
  Object.defineProperty(globalThis,"navigator",{configurable:true,value:{}});
  Object.defineProperty(globalThis,"Translator",{configurable:true,value:{create:async()=>({translate:async()=>"您好。",destroy(){}})}});
  await import("../js/pages/hymt-lab.js?legacy="+legacy);
  await new Promise(resolve=>setImmediate(resolve));
  assert.match(get("gpu-status").textContent,/사용할 수 없습니다/);
  for(const id of ["mode-hy","mode-glossary","mode-v19","mode-v20"]){if(get(id)){assert.equal(get(id).checked,false);assert.equal(get(id).disabled,true);}}
  get("native-consent").checked=true;get("native-consent").handlers.change();
  await get("prepare-ko").handlers.click();
  get("text").value="안녕하세요.";get("text").handlers.input();
  assert.equal(get("single").disabled,false);
  await get("single").handlers.click();
  assert.match(get("native-output").textContent,/您好/);
  if(!legacy){assert.equal(get("v20-output").textContent,"선택 안 함");assert.match(get("lab-version").textContent,/초기화 완료/);}
 }finally{
  for(const [name,descriptor] of Object.entries(saved)){if(descriptor)Object.defineProperty(globalThis,name,descriptor);else delete globalThis[name];}
 }
});
