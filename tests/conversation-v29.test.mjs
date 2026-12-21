import test from "node:test";
import assert from "node:assert/strict";
import {lookupPhrase,phraseCounts} from "../js/engine/conversation-phrases.mjs";
import {createTranslationCache} from "../js/engine/translation-cache.mjs";
const ko=text=>lookupPhrase({source:"ko",text}),zh=text=>lookupPhrase({source:"zh-Hans",text});
test("exact reviewed phrases, punctuation and tone",()=>{
 assert.equal(ko("밥 먹었어?").text,"你吃饭了吗？");
 assert.equal(ko("다같이 망하자").text,"大家一起完蛋吧。");
 assert.equal(zh("吃饭了吗?").text,"밥 먹었어?");
 assert.equal(ko("오늘 뭐 해?").alternatives[1].text,"请问您今天有什么安排？");
 assert.ok(phraseCounts.ko+phraseCounts["zh-Hans"]>=65);
});
test("do not match fragments, quotes, questions without markers, extra context, or line breaks",()=>{
 for(const text of ["밥 먹었어? 근데 졸려","밥 먹었어","\"밥 먹었어?\"","밥\n먹었어?","밥 먹었어!","밥 먹었어? 123"])assert.equal(ko(text),null,text);
 assert.equal(zh("请发一下报价单，明天之前"),null);
});
test("cache exact direction and original, bounded LRU",()=>{
 const c=createTranslationCache(2),a={source:"ko",target:"zh-Hans",text:"하나"},b={...a,text:"둘"},d={...a,text:"셋"};
 c.set(a,{text:"一"});c.set(b,{text:"二"});assert.equal(c.get(a).text,"一");
 c.set(d,{text:"三"});assert.equal(c.get(b),undefined);assert.equal(c.get({...a,source:"zh-Hans",target:"ko"}),undefined);
 c.clear();assert.equal(c.size,0);
});
