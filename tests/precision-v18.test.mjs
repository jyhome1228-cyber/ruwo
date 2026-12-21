import test from "node:test";import assert from "node:assert/strict";
import {precisionWarnings,correctProductSubset} from "../js/engine/precision-v18.mjs";
import {glossaryHints,GLOSSARY_V18} from "../data/ruwo-glossary-v18.mjs";
import {hymtMessages} from "../js/engine/hymt-config.mjs";
import {translateWithQuality} from "../js/engine/translation-pipeline.mjs";
const warn=(text,output,source="ko")=>precisionWarnings({text,source,output});
test("v18 glossary ids unique and hints source-grounded",()=>{
 assert.equal(new Set(GLOSSARY_V18.map(x=>x.id)).size,GLOSSARY_V18.length);
 const text="부장님이 외근 중이라 결재 요청을 미뤘습니다.";
 const h=glossaryHints({text,source:"ko"});assert.ok(h.length>=2);assert.ok(h.every(x=>text.includes(x.from)));
 assert.equal(glossaryHints({text:'“외근”이 무슨 뜻인가요?',source:"ko"}).length,0);
 assert.equal(glossaryHints({text:"버스 운임은 7위안입니다.",source:"ko"}).length,0);
 assert.equal(glossaryHints({text:"결제 요청을 했습니다.",source:"ko"}).length,0);
});
test("piece hints distinguish product count from type, months and mixed company counts",()=>{
 const req=text=>glossaryHints({text,source:"ko"}).filter(h=>h.id==="piece-count");
 assert.deepEqual(req("제품 500개 중 8개가 불량입니다.").map(x=>x.to),["500件","8件"]);
 for(const t of ["제품은 3개 종류입니다.","제품 5개국에 수출.","제품 공급 업체 5개와 미팅.","상품 주문 후 3개월이 지났습니다."])assert.equal(req(t).length,0,t);
});
test("count association catches pieces versus types and inverse; correct classifiers accepted",()=>{
 assert.ok(warn("제품 500개 중 8개가 불량입니다.","在500种产品中，8种不合格。").some(x=>x.includes("개수")));
 assert.ok(!warn("제품 500개 중 8개가 불량입니다.","500件产品中有8件不合格。").length);
 assert.ok(warn("500件产品中有8件不合格。","500종 제품 중 8종이 불량입니다.","zh-Hans").some(x=>x.includes("개수")));
 assert.ok(warn("제품 5종을 주문했습니다.","订购了5件产品。").some(x=>x.includes("종류")));
});
test("quantity dimensions, date and time are checked by value association",()=>{
 assert.ok(warn("무게는 10kg입니다.","重量10克。").some(x=>x.includes("kg")));
 assert.ok(warn("길이 30mm, 폭 20cm입니다.","长度30厘米，宽度20毫米。").length===2);
 assert.deepEqual(warn("용량은 150mL입니다.","容量150毫升。"),[]);
 assert.deepEqual(warn("컨테이너 반입 마감은 18일 오전 11시입니다.","集装箱进场截止时间为18日上午11点。"),[]);
 assert.ok(warn("납품 마감은 18일 오전 11시입니다.","交货截止时间为11日上午18点。").length>=2);
});
test("billing and approval direction checks detect earlier real failures",()=>{
 assert.ok(warn("중복 청구된 120위안을 차감해 주세요.","请扣除重复申报的120元。").length);
 assert.deepEqual(warn("중복 청구된 120위안을 차감해 주세요.","请扣除重复收取的120元。"),[]);
 assert.ok(warn("审批申请推迟到了下午。","신청 승인이 오후로 연기되었습니다.","zh-Hans").length);
 assert.deepEqual(warn("审批申请推迟到了下午。","승인 신청이 오후로 미뤄졌습니다.","zh-Hans"),[]);
});
test("glossary prompt opt-in and reference never injected, base unchanged",()=>{
 const c={text:"중복 청구된 120위안을 차감해 주세요.",source:"ko",target:"zh-Hans",reference:"REFERENCE_SENTINEL"};
 assert.ok(!hymtMessages(c)[0].content.includes("参考下面"));
 const m=hymtMessages({...c,variant:"glossary"})[0].content;
 assert.ok(m.includes("중복 청구 翻译成 重复收费"));assert.ok(m.endsWith(c.text));assert.ok(!m.includes(c.reference));
});
test("public pipeline corrects only explicit product count subset and records change",async()=>{
 const raw="在500种产品中，8种不合格。";
 const r=await translateWithQuality({text:"제품 500개 중 8개가 불량입니다.",source:"ko",target:"zh-Hans",translate:async()=>raw});
 assert.equal(r.text,"在500件产品中，8件不合格。");assert.ok(r.changes.includes("product-subset-count"));
 for(const text of ["제품 500종 중 8종이 불량입니다.","제품 500개 중 8개가 불량입니다. 업체는 2개입니다.","제품 500개 중 8개가 다른 종류입니다.","제품 500개 중 8개가 불량입니다. 확인해주세요.","제품 500개 중 8개를 2번 검사했습니다."]){
  assert.equal(correctProductSubset({text,source:"ko",output:raw}).text,raw,text);
 }
 assert.equal(correctProductSubset({text:"제품 500개 중 8개가 불량입니다.",source:"ko",output:"在500种产品中，9种不合格。"}).changes.length,0);
});

test("deadline versus start-time semantic regression is flagged",()=>{
 assert.ok(warn("集装箱进场截止时间为18日上午11点。","컨테이너 반입 시작 시간은 18일 오전 11시입니다.","zh-Hans").some(x=>x.includes("마감과 시작")));
 assert.deepEqual(warn("集装箱进场截止时间为18日上午11点。","컨테이너 반입 마감 시간은 18일 오전 11시입니다.","zh-Hans"),[]);
});
