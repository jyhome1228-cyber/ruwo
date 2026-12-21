import test from 'node:test';import assert from 'node:assert/strict';
import {businessWarnings,contextualSource,contextCandidate} from '../js/engine/business-context.mjs';
import {translateWithQuality} from '../js/engine/translation-pipeline.mjs';
test('observed high-impact wrong translations are guarded and now corrected by v22',async()=>{
 const text='부장님께서 외근 중이시니 결재는 내일 오전에 다시 요청해 주세요.';
 const raw='经理失业了，所以请明天早上再次要求付款。';
 const q=await translateWithQuality({text,source:'ko',target:'zh-Hans',translate:async()=>raw});
 assert.equal(businessWarnings({text,source:'ko',output:raw}).length,2);assert.equal(q.raw,raw);assert.equal(q.text,'经理正在外出办公，所以请明天早上再次请求审批。');assert.equal(q.warnings.filter(x=>x.startsWith('실무 의미')).length,0);
});
test('approval distinguished from payment; no false trigger on purchase payment',()=>{
 assert.deepEqual(businessWarnings({text:'회사 결제 요청입니다.',source:'ko',output:'公司付款申请。'}),[]);
 assert.deepEqual(businessWarnings({text:'회사 결재 요청입니다.',source:'ko',output:'公司审批申请。'}),[]);
 assert.equal(contextualSource({text:'회사 결제 요청입니다.',source:'ko'}).text,'회사 결제 요청입니다.');
});
test('mixed passenger cargo freight context is not rewritten',()=>{assert.deepEqual(contextualSource({text:'선박 운임과 버스 운임을 확인하세요.',source:'ko'}).changes,[]);});
test('ambiguous repeated, quoted, excessive-length source is not rewritten',()=>{
 for(const text of ['회사 결재는 결재를 요청','회사 "결재 요청"','회사 결재를 요청'+ 'a'.repeat(193)])assert.deepEqual(contextualSource({text,source:'ko'}).changes,[]);
});
test('source-only candidate keeps numeric information and cannot auto adopt',async()=>{
 const text='선박 운임은 250달러입니다.';let seen;
 const q=await contextCandidate({text,source:'ko',target:'zh-Hans',translate:async r=>{seen=r;return '货物运输费用为250美元。';}});
 assert.equal(seen.text,'선박 화물 운송 요금은 250달러입니다.');assert.equal(q.retry.decision,'manual-only');
});
test('known omission or mistranslation flagged, acceptable synonym retained',()=>{
 assert.equal(businessWarnings({text:'지난달 금액에서 중복 청구된 120위안을 차감해 주세요.',source:'ko',output:'请从上月账单扣除120元。'}).length,1);
 assert.equal(businessWarnings({text:'지난달 금액에서 중복 청구된 120위안을 차감해 주세요.',source:'ko',output:'请扣除重复收取的120元。'}).length,0);
 assert.equal(businessWarnings({text:'集装箱进场截止日期为12月22日。',source:'zh-Hans',output:'시장입장기간은 12월 22일입니다.'}).length,1);
});
test('every benchmark mode has a corresponding lab checkbox',async()=>{
 const {readFile}=await import('node:fs/promises');
 const html=await readFile(new URL('../lab/index.html',import.meta.url),'utf8');
 const js=await readFile(new URL('../js/pages/engine-lab.js',import.meta.url),'utf8');
 const matches=[...js.matchAll(/const (?:batchModes|\$=id=>document\.getElementById\(id\), modes)\s*=\s*\[([^\]]+)\]/gu)].flatMap(x=>[...x[1].matchAll(/"([^"\n]+)"/gu)].map(x=>x[1]));
 assert.ok(matches.includes('native-context'));
 for(const mode of matches)assert.match(html,new RegExp('id="batch-'+mode+'"'));
});
