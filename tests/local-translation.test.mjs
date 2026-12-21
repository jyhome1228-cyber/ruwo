import test from "node:test";
import assert from "node:assert/strict";
import {createModelLoader} from "../js/engine/model-loader.mjs";
function fixture(){
 let w; const loader=createModelLoader({workerFactory:()=>{w={messages:[],postMessage(m){this.messages.push(m)},terminate(){}};return w;}});
 loader.load(true);w.onmessage({data:{type:"ready"}});return {loader,w};
}
test("request id and both directions",async()=>{const {loader,w}=fixture();for(const [source,target] of [["ko","zh-Hans"],["zh-Hans","ko"]]){const p=loader.translate({text:"sample",source,target});const m=w.messages.at(-1);assert.equal(m.source,source);assert.equal(m.target,target);w.onmessage({data:{type:"translation-result",id:m.id+1,text:"stale"}});w.onmessage({data:{type:"translation-result",id:m.id,text:"fixture"}});assert.equal(await p,"fixture");}loader.cancel();});
test("reject invalid input and parallel request",async()=>{const {loader,w}=fixture();await assert.rejects(loader.translate({text:" ",source:"ko",target:"zh-Hans"}));const p=loader.translate({text:"test",source:"ko",target:"zh-Hans"});await assert.rejects(loader.translate({text:"test",source:"ko",target:"zh-Hans"}));w.onmessage({data:{type:"translation-error",id:w.messages.at(-1).id,message:"fixture error"}});await assert.rejects(p,/fixture error/);loader.cancel();});
test("cancel rejects pending inference",async()=>{const {loader}=fixture();const p=loader.translate({text:"test",source:"ko",target:"zh-Hans"});loader.cancel();await assert.rejects(p,/중단/);});
