import test from "node:test";
import assert from "node:assert/strict";
import {createOnlineTranslator} from "../js/engine/online-translator.mjs";
test("online adapter explicitly requests documented endpoint, no credentials",async()=>{
 const engine=createOnlineTranslator({fetcher:async (u,o)=>{assert.equal(u.origin,"https://api.mymemory.translated.net");assert.equal(u.pathname,"/get");assert.equal(u.searchParams.get("langpair"),"ko|zh-CN");assert.equal(u.searchParams.get("q"),"안녕하세요");assert.equal(o.credentials,"omit");return {ok:true,status:200,json:async()=>({responseStatus:200,responseData:{translatedText:"你好"}})};}});
 assert.equal(await engine.translate({text:"안녕하세요",source:"ko",target:"zh-Hans"}),"你好");
});
test("online byte limit rejects before transmission",async()=>{
 const engine=createOnlineTranslator({fetcher:async()=>{assert.fail("sent");}});
 await assert.rejects(engine.translate({text:"가".repeat(168),source:"ko",target:"zh-Hans"}),/500바이트/);
});
test("quota and provider warnings never become translated results",async()=>{
 for(const data of [{responseStatus:429},{responseStatus:200,responseData:{translatedText:"MYMEMORY WARNING"}},{responseStatus:200,quotaFinished:true}]){
  const e=createOnlineTranslator({fetcher:async()=>({ok:true,status:200,json:async()=>data})});await assert.rejects(e.translate({text:"你好",source:"zh-Hans",target:"ko"}));
 }
});
