import test from 'node:test';import assert from 'node:assert/strict';import {improveTranslation as q} from '../js/engine/quality.mjs';
const run=(text,raw,source='ko')=>q({text,raw,source});
test('weight labels recovered for arbitrary values',()=>assert.equal(run('제품 C42의 총중량은 25kg이고 순중량은 21kg입니다.','产品C42重25公斤，重21公斤。').text,'产品C42毛重为25公斤，净重为21公斤。'));
test('swapped weights flagged not rewritten',()=>{const r=run('총중량 25kg, 순중량 21kg','重21公斤，重25公斤');assert.equal(r.text,r.raw);assert.ok(r.warnings.length);});
test('correct weights preserved',()=>assert.equal(run('총중량 25kg, 순중량 21kg','毛重25公斤，净重21公斤').text,'毛重25公斤，净重21公斤'));
test('coupon usage distinct from application',()=>{assert.equal(run('쿠폰을 사용했어요.','我申请了优惠券。').text,'我使用了优惠券。');assert.equal(run('쿠폰을 신청했어요.','我申请了优惠券。').text,'我申请了优惠券。');});
test('used goods not secondhand',()=>assert.equal(run('已使用的商品不予退款。','중고품은 환불되지 않습니다.','zh-Hans').text,'이미 사용한 상품은 환불되지 않습니다.'));
test('shipment distinct from delivery',()=>{assert.equal(run('선적 후 선하증권을 보내세요.','发货后请发送提单。').text,'装运后请发送提单。');assert.equal(run('발송 후 송장을 보내세요.','发货后请发送发票。').text,'发货后请发送发票。');});
test('polite resend',()=>assert.equal(run('첨부 파일을 다시 보내 주실 수 있을까요?','你能重新发送吗？').text,'能否麻烦您重新发送一下？'));
test('contract deposit ambiguity retained',()=>assert.equal(run('계약금은 환불되지 않습니다.','首付不可退还。').text,'首付不可退还。'));
test('valid small quantity',()=>assert.deepEqual(run('우유를 조금 넣어 주세요.','加入少许牛奶。').warnings,[]));
test('explicit nearby location restored in positive existential question',()=>{for(const [s,o] of [['这附近有药店吗？','약국이 있나요?'],['请问这附近有营业到很晚的药店吗？','늦게까지 영업하는 약국이 있나요?']]){const r=run(s,o,'zh-Hans');assert.equal(r.text,'이 근처에 '+o);assert.deepEqual(r.warnings,[]);}});
test('ambiguous nearby location still warned, not altered',()=>{for(const s of ['这附近没有药店吗？','附近有药店吗？','这附近有药店吗？你知道吗？']){const r=run(s,'약국이 있나요?','zh-Hans');assert.equal(r.text,r.raw);assert.ok(r.warnings.includes('장소 범위 확인'));}});

