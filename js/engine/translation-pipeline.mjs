import {improveTranslation} from "./quality.mjs?v=151";
import {splitSentences} from "./sentence-translation.mjs?v=151";
import {sourceVariant} from "./source-normalization.mjs?v=151";
import {evaluateCandidate,verifiedWalkingInsertion,canAttemptWalkingInsertion} from "./candidate-selection.mjs?v=19";
import {verifiedQuestionRecovery,canAttemptQuestionRecovery} from "./segmented-native.mjs?v=19";
import {businessWarnings} from "./business-context.mjs?v=16";
import {precisionWarnings,correctProductSubset} from "./precision-v18.mjs?v=19";
import {contextWarningsV20} from "./context-v20.mjs?v=20";
import {repairBusinessV22,businessRepairWarningsV22} from "./business-repair-v22.mjs?v=22";
export const PIPELINE_VERSION="ruwo-pipeline-10";
const questions=t=>(t.match(/[?？]/g)||[]).length;
const quoted=t=>/["“”‘’「」『』]/u.test(t);
async function translateBaseline({text,source,target,signal,translate,onRetry=()=>{}}){
 const check=()=>{if(signal?.aborted)throw new DOMException("취소됨","AbortError");};
 const request={text,source,target,signal};
 check();const raw=await translate(request);check();
 const repaired=repairBusinessV22({text,source,output:raw});
 const quality=improveTranslation({text,source,raw:repaired.text});
 const base={...quality,raw,changes:[...repaired.changes,...quality.changes]};
 const missingQuestions=questions(text)>questions(base.text);
 const warnings=[...base.warnings,...(missingQuestions?["질문 문장 누락 또는 문장부호 확인"]:[])];
 const original={...base,warnings,pipelineVersion:PIPELINE_VERSION,retry:null};
 if(!warnings.length||quoted(text))return original;
 const variant=sourceVariant({text,source,warnings});
 if(variant){
  if(!canAttemptWalkingInsertion({text,source,target,variant:variant.id,base:base.text,warnings}))return original;
  const start=performance.now();
  try{
   onRetry();check();const altRaw=await translate({...request,text:variant.text});check();
   const alt=improveTranslation({text,source,raw:altRaw});
   const candidateWarnings=[...alt.warnings,...(questions(text)>questions(alt.text)?["질문 문장 누락 또는 문장부호 확인"]:[])];
   const evidence=evaluateCandidate({text,base:base.text,candidate:alt.text,warnings,candidateWarnings});
   const adopt=evidence.eligible&&verifiedWalkingInsertion({text,source,target,variant:variant.id,base:base.text,candidate:alt.text,warnings,candidateWarnings});
   return {...original,...(adopt?{text:alt.text,changes:[...base.changes,"verified-walking-insertion"],warnings:candidateWarnings}:{}),retry:{strategy:"source-variant",variant:variant.id,candidate:alt.text,...evidence,warnings:candidateWarnings,ms:performance.now()-start,decision:adopt?"adopt-verified-insertion":"retain-original"}};
  }catch(e){check();return {...original,retry:{strategy:"source-variant",decision:"retry-failed",error:String(e.message||e),ms:performance.now()-start}};}
 }
 const parts=splitSentences(text,source);
 // Do not split connected clauses, invent missing content, or make unbounded model calls.
 if(!canAttemptQuestionRecovery({text,source,target,base:base.text,parts,warnings}))return original;
 const start=performance.now();
 try{
 onRetry();const outputs=[];
 for(const part of parts){check();const r=await translate({...request,text:part});check();const q=improveTranslation({text:part,source,raw:r});outputs.push(q);}
 const candidate=outputs.map(x=>x.text.trim()).join(target==="ko"?" ":"");
 const candidateWarnings=[...new Set([...outputs.flatMap(x=>x.warnings),...improveTranslation({text,source,raw:candidate}).warnings,...(questions(text)>questions(candidate)?["질문 문장 누락 또는 문장부호 확인"]:[])])];
 const evidence=evaluateCandidate({text,base:base.text,candidate,warnings,candidateWarnings});
 const adopt=verifiedQuestionRecovery({text,source,target,base:base.text,parts,outputs,candidate,warnings,candidateWarnings});
 return {...original,...(adopt?{text:candidate,warnings:candidateWarnings,changes:[...base.changes,"verified-question-recovery"]}:{}),retry:{candidate,...evidence,warnings:[...new Set(candidateWarnings)],segments:parts.length,ms:performance.now()-start,decision:adopt?"adopt-verified-insertion":"retain-original"}};
 }catch(e){check();return {...original,retry:{decision:"retry-failed",error:String(e.message||e),ms:performance.now()-start}};}
}


export async function translateWithQuality(request){
 const result=await translateBaseline(request);
 const corrected=correctProductSubset({text:request.text,source:request.source,output:result.text});
 return {...result,text:corrected.text,changes:[...result.changes,...corrected.changes],warnings:[...new Set([...result.warnings,...businessWarnings({text:request.text,source:request.source,output:corrected.text}),...precisionWarnings({text:request.text,source:request.source,output:corrected.text}),...contextWarningsV20({text:request.text,source:request.source,output:corrected.text}),...businessRepairWarningsV22({text:request.text,source:request.source,output:corrected.text})])]};
}
