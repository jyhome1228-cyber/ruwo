import test from 'node:test';import assert from 'node:assert/strict';import {improveBergamot} from '../js/engine/bergamot-quality.mjs';
test('shipping cost postedit is source-gated',()=>{
 assert.equal(improveBergamot({text:'배송비 5000원',source:'ko',output:'航运5000韩元'}).text,'运费5000韩元');
 assert.equal(improveBergamot({text:'해운 배송비 5000원',source:'ko',output:'航运5000韩元'}).text,'航运5000韩元');
 assert.equal(improveBergamot({text:'运费5000韩元',source:'zh-Hans',output:'화물은 5000원'}).text,'배송비는 5000원');
});
test('slang and meal mistranslation warned, no fabricated replacement',()=>{
 assert.match(improveBergamot({text:'你他妈的在干什么？',source:'zh-Hans',output:'도대체 뭐해?'}).warnings.join(),/비속어/);
 assert.match(improveBergamot({text:'밥 먹었어?',source:'ko',output:'你吃吗?'}).warnings.join(),/시제/);
});
