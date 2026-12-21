import test from "node:test";
import assert from "node:assert/strict";
import {translateWithQuality} from "../js/engine/translation-pipeline.mjs";
const run=(text,translate,extra={})=>translateWithQuality({text,source:"zh-Hans",target:"ko",translate,...extra});
test("normal output only one request",async()=>{let n=0;const r=await run("你好。",async()=>{n++;return "안녕하세요.";});assert.equal(n,1);assert.equal(r.retry,null);});
test("exactly preserved original sentence permits missing-question recovery",async()=>{const r=await run("你好吗？你会说中文吗？",async({text})=>text.includes("你好吗？你")?"잘 지내세요?":text.includes("你好吗")?"잘 지내세요?":"중국어 할 줄 아세요?");assert.equal(r.text,"잘 지내세요? 중국어 할 줄 아세요?");assert.equal(r.retry.decision,"adopt-verified-insertion");assert.equal(r.retry.eligible,true);assert.equal(r.retry.candidate,"잘 지내세요? 중국어 할 줄 아세요?");});
test("candidate failure retains result",async()=>{let n=0;const r=await run("你好吗？你会说中文吗？",async()=>{if(n++)throw Error("failed");return "잘 지내세요?";});assert.equal(r.retry.decision,"retry-failed");assert.equal(r.text,"잘 지내세요?");});
test("abort propagates",async()=>{const c=new AbortController();await assert.rejects(run("你好。",async()=>{c.abort();return "안녕";},{signal:c.signal}),{name:"AbortError"});});
test("quoted text not retried",async()=>{const r=await run("「你好吗？」你会说中文吗？",async()=>"안녕하세요");assert.equal(r.retry,null);});
test("single sentence warning does not split clauses",async()=>{const r=await run("步行到车站需要多久？",async()=>"역까지 얼마나 걸립니까?");assert.equal(r.retry,null);assert.ok(r.warnings.length);});


test("changed existing sentence keeps original",async()=>{const r=await run("你好吗？你会说中文吗？",async({text})=>text.includes("你好吗？你")?"잘 지내세요?":text.includes("你好吗")?"안녕하십니까?":"중국어 할 줄 아세요?");assert.equal(r.text,"잘 지내세요?");assert.equal(r.retry.decision,"retain-original");});
test("context-dependent question is not inserted",async()=>{const r=await run("你好吗？他会说中文吗？",async({text})=>text.includes("你好吗？他")?"잘 지내세요?":text.includes("你好吗")?"잘 지내세요?":"그는 중국어를 할 줄 아세요?");assert.equal(r.text,"잘 지내세요?");});
test("numeric discrepancy blocks question recovery",async()=>{const r=await run("你好吗？有5个人吗？",async({text})=>text.includes("你好吗？有")?"잘 지내세요?":text.includes("你好吗")?"잘 지내세요?":"6명이 있나요?");assert.equal(r.text,"잘 지내세요?");});
test("Korean to Chinese question recovery",async()=>{const r=await run("안녕하세요. 중국어를 할 줄 아세요?",async({text})=>text.includes("안녕하세요. 중국어")?"您好。":text.includes("안녕하세요")?"您好。":"您会说中文吗？",{source:"ko",target:"zh-Hans"});assert.equal(r.text,"您好。您会说中文吗？");});
