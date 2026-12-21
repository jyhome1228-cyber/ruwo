import test from "node:test";import assert from "node:assert/strict";import {splitSentences,translateSegments} from "../js/engine/sentence-translation.mjs";
const sample="我是韩国人，你是哪国人？你会说中文吗？";
test("regression segmentation retains all non-whitespace characters",()=>{for(const s of [splitSentences(sample,"zh-Hans"),splitSentences(sample,"zh-Hans",null)]){assert.equal(s.join(""),sample);assert.equal(s.length,2);}});
test("all segments translated in order",async()=>{const seen=[];const r=await translateSegments({text:sample,source:"zh-Hans",target:"ko",translate:async x=>{seen.push(x.text);return "result"+seen.length;}});assert.equal(seen.join(""),sample);assert.equal(r.text,"result1 result2");});
test("stop or reject incomplete output",async()=>{await assert.rejects(translateSegments({text:sample,source:"zh-Hans",target:"ko",translate:async()=>""}));await assert.rejects(translateSegments({text:sample,source:"zh-Hans",target:"ko",translate:async()=>"x",isCurrent:()=>false}));});
