import {splitSentences} from "./sentence-translation.mjs?v=151";
import {improveTranslation} from "./quality.mjs?v=151";
import {numericFlags} from "./benchmark.mjs?v=151";
const q=t=>(t.match(/[?？]/gu)||[]).length;
const norm=t=>t.normalize("NFKC").replace(/\s+/gu,"").replace(/[。.!！?？]+$/u,"");
const complete=t=>/[。.!！?？]$/u.test(t.trim());
const dependent=/^(?:그리고|그러나|하지만|그래서|따라서|그런데|그것|이것|저것|또한|그는|그녀는|因此|但是|然后|而且|不过|所以|另外|然而|这|那|它|他|她)/u;
export async function segmentedNative({text,source,target,signal,translate}){
 const parts=splitSentences(text,source),outputs=[];
 for(const part of parts){
  if(signal?.aborted)throw new DOMException("취소됨","AbortError");
  const raw=await translate({text:part,source,target,signal});
  if(signal?.aborted)throw new DOMException("취소됨","AbortError");
  if(typeof raw!=="string"||!raw.trim())throw Error("빈 번역 결과");
  outputs.push(improveTranslation({text:part,source,raw}));
 }
 return {text:outputs.map(x=>x.text.trim()).join(target==="ko"?" ":""),parts,outputs};
}
// Strict structural repair: exactly one missing question, not a general semantic validator.
export function canAttemptQuestionRecovery({text,source,target,base,parts,warnings}){
 if(warnings.length!==1||warnings[0]!=="질문 문장 누락 또는 문장부호 확인")return false;
 if(parts.length<2||parts.length>4||/[“”"'「」『』\n]/u.test(text))return false;
 if(parts.map(x=>x.replace(/\s/gu,"")).join("")!==text.replace(/\s/gu,""))return false;
 if(parts.some((p,i)=>!complete(p)||i>0&&dependent.test(p.trim())))return false;
 const old=splitSentences(base,target);
 return old.length===parts.length-1&&q(text)===q(base)+1;
}
export function verifiedQuestionRecovery({text,source,target,base,parts,outputs,candidate,warnings,candidateWarnings}){
 if(!canAttemptQuestionRecovery({text,source,target,base,parts,warnings})||candidateWarnings.length||parts.length!==outputs.length)return false;
 if(parts.some((p,i)=>!complete(outputs[i].text)||q(p)!==q(outputs[i].text)||!(target==="ko"?/[가-힣]/u:/[\p{Script=Han}]/u).test(outputs[i].text)))return false;
 const old=splitSentences(base,target),next=outputs.map(x=>x.text);
 if(q(text)!==q(candidate))return false;
 const flags=numericFlags(text,candidate);if(flags.missing.length||flags.extra.length)return false;
 // Every original sentence must remain identical; exactly one question may be inserted.
 const matches=next.flatMap((p,i)=>q(p)===1&&next.filter((_,j)=>j!==i).every((x,j)=>norm(x)===norm(old[j]))?[i]:[]);
 return matches.length===1;
}
