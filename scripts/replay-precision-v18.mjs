import {readFile,writeFile} from "node:fs/promises";
import {correctProductSubset,precisionWarnings} from "../js/engine/precision-v18.mjs";
const qa=new URL("../docs/qa/",import.meta.url);
const files=["2026-12-21-v16-live.json","2026-12-21-v17-hymt-smoke.json"];
const datasets=[];
for(const file of files){
 const {rows}=JSON.parse(await readFile(new URL(file,qa),"utf8"));
 const results=rows.filter(r=>r.status==="ok").map(r=>{
  const r18=correctProductSubset(r);
  return {id:r.id,mode:r.mode,source:r.source,text:r.text,before:r.output,after:r18.text,changes:r18.changes,warnings:precisionWarnings({...r,output:r18.text})};
 });
 datasets.push({file,executedPreviously:rows.length,replayed:results.length,changed:results.filter(r=>r.changes.length).length,flagged:results.filter(r=>r.warnings.length).length,rows:results});
}
await writeFile(new URL("2026-12-21-v18-replay.json",qa),JSON.stringify({method:"Replay previous actual model outputs; no model inference",datasets},null,2)+"\n");
console.log(datasets.map(({file,replayed,changed,flagged})=>({file,replayed,changed,flagged})));
