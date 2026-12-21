import test from "node:test";
import assert from "node:assert/strict";
import {evaluateCandidate,verifiedWalkingInsertion} from "../js/engine/candidate-selection.mjs";
import {translateWithQuality} from "../js/engine/translation-pipeline.mjs";
const w=["도보 이동 의미 확인"];
const base={text:"走到车站需要多久？",source:"zh-Hans",target:"ko",variant:"walk-zh",base:"역까지 얼마나 걸립니까?",candidate:"역까지 걸어서 얼마나 걸립니까?",warnings:w,candidateWarnings:[]};
test("exact walking insertion accepted",()=>assert.equal(verifiedWalkingInsertion(base),true));
test("candidate rewriting other words never adopted",()=>assert.equal(verifiedWalkingInsertion({...base,candidate:"지하철역까지 걸어서 얼마나 걸리나요?"}),false));
test("negation and additional clauses never adopted",()=>{for(const text of ["走到车站不需要多久？","走到车站需要多久？你去吗？","走到车站，走路需要多久？"])assert.equal(verifiedWalkingInsertion({...base,text}),false);});
test("changed numbers or identifiers disqualify candidate",()=>{for(const candidate of ["B42 20개 10개?","A42 10개 20개?"])assert.equal(evaluateCandidate({text:"?",base:"B42 10개 20개?",candidate,warnings:w,candidateWarnings:[]}).eligible,false);});
test("new warning or extra question disqualifies",()=>{assert.equal(evaluateCandidate({...base,candidateWarnings:["새 경고"]}).eligible,false);assert.equal(evaluateCandidate({...base,candidate:base.candidate+"?"}).eligible,false);});
test("broader retranslation remains diagnostic",async()=>{const r=await translateWithQuality({text:base.text,source:base.source,target:base.target,translate:async({text})=>text.startsWith("步行")?"기차역까지 걸어서 얼마나 걸리나요?":base.base});assert.equal(r.text,base.base);assert.equal(r.retry.decision,"retain-original");});

test("verified equivalent walking predicate insertion",()=>{
 for(const phrase of ["걸어가는 데","걸어가면"])assert.equal(verifiedWalkingInsertion({...base,candidate:"역까지 "+phrase+" 얼마나 걸립니까?"}),true);
 assert.equal(verifiedWalkingInsertion({...base,candidate:"역까지 걸어가는 데 얼마나 걸리나요?"}),false);
});
test("live-style walk retry adoption retains every other word",async()=>{
 const r=await translateWithQuality({text:"走到地铁站大概需要多久？",source:"zh-Hans",target:"ko",translate:async({text})=>text.startsWith("步行")?"지하철역까지 걸어가는 데 얼마나 걸립니까?":"지하철역까지 얼마나 걸립니까?"});
 assert.equal(r.retry.decision,"adopt-verified-insertion");assert.equal(r.text,"지하철역까지 걸어가는 데 얼마나 걸립니까?");
});
