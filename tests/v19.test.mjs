import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {GLOSSARY_V19,glossaryHintsV19} from "../data/ruwo-glossary-v19.mjs";
import {hymtMessages} from "../js/engine/hymt-config.mjs";
import {translateWithQuality} from "../js/engine/translation-pipeline.mjs";
import {engineAdvice} from "../js/engine/engine-advice-v19.mjs";
import {precisionWarnings} from "../js/engine/precision-v18.mjs";
test("v19 lexicon 112 unique bilingual concepts, max three grounded nonoverlapping hints",()=>{
 assert.equal(GLOSSARY_V19.length,112);assert.equal(new Set(GLOSSARY_V19.map(x=>x.id)).size,112);
 const text="최소 주문 수량과 주문 수량, 상업 송장, 선하증권, 원산지 증명서, 포장 명세서를 확인해 주세요.";
 const hints=glossaryHintsV19({text,source:"ko"});assert.equal(hints.length,3);assert.ok(hints.every(h=>text.includes(h.from)));assert.ok(hints.every((h,i)=>hints.every((x,j)=>i===j||!h.from.includes(x.from))));
 assert.equal(glossaryHintsV19({text:"「상업 송장」",source:"ko"}).length,0);
 assert.equal(glossaryHintsV19({text:"안녕하세요.",source:"ko"}).length,0);
 assert.equal(glossaryHintsV19({text:"请提供原产地证书。",source:"zh-Hans"})[0].to,"원산지 증명서");
});
test("v19 candidate explicit opt-in, no reference or dictionary from unrelated phrases",()=>{
 const c={text:"선하증권을 확인해주세요.",source:"ko",target:"zh-Hans",reference:"REF_SENTENCE"};
 const a=hymtMessages(c)[0].content,b=hymtMessages({...c,variant:"glossary-v19"})[0].content;
 assert.ok(!a.includes("参考下面"));assert.ok(b.includes("선하증권 翻译成 提单"));assert.ok(!b.includes(c.reference));assert.ok(!b.includes("原产地证书"));
 assert.deepEqual(hymtMessages({text:"안녕하세요.",source:"ko",target:"zh-Hans"}),hymtMessages({text:"안녕하세요.",source:"ko",target:"zh-Hans",variant:"glossary-v19"}));
});
test("known ineligible retry recorded real raw outputs require exactly one call each",async()=>{
 const data=JSON.parse(await readFile(new URL("../docs/qa/2026-12-21-v16-live.json",import.meta.url),"utf8"));
 for(const c of data.rows.filter(r=>r.mode==="chrome"&&r.retry?.decision==="retain-original")){
  let n=0;const q=await translateWithQuality({...c,translate:async()=>{n++;return c.raw;}});
  assert.equal(n,1,c.id);assert.equal(q.text,c.output,c.id);
 }
});
test("dependent missing question doesn't incur additional inference",async()=>{
 let n=0;const q=await translateWithQuality({text:"你好吗？他会说中文吗？",source:"zh-Hans",target:"ko",translate:async()=>{n++;return "잘 지내세요?";}});assert.equal(n,1);assert.equal(q.text,"잘 지내세요?");
});
test("approval and payment dual distinction warning",()=>{
 const q={source:"ko",text:"결재는 완료됐지만 아직 결제하지 않았습니다."};
 assert.ok(precisionWarnings({...q,output:"交易已经完成，但还没有进行支付。"}).some(x=>x.includes("결재와 결제")));
 assert.ok(!precisionWarnings({...q,output:"审批已完成，但尚未付款。"}).some(x=>x.includes("결재와 결제")));
});
test("advice never automatically selects experiment on warnings or missing Chrome",()=>{
 const c={mode:"chrome",status:"ok",output:"output",warnings:[]},h={mode:"hymt-v19",status:"ok",output:"candidate",warnings:[]};
 assert.equal(engineAdvice([c,h]).mode,"chrome");
 assert.equal(engineAdvice([{...c,warnings:["error"]},h]).mode,null);
 assert.equal(engineAdvice([h]).mode,null);
 assert.equal(engineAdvice([]).mode,null);
});
