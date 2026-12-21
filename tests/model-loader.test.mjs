import test from "node:test";
import assert from "node:assert/strict";
import {createModelLoader} from "../js/engine/model-loader.mjs";
function fixture() {
  const workers = [], states = [];
  const loader = createModelLoader({workerFactory:()=> {
    const w={sent:[], terminated:false, postMessage(m){this.sent.push(m)}, terminate(){this.terminated=true}};
    workers.push(w); return w;
  },onState:s=>states.push(s)});
  return {loader,workers,states};
}
test("explicit consent required",()=>{const {loader,workers}=fixture();assert.equal(loader.load(false),false);assert.equal(workers.length,0);});
test("loading, progress, ready, no duplicate load",()=>{const {loader,workers,states}=fixture();assert.equal(loader.load(true),true);assert.equal(loader.load(true),false);const w=workers[0];assert.deepEqual(w.sent,[{type:"load"}]);w.onmessage({data:{type:"progress",file:"encoder",loaded:1,total:2}});assert.equal(states.at(-1).loaded,1);w.onmessage({data:{type:"ready"}});assert.equal(loader.status,"ready");loader.cancel();assert.equal(w.terminated,true);});
test("cancel ignores stale ready",()=>{const {loader,workers}=fixture();loader.load(true);loader.cancel();workers[0].onmessage({data:{type:"ready"}});assert.equal(loader.status,"idle");});
test("error releases worker and retry works",()=>{const {loader,workers}=fixture();loader.load(true);workers[0].onmessage({data:{type:"error",message:"failed"}});assert.equal(loader.status,"error");assert.equal(workers[0].terminated,true);assert.equal(loader.load(true),true);loader.cancel();});
