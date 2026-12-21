import test from "node:test";import assert from "node:assert/strict";import {improveTranslation} from "../js/engine/quality.mjs";
const q=(text,raw,source="ko")=>improveTranslation({text,raw,source});
test("packing terminology generalizes",()=>{assert.equal(q("포장명세서를 이메일로 보내 주세요","请通过邮件发送包装声明").text,"请通过邮件发送装箱单");});
test("freight only in customs context",()=>{assert.equal(q("운임과 관세를 알려 주세요","请告知票价和关税").text,"请告知运费和关税");assert.equal(q("기차 운임을 알려 주세요","请告知票价").text,"请告知票价");});
test("clock change not scores",()=>{assert.equal(q("会议时间从9点改为12点","회의 시간이 9점에서 12점으로 변경","zh-Hans").text,"회의 시간이 9시에서 12시로 변경");assert.equal(q("比赛比分从9分变为12分","9점에서 12점으로 변경","zh-Hans").text,"9점에서 12점으로 변경");});
test("correct translations preserved",()=>{for(const [s,o] of [["포장명세서를 보내 주세요","请发送装箱单"],["운임과 관세를 확인하세요","请确认运费和关税"],["계약금은 환불되지 않습니다","定金不予退还"]])assert.equal(q(s,o).text,o);});
test("no invented missing information",()=>{const r=q("약간의 설명을 조금 더 부탁드려요","请说明。");assert.equal(r.text,r.raw);assert.ok(r.warnings.length);});
test("clock notation numeric warning suppressed",()=>assert.deepEqual(q("회의 시간이 10시에서 11시로 변경","会议时间从10:00改为11:00").warnings,[]));
test("numeric loss flagged",()=>assert.ok(q("120개 중 20개","120件").warnings.length));
test("contract ambiguity warns rather than replaces",()=>{const r=q("계약금은 환불되지 않습니다","首付不可退还");assert.equal(r.text,r.raw);assert.ok(r.warnings.length);});
test("Korean particle agreement",()=>{assert.equal(q("如交货安排有变动","배송 준비가 변경되면","zh-Hans").text,"납품 일정이 변경되면");assert.equal(q("请发送商业发票和装箱单","상업 인보이스와 포장 목록을 보내 주세요","zh-Hans").text,"상업송장과 포장명세서를 보내 주세요");});
test("short wait is not a quantity loss",()=>assert.deepEqual(q("조금만 기다려 주세요","请稍等一下。").warnings,[]));
test("mixed passenger and freight context preserved",()=>assert.equal(q("기차 운임과 관세를 각각 알려 주세요","请分别告知票价和关税").text,"请分别告知票价和关税"));
test("multiple identical ambiguous occurrences preserved",()=>assert.equal(q("포장명세서와 다른 포장 서류를 보내 주세요","请发送包装声明和包装声明").text,"请发送包装声明和包装声明"));

