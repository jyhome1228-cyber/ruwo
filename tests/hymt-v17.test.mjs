import test from "node:test";import assert from "node:assert/strict";import {readFile} from "node:fs/promises";
import {HOLDOUT_V17} from "../data/holdout-v17.mjs";import {PRACTICAL_CASES} from "../data/practical-cases.mjs";
import {HYMT,hymtMessages,hymtOutput} from "../js/engine/hymt-config.mjs";
test("fresh 200 cases: unique, balanced, distinct from existing practical sources",()=>{
 assert.equal(HOLDOUT_V17.length,200);assert.equal(new Set(HOLDOUT_V17.map(x=>x.id)).size,200);
 assert.equal(new Set(HOLDOUT_V17.map(x=>x.text)).size,200);
 assert.equal(HOLDOUT_V17.filter(x=>x.source==="ko").length,100);
 assert.equal(HOLDOUT_V17.filter(x=>x.source==="zh-Hans").length,100);
 assert.equal(new Set(HOLDOUT_V17.map(x=>x.category)).size,10);
 assert.ok(HOLDOUT_V17.every(x=>Array.from(x.text).length<=200&&x.reference&&x.target!==x.source&&!PRACTICAL_CASES.some(y=>y.text===x.text)));
});
test("Hy-MT2 prompts include only source and direction, never benchmark reference",()=>{
 const case1={text:"배송비는 15달러입니다.",source:"ko",target:"zh-Hans",reference:"REFERENCE_SENTINEL"};
 const prompt=hymtMessages(case1);assert.equal(prompt.length,1);assert.equal(prompt[0].role,"user");
 assert.match(prompt[0].content,/简体中文/);assert.match(prompt[0].content,/배송비는 15달러입니다/);assert.ok(!prompt[0].content.includes(case1.reference));
 assert.match(hymtMessages({text:"请确认。",source:"zh-Hans",target:"ko"})[0].content,/韩语/);
});
test("invalid inputs rejected; generation results never include full chat role user",()=>{
 for(const text of [""," ","a".repeat(201)])assert.throws(()=>hymtMessages({text,source:"ko",target:"zh-Hans"}));
 assert.equal(hymtOutput([{generated_text:" 请确认。 "}]),"请确认。");
 assert.equal(hymtOutput([{generated_text:[{role:"user",content:"prompt"},{role:"assistant",content:"확인해 주세요."}]}]),"확인해 주세요.");
 assert.throws(()=>hymtOutput([{generated_text:[{role:"user",content:"prompt"}]}]));
 assert.throws(()=>hymtOutput([]));
});
test("version pinned, no paid inference API or public route import",async()=>{
 assert.match(HYMT.revision,/^[a-f0-9]{40}$/);assert.match(HYMT.runtime,/@4\.3\.2$/);
 const publicJs=await readFile(new URL("../js/pages/translator.js",import.meta.url),"utf8");
 assert.ok(!publicJs.includes("hymt"));
 const html=await readFile(new URL("../lab/hymt/index.html",import.meta.url),"utf8");
 const js=await readFile(new URL("../js/pages/hymt-lab.js",import.meta.url),"utf8");
 for(const [,id] of js.matchAll(/\$\("([^"]+)"\)/g))assert.ok(html.includes('id="'+id+'"'),id);
});
