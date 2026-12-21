import {comparableNumericTokens} from "./currency-quality.mjs?v=151";
export function numericFlags(source,output){
 const nums=comparableNumericTokens;
 const a=nums(source),b=nums(output),remaining=[...b],missing=[];
 for(const n of a){const i=remaining.indexOf(n);if(i<0)missing.push(n);else remaining.splice(i,1);}
 return {missing,extra:remaining}; // heuristic only; number words/formatting may differ
}
export async function runBenchmark({cases,modes,translate,isCurrent=()=>true,onRow=()=>{}}){
 const rows=[];
 for(const c of cases)for(const mode of modes){
 if(!isCurrent())return rows;
 let row={...c,mode,status:"error",output:"",ms:null,flags:null,review:"unreviewed"};
 try{const r=await translate(c,mode);if(!isCurrent())return rows;if(typeof r.text!=="string"||!r.text.trim())throw Error("빈 결과");row={...row,status:"ok",output:r.text,raw:r.raw,changes:r.changes,warnings:r.warnings,qualityVersion:r.version,pipelineVersion:r.pipelineVersion,retry:r.retry,ms:r.ms,flags:numericFlags(c.text,r.text)};}
 catch(e){if(!isCurrent())return rows;row.status=e.name==="NotSupportedError"?"unsupported":"error";row.error=String(e.message||e);}
 rows.push(row);onRow(row,rows.length);
 }
 return rows;
}


export function latencySummary(values){
 const ns=values.filter(x=>Number.isFinite(x)&&x>=0).sort((a,b)=>a-b);
 if(!ns.length)return null;
 const at=p=>Math.round(ns[Math.max(0,Math.ceil(ns.length*p)-1)]);
 return {mean:Math.round(ns.reduce((a,b)=>a+b,0)/ns.length),p50:at(.5),p95:at(.95),max:at(1)};
}
