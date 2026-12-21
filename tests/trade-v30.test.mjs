import test from "node:test";
import assert from "node:assert/strict";
import {lookupTrade,tradeCounts} from "../js/engine/trade-phrases.mjs";
const ko=text=>lookupTrade({source:"ko",text}),zh=text=>lookupTrade({source:"zh-Hans",text});
test("professionally reviewed OEM/ODM, QA, trade vocabulary",()=>{
 assert.equal(tradeCounts.ko,102);assert.equal(tradeCounts["zh-Hans"],102);
 for(const [k,z] of [
 ["OEM 생산이 가능한가요?","请问可以做OEM代工吗？"],
 ["ODM 개발이 가능한가요?","请问可以做ODM开发吗？"],
 ["불량품은 출고하지 말아 주세요.","请不要发出不良品。"],
 ["잔금은 검수 완료 후 지급하겠습니다.","验货完成后我们会支付尾款。"],
 ["원산지증명서","原产地证书"],
 ["FOB 조건으로 견적을 보내 주세요.","请按FOB条件报价。"],
 ]){assert.equal(ko(k).text,z);assert.equal(zh(z).text,k);}
});
test("variable numbers preserve exact digits, decimals and units, in both directions",()=>{
 for(const [k,z] of [
 ["MOQ는 1,250개입니다.","最低起订量为1,250件。"],
 ["주문 수량은 670개입니다.","订购数量为670件。"],
 ["샘플비는 300.25위안입니다.","样品费为300.25元人民币。"],
 ["개당 단가는 12.50위안입니다.","单价为12.50元人民币/件。"],
 ["생산 기간은 17일입니다.","生产周期为17天。"],
 ["8일 이내에 출고해 주세요.","请在8天内发货。"],
 ["선금 35%와 잔금 65%를 지급하겠습니다.","我们会支付35%的预付款和65%的尾款。"],
 ["불량률은 0.75%입니다.","不良率为0.75%。"]
 ]){assert.equal(ko(k).text,z);assert.equal(ko(zh(z).text).text,z);}
});
test("don't intercept uncertain units, negation, contradictory totals, compound or unrelated text",()=>{
 for(const k of ["최소 주문 수량은 500개가 아닙니다.","MOQ은 500개입니다. 단, 빨간색만 가능합니다.","샘플비는 300원입니다.","샘플비는 300위안인가요?","선금 30%와 잔금 60%를 지급하겠습니다.","불량률은 101%입니다.","내일 오후에 만나요.","양산 전에\n샘플을 확인하고 싶습니다.","최소 주문 수량은 1,25개입니다.","OEM 생산이 가능한가요? 아직 결정하지 않았습니다."])assert.equal(ko(k),null,k);
 for(const z of ["样品费为300元","样品费为300美元","最低起订量为500件，但不包含红色。","不良率为120%","请不要发出不良品。明天再确认。"])assert.equal(zh(z),null,z);
});
test("observed term repairs are grounded in source and maintain quantities",async()=>{
 const {repairTrade}=await import("../js/engine/trade-phrases.mjs");
 const run=(text,output)=>repairTrade({source:"zh-Hans",text,output}).text;
 assert.equal(run("请按CIF条件报价。","CIF 조건에 따옴표를 주십시오."),"CIF 조건에 견적을 주십시오.");
 assert.equal(run("样品费为300.25元人民币。","표본 요금은 300.25 위안입니다."),"샘플비는 300.25 위안입니다.");
 assert.equal(run("请问新开模的费用是多少？","새 모델의 비용은 얼마입니까?"),"신규 금형 제작 비용은 얼마입니까?");
 assert.equal(run("请在文字中使用引号，按CIF条件报价。","따옴표를 사용하십시오."),"따옴표를 사용하십시오.");
});
