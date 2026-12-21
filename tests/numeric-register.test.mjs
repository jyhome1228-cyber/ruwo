import test from "node:test";
import assert from "node:assert/strict";
import {improveTranslation} from "../js/engine/quality.mjs";
import {numericFlags} from "../js/engine/benchmark.mjs";
const q=(text,raw,source="ko")=>improveTranslation({text,raw,source});
test("Chinese clock hour can be written with a number word",()=>{
 const a="请在今天下午三点前回复。", b="오늘 오후 3시 전에 회신해 주세요.";
 assert.deepEqual(q(a,b,"zh-Hans").warnings,[]);
 assert.deepEqual(numericFlags(a,b),{missing:[],extra:[]});
 assert.ok(q(a,b.replace("3시","4시"),"zh-Hans").warnings.length);
});
test("Mandarin clock hours both directions, including ten and twelve",()=>{
 for(const [a,b] of [["오전 10시","上午十点"],["오후 12시","下午十二点"],["오후 2시","下午两点"]])assert.deepEqual(q(a,b).warnings,[]);
});
test("numbers outside clock expressions do not disappear",()=>{
 assert.ok(q("수량 120개","数量20件").warnings.length);
 assert.equal(q("가격 12.5달러","价格12美元").text,"价格12.5美元");
 assert.ok(q("가격 12.5달러, 수량 2개","价格12美元，数量2件").warnings.length);
 assert.ok(q("오후 3시와 500개","下午三点和50件").warnings.length);
});
test("confirmation request aligns with standalone Chinese sentence",()=>{
 assert.equal(q("메일에 자료 첨부했습니다. 확인 부탁드려요. 확인 후 회신해 주세요.","该材料已附在电子邮件中。 请检查。 确认后请回复。").text,"该材料已附在电子邮件中。请确认。确认后请回复。");
 assert.equal(q("확인해 주세요.","请检查。").text,"请确认。");
});
test("inspection, mismatched sentences and quotes are protected",()=>{
 assert.equal(q("제품 상태를 확인해 주세요.","请检查。").text,"请检查。");
 assert.equal(q("확인 부탁드려요. 물건도 검사해 주세요.","请检查。").text,"请检查。");
 assert.equal(q('“확인 부탁드려요.”','“请检查。”').text,"“请检查。”");
});
test("punctuation spaces are removed only before Han characters",()=>{
 assert.equal(q("안녕하세요. 다음은 A12입니다.","您好。 这是 A12。 123").text,"您好。这是 A12。 123");
 assert.equal(q("안녕하세요.\n감사합니다.","您好。\n谢谢。").text,"您好。\n谢谢。");
});
