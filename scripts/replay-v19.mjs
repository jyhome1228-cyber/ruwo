import {readFile,writeFile} from "node:fs/promises";
import {translateWithQuality} from "../js/engine/translation-pipeline.mjs";
const qa=new URL("../docs/qa/",import.meta.url);
const old=JSON.parse(await readFile(new URL("2026-12-21-v16-live.json",qa),"utf8")).rows.filter(r=>r.mode==="chrome"&&r.status==="ok");
const v18=JSON.parse(await readFile(new URL("2026-12-21-v18-replay.json",qa),"utf8")).datasets[0].rows.filter(r=>r.mode==="chrome");
const expected=new Map(v18.map(r=>[r.id,r.after]));
const rows=[];
for(const r of old){
 let calls=0,unexpected=false;
 const res=await translateWithQuality({...r,translate:async()=>{calls++;if(calls===1)return r.raw;unexpected=true;throw Error("Saved supplementary inference output is unavailable");}});
 const oldCalls=1+(r.retry?.segments|| (r.retry?.strategy==="source-variant"?1:0));
 rows.push({id:r.id,oldCalls,newCalls:calls,unexpected,oldOutput:expected.get(r.id),newOutput:res.text,unchanged:expected.get(r.id)===res.text,retainedWarnings:res.warnings});
}
const totals={rows:rows.length,oldCalls:rows.reduce((a,r)=>a+r.oldCalls,0),newCalls:rows.reduce((a,r)=>a+r.newCalls,0),unchanged:rows.filter(r=>r.unchanged).length,unexpected:rows.filter(r=>r.unexpected).length};
await writeFile(new URL("2026-12-21-v19-replay.json",qa),JSON.stringify({method:"Replay saved real Chrome raw outputs, not new inference. Counts old calls from recorded retries and new calls from instrumented pipeline.",totals,rows},null,2)+"\n");
console.log(totals);
if(totals.unexpected||totals.unchanged!==totals.rows)process.exitCode=1;
