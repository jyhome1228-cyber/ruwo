// Source-gated, conservative post-editing. No reference translations at runtime.
import {applyContextRules,contextWarnings} from "./context-quality.mjs?v=151";
import {semanticQuality} from "./semantic-quality.mjs?v=151";
import {relationQuality} from "./relation-quality.mjs?v=151";
import {termQuality} from "./term-quality.mjs?v=151";
import {sameNumericValues} from "./numeric-quality.mjs?v=151";
import {registerQuality} from "./register-quality.mjs?v=151";
import {intentQuality,intentWarnings} from "./intent-quality.mjs?v=151";
import {currencyQuality} from "./currency-quality.mjs?v=151";
import {alignedQuality} from "./aligned-quality.mjs?v=151";
export const QUALITY_VERSION="ruwo-quality-14";
const rules=[
 ["packing-ko", "ko", /포장\s*명세서/, /包装声明/g, "装箱单"],
 ["freight-ko", "ko", /운임[^.!?。！？\n]*관세|관세[^.!?。！？\n]*운임/, /票价/g, "运费"],
 ["attachment-ko", "ko", /첨부\s*파일.*다시\s*보내/s, /把它寄回去/g, "重新发送"],
 ["delivery-zh", "zh-Hans", /交货安排/, /배송 준비가/g, "납품 일정이"],
 ["delivery-zh-object", "zh-Hans", /交货安排/, /배송 준비를/g, "납품 일정을"],
 ["packing-zh", "zh-Hans", /装箱单/, /포장 목록을/g, "포장명세서를"],
 ["packing-zh-subject", "zh-Hans", /装箱单/, /포장 목록이/g, "포장명세서가"],
 ["invoice-zh", "zh-Hans", /商业发票/, /상업 인보이스와/g, "상업송장과"],
 ["invoice-zh-object", "zh-Hans", /商业发票/, /상업 인보이스를/g, "상업송장을"],
 ["timely-zh", "zh-Hans", /及时告诉/, /시간에 알려/g, "제때 알려"],
 ["attachment-zh", "zh-Hans", /附件.*重新发送/s, /다시 보내는 데 문제가 있습니까/g, "다시 보내 주실 수 있습니까"]
];
const sameNumbers=sameNumericValues;
export function improveTranslation({text,source,raw}){
 if(typeof text!=="string"||typeof raw!=="string"||!raw.trim())throw new TypeError("invalid translation");
 let output=raw;const changes=[],warnings=[];
 for(const [id,lang,context,pattern,replacement] of rules){
  if(source!==lang||!context.test(text))continue;
  if(/[。！？!?\n“”‘’「」『』"]|\.(?!\d)/u.test(text.trim().replace(/[。！？.!?]+$/u,"")))continue;
  // Mixed contexts can make a global replacement unsafe.
  if(id==="freight-ko"&&/기차|버스|승차권|항공권|여객|택시/.test(text))continue;
  if((output.match(pattern)||[]).length!==1)continue;
  const next=output.replace(pattern,replacement);
  if(next!==output&&sameNumbers(output,next)){output=next;changes.push(id);}
 }
 // Only replace score units when the source explicitly describes a clock-time change.
 if(source==="zh-Hans"&&/时间/.test(text)&&! /比分|得分|评分|成绩/.test(text)){
  const match=text.match(/(?:由|从)\s*(\d{1,2})\s*点\s*(?:改为|变为|到)\s*(\d{1,2})\s*点/);
  if(match&&Number(match[1])<24&&Number(match[2])<24){
   const [a,b]=match.slice(1);const re=new RegExp(a+"점에서\\s*"+b+"점으로");
   const next=output.replace(re,a+"시에서 "+b+"시로");
   if(next!==output){output=next;changes.push("clock-change");}
  }
 }
 const intent=intentQuality({text,source,output});
 if(sameNumbers(output,intent.text)){output=intent.text;changes.push(...intent.changes);}
 const semantic=semanticQuality({text,source,output});
 if(sameNumbers(output,semantic.text)){output=semantic.text;changes.push(...semantic.changes);warnings.push(...semantic.warnings.filter(w=>w!=="부정·대조 관계 확인"));}
 const terms=termQuality({text,source,output});
 if(sameNumbers(output,terms.text)){output=terms.text;changes.push(...terms.changes);warnings.push(...terms.warnings);}
 const currency=currencyQuality({text,source,output});
 output=currency.text;changes.push(...currency.changes);warnings.push(...currency.warnings);
 if(!sameNumbers(text,output)&&!currency.numericEquivalent)warnings.push("숫자 또는 표기 차이 확인");
 if(source==="ko"){
  if(/조금/.test(text)&&!/一点|少量|稍微|一些|稍许|少许|一会|片刻|稍等/.test(output))warnings.push("정도·수량 표현 확인");
  if(/계약금/.test(text)&&/首付/.test(output))warnings.push("계약금 용어 확인");
  if(/선적/.test(text)&&/发货/.test(output))warnings.push("선적과 발송 구분 확인");
  if(/회신/.test(text)&&!/回复|答复|回信/.test(output))warnings.push("회신 요청 보존 확인");
 }else if(source==="zh-Hans"){
  if(/定金/.test(text)&&/보증금/.test(output))warnings.push("계약금 용어 확인");
 }
 const contextual=applyContextRules({text,source,output});
 if(sameNumbers(output,contextual.text)){output=contextual.text;changes.push(...contextual.changes);}
 const relation=relationQuality({text,source,output});
 if(sameNumbers(output,relation.text)){output=relation.text;changes.push(...relation.changes);warnings.push(...relation.warnings);}
 const aligned=alignedQuality({text,source,output});
 if(sameNumbers(output,aligned.text)){output=aligned.text;changes.push(...aligned.changes);}
 const register=registerQuality({text,source,output});
 if(sameNumbers(output,register.text)){output=register.text;changes.push(...register.changes);}
 warnings.push(...contextWarnings({text,source,output}),...intentWarnings({text,source,output}));
 return {text:output,raw,changes,warnings:[...new Set(warnings)],version:QUALITY_VERSION};
}

