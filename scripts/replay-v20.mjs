import {readFile,writeFile} from "node:fs/promises";
import {contextWarningsV20} from "../js/engine/context-v20.mjs";
import {translateWithQuality} from "../js/engine/translation-pipeline.mjs";
import {PRACTICAL_CASES} from "../data/practical-cases.mjs";
import {HOLDOUT_V17} from "../data/holdout-v17.mjs";
const qa=new URL("../docs/qa/",import.meta.url);
const names=["2026-12-21-v16-live.json","2026-12-21-v17-hymt-smoke.json","2026-12-21-v18-hymt-glossary-smoke.json","2026-12-21-v19-hymt-sample.json"];
const datasets=[];
for(const file of names){
 const {rows}=JSON.parse(await readFile(new URL(file,qa),"utf8"));
 const records=rows.filter(r=>r.status==="ok").map(r=>({id:r.id,mode:r.mode,source:r.source,text:r.text,output:r.output,warnings:contextWarningsV20(r)}));
 datasets.push({file,replayed:records.length,flagged:records.filter(r=>r.warnings.length).length,records});
}
const prior=JSON.parse(await readFile(new URL("2026-12-21-v19-replay.json",qa),"utf8")).rows;
const chrome=JSON.parse(await readFile(new URL(names[0],qa),"utf8")).rows.filter(r=>r.mode==="chrome"&&r.status==="ok");
let unchanged=0,calls=0;
for(const r of chrome){const q=await translateWithQuality({...r,translate:async()=>{calls++;return r.raw;}});if(q.text===prior.find(p=>p.id===r.id)?.newOutput)unchanged++;}
const totals={replayed:datasets.reduce((n,d)=>n+d.replayed,0),flagged:datasets.reduce((n,d)=>n+d.flagged,0),publicUnchanged:unchanged,publicRows:chrome.length,publicCalls:calls};
const references=[...PRACTICAL_CASES,...HOLDOUT_V17].map(r=>({id:r.id,warnings:contextWarningsV20({...r,output:r.reference})}));
const referenceCalibration={rows:references.length,flagged:references.filter(r=>r.warnings.length).length,method:"Reference expressions used for rule tuning; not model outputs or independent accuracy test.",references};
await writeFile(new URL("2026-12-21-v20-replay.json",qa),JSON.stringify({method:"Replay existing actual outputs; not additional inference.",totals,datasets,referenceCalibration},null,2)+"\n");
console.log(totals,{referenceRows:referenceCalibration.rows,referenceFlagged:referenceCalibration.flagged});if(unchanged!==chrome.length||calls!==chrome.length)process.exitCode=1;
