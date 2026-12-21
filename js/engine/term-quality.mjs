import {TRADE_CONCEPTS} from "../../data/trade-concepts.mjs?v=151";
import {splitSentences} from "./sentence-translation.mjs?v=151";
const single=t=>!/[。！？!?\n“”‘’「」『』"']|\.(?!\d)/u.test(t.trim().replace(/[。！？.!?]+$/u,""));
const count=(t,re)=>[...t.matchAll(new RegExp(re.source,re.flags.replace(/g/g,"")+"g"))].length;
export function identifyTerms({text,source}){
 const lang=source==="ko"?"ko":source==="zh-Hans"?"zh":null;
 if(!lang)return [];
 return TRADE_CONCEPTS.filter(c=>c[lang].test(text)&&(!c[lang+"Context"]||c[lang+"Context"].test(text))&&!c[lang+"Exclude"]?.test(text));
}
function localTermQuality({text,source,output,allowed=null}){
 const changes=[],warnings=[];
 if(!single(text)||!single(output))return {text:output,changes,warnings};
 const lang=source==="ko"?"ko":"zh",target=lang==="ko"?"zh":"ko";
 for(const c of identifyTerms({text,source})){
  if(allowed&&!allowed.has(c.id))continue;
  if(count(text,c[lang])!==1)continue;
  const wrong=c[target+"Wrong"];
  const accepted=()=>c[target].test(output)||!!c[target+"Accept"]?.test(output);
  if(!accepted()&&wrong&&count(output,wrong)===1){
   output=output.replace(wrong,m=>c.id==="cargo-freight"&&target==="ko"?"운임"+({가:"이",를:"을",는:"은",와:"과",로:"으로"}[m.slice(3)]||m.slice(3)):c[target+"Term"]);changes.push("term-"+c.id);
  }
  if(!accepted())warnings.push("전문 용어 보존 확인: "+c[lang+"Term"]);
 }
 return {text:output,changes,warnings};
}


// Align complete sentences before applying the same source-gated glossary.
// Reject ambiguous alignment, quotation and mixed-context terms; no additional model calls.
export function termQuality({text,source,output}){
 if(single(text)&&single(output))return localTermQuality({text,source,output});
 const noChange={text:output,changes:[],warnings:[]};
 if(/["“”‘’「」『』'\n]/u.test(text+output))return noChange;
 const target=source==="ko"?"zh-Hans":"ko",lang=source==="ko"?"ko":"zh";
 const a=splitSentences(text,source),b=splitSentences(output,target);
 const complete=t=>/[。！？.!?]$/u.test(t.trim());
 const questions=t=>(t.match(/[?？]/gu)||[]).length;
 if(a.length<2||a.length!==b.length||a.length>10||a.join("")!==text||b.join("")!==output||a.some((p,i)=>!single(p)||!single(b[i])||!complete(p)||!complete(b[i])||questions(p)!==questions(b[i])))return noChange;
 const allowed=new Set(TRADE_CONCEPTS.filter(c=>count(text,c[lang])===1&&!c[lang+"Exclude"]?.test(text)).map(c=>c.id));
 const results=a.map((p,i)=>localTermQuality({text:p,source,output:b[i],allowed}));
 return {text:results.map(x=>x.text).join(""),changes:[...new Set(results.flatMap(x=>x.changes))],warnings:[...new Set(results.flatMap(x=>x.warnings))]};
}
