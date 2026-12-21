import test from "node:test";import assert from "node:assert/strict";
import {numericFlags} from "../js/engine/benchmark.mjs";
import {improveTranslation as q} from "../js/engine/quality.mjs";
const run=(text,raw,source="zh-Hans")=>q({text,raw,source});
test("single explicitly labelled currency amount preserved, never converted",()=>{
 let r=run("租赁押金3000元将在合同结束后退还。","3만원의 리스 보증금은 계약 종료 후 환불됩니다.");
 assert.equal(r.text,"3000위안의 리스 보증금은 계약 종료 후 환불됩니다.");assert.deepEqual(r.warnings,[]);
 r=run("运费是240美元。","운임은 240위안입니다.");assert.equal(r.text,"운임은 240달러입니다.");
 r=run("총액 2500원입니다.","总金额2500元。","ko");assert.equal(r.text,"总金额2500韩元。");
});
test("correct currency with code and equivalent scaled notation preserved",()=>{
 assert.equal(run("500美元尾款须在装运前支付。","USD 500의 잔금은 선적 전에 지불해야 합니다.").text,"USD 500의 잔금은 선적 전에 지불해야 합니다.");
 assert.deepEqual(run("30000韩元。","3만원입니다.").warnings,[]);
});
test("multiple amounts, extra numbers and conversion context never blindly changed",()=>{
 for(const [s,o] of [["3000元和500美元。","3만원과 500달러."],["商品A12的金额为3000元。","제품 A12의 금액은 3만원입니다."],["请按汇率换算3000元。","환율로 3만원을 환산해 주세요."]]){
 const r=run(s,o);assert.equal(r.text,r.raw);assert.ok(r.warnings.includes("금액·통화 단위 보존 확인"));}
});
test("rental security deposit distinguished from rent",()=>{
 assert.equal(run("임대 보증금 3000위안은 계약 종료 후 반환합니다.","3000元的租金将在合同结束后退还。","ko").text,"3000元的租赁押金将在合同结束后退还。");
 assert.equal(run("임대료 3000위안을 지불합니다.","支付3000元租金。","ko").text,"支付3000元租金。");
});

test("validation distinguishes currency and amount, including signed values",()=>{
 assert.deepEqual(numericFlags("30000韩元","3만원"),{missing:[],extra:[]});
 assert.deepEqual(numericFlags("3000元","3000원"),{missing:["CNY:3000"],extra:["KRW:3000"]});
 const r=run("-3000元","3000위안");assert.equal(r.text,r.raw);assert.ok(r.warnings.includes("금액·통화 단위 보존 확인"));
});
test("distinct ordered amounts permit currency-label-only restoration",()=>{
 const r=run("请在周五之前支付120美元和50元运费。","금요일 전에 $120 및 $50 배송료를 지불하십시오.");
 assert.equal(r.text,"금요일 전에 $120 및 50위안 배송료를 지불하십시오.");
 assert.deepEqual(r.warnings,[]);
 assert.deepEqual(numericFlags("120美元和50元","$120 및 50위안"),{missing:[],extra:[]});
});
test("repeated values and reordered amounts remain warning-only",()=>{
 for(const [s,o] of [["120美元和120元","120달러와 120달러"],["120美元和50元","50달러와 120달러"]]){
 const r=run(s,o);assert.equal(r.text,r.raw);assert.ok(r.warnings.includes("금액·통화 단위 보존 확인"));}
});
test("large currency amounts compare exactly without numeric rounding",()=>{
 const flags=numericFlags("9007199254740993元","9007199254740992위안");
 assert.deepEqual(flags,{missing:["CNY:9007199254740993"],extra:["CNY:9007199254740992"]});
});
