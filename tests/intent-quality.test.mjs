import test from "node:test";import assert from "node:assert/strict";
import {improveTranslation as improve} from "../js/engine/quality.mjs";
const q=(text,raw,source="ko")=>improve({text,raw,source});
test("degree and contrast restored only when explicitly expressed",()=>{
 const r=q("기름진 음식은 잘 못 먹지만 조금은 괜찮아요.","我不能吃油腻食物，但没关系。");
 assert.equal(r.text,"我不太能吃油腻食物，但吃一点没关系。");
 assert.deepEqual(r.warnings,[]);
 assert.equal(q("기름진 음식은 절대 못 먹어요.","我不能吃油腻食物，但没关系。").text,"我不能吃油腻食物，但没关系。");
});
test("address changes before dispatch, not handover in general",()=>{
 assert.equal(q("주소를 잘못 입력했는데 배송 전에 수정할 수 있나요?","我填错了地址，交货前可以修改吗？").text,"我填错了地址，发货前可以修改吗？");
 assert.equal(q("배송 기사에게 배송 전에 연락하세요.","交货前请联系配送人员。").text,"交货前请联系配送人员。");
});
test("reply deadline preserves time and attaches it to reply",()=>{
 assert.equal(q("견적 확인 후 내일 오전까지 회신 부탁드립니다.","请在明天上午确认报价后回复。").text,"请确认报价后，最迟明天上午回复。");
 assert.equal(q("내일 오전에 견적 확인 후 회신해 주세요.","请在明天上午确认报价后回复。").text,"请在明天上午确认报价后回复。");
});
test("arrival and explicit plural restore separate semantic slots",()=>{
 assert.equal(q("我还没到，你们先进去吧。","나는 아직 여기에 있지 않습니다. 당신이 먼저 들어가십시오.","zh-Hans").text,"나는 아직 도착하지 않았습니다. 다들 먼저 들어가세요.");
 const r=q("我还没到，你们先去吃饭吧。","저는 아직 여기 없어요. 당신이 먼저 식사하세요.","zh-Hans");
 assert.ok(r.warnings.includes("도착 여부 보존 확인"));assert.ok(r.warnings.includes("상대방의 복수 주체 확인"));
});
test("payment context disambiguates explicit Chinese term, not Korean legal intent",()=>{
 assert.equal(q("尾款须在交货前支付，定金不予退还。","잔금은 납품 전에 지불해야 하며 보증금은 환불되지 않습니다.","zh-Hans").text,"잔금은 납품 전에 지불해야 하며 계약금은 환불되지 않습니다.");
 const a=q("定金不退。","보증금은 환불되지 않습니다.","zh-Hans");assert.equal(a.text,a.raw);assert.ok(a.warnings.includes("계약금 용어 확인"));
 const b=q("계약금은 환불되지 않습니다.","首付不可退还。");assert.equal(b.text,b.raw);assert.ok(b.warnings.includes("계약금 용어 확인"));
});
test("actor not invented when negotiation statement has omitted subject",()=>{
 const r=q("단가 인상에는 동의하기 어렵지만 수량 조정은 검토할 수 있습니다.","很难与单价上涨达成一致，但您可以查看数量调整。");
 assert.equal(r.text,"很难接受单价上涨，但可以考虑数量调整。");assert.deepEqual(r.warnings,[]);
 assert.equal(q("귀사가 수량 조정을 검토할 수 있습니다.","您可以查看数量调整。").text,"您可以查看数量调整。");
});
test("separate consultation remains consultation rather than consent",()=>{
 assert.equal(q("未经另行协商不会自动续期。","추가 협상 없이는 자동으로 갱신되지 않습니다.","zh-Hans").text,"별도 협의 없이는 자동으로 갱신되지 않습니다.");
});
test("quoted material is not silently rewritten",()=>{
 const r=q("“잘 못 먹지만 조금은 괜찮아요.”","“我不能吃辛辣食物，但没关系。”");assert.equal(r.text,r.raw);
});
test("alternative model error retains limited tolerance",()=>assert.equal(q("기름진 음식은 잘 못 먹지만 조금은 괜찮아요.","我不能吃油腻的食物，但有点好。").text,"我不太能吃油腻的食物，但吃一点没关系。"));
test("multi-sentence address antecedent and actor",()=>assert.equal(q("배송 주소를 잘못 입력했어요. 상품 발송 전에 수정할 수 있나요?","您输入了错误的送货地址。 我可以在发货前编辑产品吗？").text,"我输入了错误的送货地址。我可以在发货前修改地址吗？"));
test("explicit company question preserves question, actor and action",()=>assert.equal(q("귀사에서 수량 조정을 검토할 수 있나요?","您可以查看贵公司的数量调整吗？").text,"贵公司可以考虑调整数量吗？"));
test("contract consultation and delivery inspection distinguished",()=>{
 assert.equal(q("별도 협의 없이는 계약이 자동 연장되지 않습니다.","未经单独咨询，合同不会自动延长。").text,"未经另行协商，合同不会自动延长。");
 assert.equal(q("交货前必须检查商品外观。","제품의 외관은 배송 전에 확인해야 합니다.","zh-Hans").text,"제품의 외관은 인도 전에 확인해야 합니다.");
});
test("explicit dispatch stage preserved without rewriting delivery stage",()=>{
 const r=q("我填错了收货地址，可以在商品发货前修改吗？","배송 주소를 잘못 입력했는데 상품이 배송되기 전에 수정할 수 있습니까?","zh-Hans");
 assert.equal(r.text,"배송 주소를 잘못 입력했는데 상품이 발송되기 전에 수정할 수 있습니까?");assert.deepEqual(r.warnings,[]);
 assert.equal(q("商品送达前请联系我。","상품이 배송되기 전에 연락해 주세요.","zh-Hans").text,"상품이 배송되기 전에 연락해 주세요.");
});
