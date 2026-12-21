// A narrow evidence gate, not a semantic equivalence model.
const normalize=t=>t.normalize("NFKC").replace(/\s+/gu," ").trim();
const numbers=t=>t.normalize("NFKC").match(/\d+(?:[.,]\d+)*/gu)||[];
const identifiers=t=>t.normalize("NFKC").match(/\b(?:[A-Za-z]+[-_]?\d+[A-Za-z0-9_-]*|\d+[A-Za-z][A-Za-z0-9_-]*)\b/gu)||[];
const questions=t=>(t.match(/[?？]/gu)||[]).length;
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
export function evaluateCandidate({text,base,candidate,warnings,candidateWarnings}){
 const reasons=[];
 if(candidate===base)reasons.push("unchanged");
 if(!same(numbers(base),numbers(candidate)))reasons.push("number-order");
 if(!same(identifiers(base),identifiers(candidate)))reasons.push("identifier-change");
 if(questions(candidate)!==questions(text))reasons.push("question-count");
 if(candidateWarnings.length>=warnings.length||candidateWarnings.some(w=>!warnings.includes(w)))reasons.push("warnings-not-improved");
 return {eligible:reasons.length===0,reasons};
}
export function canAttemptWalkingInsertion({text,source,target,variant,base,warnings}){
 if(source!=="zh-Hans"||target!=="ko"||variant!=="walk-zh"||warnings.length!==1||warnings[0]!=="도보 이동 의미 확인")return false;
 // Only simple travel-duration questions with no quote, negation, or competing movement mode.
 if(!/^走到[^。！？!?\n，,；;]{1,30}(?:多久|多长时间)[？?]$/u.test(text.trim())||/不|没|未|无|别|乘|坐车|开车|跑步|骑|步行/.test(text))return false;
 return !/걸어서|도보로|걷는|걸어가/.test(normalize(base));
}
export function verifiedWalkingInsertion(request){
 const {base,candidate,candidateWarnings}=request;
 if(!canAttemptWalkingInsertion(request)||candidateWarnings.length)return false;
 const a=normalize(base),b=normalize(candidate);
 const pattern=/(까지|에) (걸어서|도보로|걸어가는 데|걸어가면) (?=얼마나|몇\s*분|몇\s*시간)/gu;
 const hits=[...b.matchAll(pattern)];
 return hits.length===1&&b.replace(pattern,"$1 ")===a;
}

