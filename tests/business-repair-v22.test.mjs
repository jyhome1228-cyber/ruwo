import test from "node:test";
import assert from "node:assert/strict";
import {repairBusinessV22} from "../js/engine/business-repair-v22.mjs";
import {translateWithQuality} from "../js/engine/translation-pipeline.mjs";
// Raw outputs captured in actual v21 Chrome benchmark / public translator.
// Expected repairs are human-authored, replay is not new inference.
const cases=[
 ["P01-K","ko","부장님께서 외근 중이시니 결재는 내일 오전에 다시 요청해 주세요.","经理失业了，所以请明天早上再次要求付款。","经理正在外出办公，所以请明天早上再次请求审批。"],
 ["P01-Z","zh-Hans","部长正在外出办公，请明天上午再提交审批申请。","장관이 출근할 예정이니 내일 아침에 승인 신청서를 제출해 주세요.","장관이 외근 중이니 내일 아침에 승인 신청서를 제출해 주세요."],
 ["dual-approval","ko","결재는 완료됐지만 아직 결제하지 않았습니다.","付款已完成，但尚未付款。","审批已完成，但尚未付款。"],
 ["P17-K","ko","선박 출항이 지연되더라도 기존 운임은 유지되는지 확인 부탁드립니다.","即使船舶延误，也请检查现有票价是否保持不变。","即使船舶延误，也请检查现有运费是否保持不变。"],
 ["P16-Z","zh-Hans","集装箱进场截止日期为12月22日，逾期无法进场。","12월 22일 시장입장기간은 12월 22일이며, 기한 이후에는 시장에 진입할 수 없습니다.","컨테이너 반입 마감일은 12월 22일이며, 기한 이후에는 반입할 수 없습니다."],
 ["P24-K","ko","지난달 청구 금액에서 중복 청구된 120위안을 차감해 주세요.","请从上个月的账单金额中扣除120元。","请从上个月的账单金额中扣除重复收取的120元。"],
 ["P30-K","ko","교환품은 수령한 제품을 반송한 뒤에만 발송됩니다.","只有在退回收到的产品后才会发送交易所。","只有在退回收到的产品后才会发送换货商品。"],
 ["V17-10-05-K","ko","기존 제품을 반송하지 않으면 교환품을 보내 드릴 수 없습니다.","如果您不退回现有产品，我们将无法向您发送交易所。","如果您不退回现有产品，我们将无法向您发送换货商品。"]
];
for(const [id,source,text,raw,expected] of cases)test("captured Chrome replay "+id,async()=>{
 let calls=0;const q=await translateWithQuality({source,target:source==="ko"?"zh-Hans":"ko",text,translate:async()=>{calls++;return raw;}});
 assert.equal(q.text,expected);assert.equal(q.raw,raw);assert.equal(calls,1);assert.ok(q.changes.some(x=>x.startsWith("v22-")));
 assert.equal(repairBusinessV22({source,text,output:q.text}).changes.length,0);
 if(id==="P01-Z"||id==="P01-K")assert.ok(q.warnings.some(w=>w.startsWith("직책 확인")));
 if(id==="P17-K")assert.ok(q.warnings.some(w=>w.includes("출항")));
});
const negatives=[
 ["ko","선박 승객의 운임을 확인하세요.","请确认船舶乘客的票价。"],
 ["ko","선박 운임과 버스 운임을 확인하세요.","请确认船舶票价和公交车票价。"],
 ["ko","부장님은 외근 중이 아니라 해고됐습니다.","经理失业了。"],
 ["ko","부장님은 외근 중이 아닙니다.","经理失业了。"],
 ["ko","회사 결제를 요청해 주세요.","请申请付款。"],
 ["ko","결재 및 대금 지불을 요청합니다.","请申请付款。"],
 ["ko","외근 중이라고 말했다. 결재를 요청했다.","经理失业了。请申请付款。"],
 ["ko","회사에서 「결재 요청」이라는 문구를 사용합니다.","公司使用“申请付款”。"],
 ["zh-Hans","部长不是正在外出办公。","장관이 출근할 예정입니다."],
 ["zh-Hans","集装箱进场截止日期为12月22日，市场禁止入场。","시장입장기간은 12월 22일입니다."],
 ["zh-Hans","集装箱进场截止日期为12月22日，逾期无法进场。","12월 21일 시장입장기간은 12월 22일이며, 기한 이후에는 시장에 진입할 수 없습니다."],
 ["ko","지난달 중복 청구된 120위안을 차감해 주세요.","请扣除130元。"],
 ["ko","지난달 중복 청구된 120위안을 차감해 주세요.","请扣除重复收取的120元。"],
 ["ko","주식 거래소에서 교환품을 발송합니다.","发送交易所。"],
 ["ko","결재는 완료됐지만 아직 결제하지 않았습니다.","审批已完成，但尚未付款。"]
];
for(const [i,[source,text,output]] of negatives.entries())test("guard "+i,()=>{
 const r=repairBusinessV22({source,text,output});
 if(i===10){assert.ok(!r.changes.includes("v22-duplicate-deadline-date"));assert.match(r.text,/12월 21일/);}
 else {assert.equal(r.text,output);assert.deepEqual(r.changes,[]);}
});
