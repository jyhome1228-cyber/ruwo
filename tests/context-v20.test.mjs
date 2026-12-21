import test from "node:test";
import assert from "node:assert/strict";
import {GLOSSARY_V20,glossaryHintsV20} from "../data/ruwo-glossary-v20.mjs";
import {hymtMessages} from "../js/engine/hymt-config.mjs";
import {contextWarningsV20 as w} from "../js/engine/context-v20.mjs";
import {translateWithQuality} from "../js/engine/translation-pipeline.mjs";
const check=(text,output,source="ko")=>w({text,output,source});
test("210 unique bilingual concepts, source-grounded max three high-risk hints",()=>{
 assert.equal(GLOSSARY_V20.length,210);assert.equal(new Set(GLOSSARY_V20.map(c=>c.id)).size,210);
 const text="결재는 완료됐지만 아직 결제하지 않았습니다.";
 const h=glossaryHintsV20({text,source:"ko"});assert.deepEqual(h.map(h=>h.to),["审批","付款"]);assert.ok(h.every(h=>text.includes(h.from)));
 assert.equal(glossaryHintsV20({text:"'결재'와 '결제'",source:"ko"}).length,0);
 assert.ok(glossaryHintsV20({text:"未获样品批准，不开始量产。",source:"zh-Hans"}).some(h=>h.id==="conditional-approval"));
 assert.ok(!glossaryHintsV20({text:"未获样品批准。",source:"zh-Hans"}).some(h=>h.id==="conditional-approval"));
});
test("context v20 prompt is opt-in, no reference sentences",()=>{
 const c={text:"결재는 완료됐지만 아직 결제하지 않았습니다.",source:"ko",target:"zh-Hans",reference:"reference sentinel"};
 const p=hymtMessages({...c,variant:"context-v20"})[0].content;assert.ok(p.includes("결재 翻译成 审批"));assert.ok(p.includes("결제 翻译成 付款"));assert.ok(p.includes("保留原文的否定"));assert.ok(p.endsWith(c.text));assert.ok(!p.includes(c.reference));
 assert.ok(!hymtMessages(c)[0].content.includes("保留原文的否定"));
});
test("unfulfilled approval condition distinguished from factual causation",()=>{
 const t="未获样品批准，不开始量产。";assert.ok(check(t,"샘플 승인이 받지 못했으므로 대량 생산을 시작하지 않습니다.","zh-Hans").some(x=>x.includes("조건")));
 assert.deepEqual(check(t,"샘플 승인을 받지 못한 경우, 대량 생산을 시작하지 않습니다.","zh-Hans"),[]);
 assert.ok(check("승인이 없으면 생산을 시작하지 않습니다.","由于没有批准，我们不开始生产。").some(x=>x.includes("조건")));
 assert.deepEqual(check("화물이 도착하면 안내해 주세요。","当货物到达时，请通知。"),[]);
});
test("permission and obligation remain distinct",()=>{
 assert.ok(check("제출하지 않아도 됩니다.","必须提交。").some(x=>x.includes("선택")));
 assert.deepEqual(check("제출하지 않아도 됩니다.","无需提交。"),[]);
 assert.ok(check("제출하면 안 됩니다.","可以提交。").some(x=>x.includes("금지")));
 assert.deepEqual(check("공지하지 말아 주세요.","请不要公布。"),[]);
 assert.ok(check("반드시 확인해 주세요.","可以确认。").some(x=>x.includes("필수")));
 assert.deepEqual(check("반드시 확인해 주세요.","务必确认。"),[]);
 assert.ok(check("不必提交。","반드시 제출해야 합니다.","zh-Hans").some(x=>x.includes("선택")));
 assert.deepEqual(check("不必提交。","제출하지 않아도 됩니다.","zh-Hans"),[]);
});
test("before/after and politeness warnings detect explicit reversals without text rewrite",()=>{
 assert.ok(check("발송 전에 확인해 주세요.","请在发货后确认。").some(x=>x.includes("순서")));
 assert.deepEqual(check("발송 전에 확인해 주세요.","请在发货前确认。"),[]);
 assert.ok(check("확인 부탁드립니다.","你必须确认。").some(x=>x.includes("말투")));
 assert.deepEqual(check("확인 부탁드립니다.","请确认。"),[]);
 assert.ok(check("麻烦您确认。","확인해라.","zh-Hans").some(x=>x.includes("말투")));
 assert.deepEqual(check("「반드시 확인」이라는 문구","请确认。"),[]);
});
test("public pipeline adds semantic warnings without extra call or adopting new model",async()=>{
 let calls=0;const raw="샘플 승인이 받지 못했으므로 대량 생산을 시작하지 않습니다.";const q=await translateWithQuality({text:"未获样品批准，不开始量产。",source:"zh-Hans",target:"ko",translate:async()=>{calls++;return raw;}});
 assert.equal(calls,1);assert.equal(q.text,raw);assert.ok(q.warnings.some(x=>x.includes("조건 관계 확인")));
});

test("explicit completion commitment is not just handling",()=>{
 assert.ok(check("即使负责人变更，此前的请求也由我负责处理完毕。","담당자가 바뀌어도, 이전의 요청은 제가 처리합니다.","zh-Hans").some(x=>x.includes("완료 관계")));
 assert.deepEqual(check("即使负责人变更，此前的请求也由我负责处理完毕。","담당자가 바뀌어도 이전 요청은 제가 책임지고 마무리하겠습니다.","zh-Hans"),[]);
});
