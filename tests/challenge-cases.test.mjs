import test from "node:test";import assert from "node:assert/strict";
import {CHALLENGE_CASES} from "../data/challenge-cases.mjs";
import {CASES} from "../data/benchmark-cases.mjs";import {HOLDOUT_CASES} from "../data/holdout-cases.mjs";
import {latencySummary} from "../js/engine/benchmark.mjs";
test("twenty new bidirectional cases are distinct from previous ninety",()=>{
 assert.equal(CHALLENGE_CASES.length,20);
 const all=[...CASES,...HOLDOUT_CASES,...CHALLENGE_CASES];assert.equal(new Set(all.map(x=>x.id)).size,110);
 assert.equal(CHALLENGE_CASES.filter(x=>x.source==="ko").length,10);
 assert.equal(CHALLENGE_CASES.filter(x=>x.source==="zh-Hans").length,10);
 assert.equal(new Set(all.map(x=>x.text)).size,110);
});
test("latency summary uses nearest-rank quantiles and excludes invalid timings",()=>{
 assert.deepEqual(latencySummary([1,2,3,4,5,6,7,8,9,10,NaN,-1,null]),{mean:6,p50:5,p95:10,max:10});
 assert.equal(latencySummary([]),null);
});
