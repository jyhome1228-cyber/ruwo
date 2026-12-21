// Conservative local repairs of observed mistranslations, not reference lookup.
// Refuse mixed/quoted/compound sentences, ambiguous contexts and repeated matches.
import {sameNumericValues} from "./numeric-quality.mjs?v=151";
const single=t=>!/[\n"“”‘’「」『』;；?!！？。]|\.(?!\d)/u.test(t.trim().replace(/[.。!?！？]+$/u,""));
const once=(t,re)=>[...t.matchAll(new RegExp(re.source,re.flags.replace(/g/g,"")+"g"))].length===1;
const office=/부장|팀장|과장|직원|회사|업무|결재|회의|사무실/u;
const passenger=/여객|승객|승차권|기차|버스|택시|항공권|승선권|훼리|페리|관광|客运|乘客|船票|车票|机票|旅客/u;
const rules=[
 {id:"office-outside",lang:"ko",gate:/외근\s*중/u,context:office,exclude:/실업|해고|퇴사|무직|퇴직|직장을\s*잃|외근\s*중(?:이\s*)?(?:아니|아닌|아닙|않)/u,wrong:/失业了|失业中/u,replacement:"正在外出办公",already:/外出|外勤|出差/u},
 {id:"office-outside-zh",lang:"zh-Hans",gate:/正在外出办公/u,context:/部长|经理|员工|公司|部门|审批|办公室/u,exclude:/上班|入职|出勤|到岗|不是|并非|没有|未在/u,wrong:/출근할\s*예정(?:이|이니)?/u,replacement:m=>m.endsWith("이니")?"외근 중이니":m.endsWith("이")?"외근 중이":"외근 중",already:/외근|외부\s*업무|밖에서\s*업무/u},
 // The phrase is a request for approval, not an arbitrary payment reference.
 {id:"approval-request",lang:"ko",gate:/결재(?:는|를|을)?[^,，。.!?\n]{0,35}(?:요청|신청)/u,context:office,exclude:/결제|지불|송금|대금|입금|납부|지급/u,wrong:/要求付款|申请付款|请求付款/u,replacement:m=>m==="申请付款"?"申请审批":"请求审批",already:/审批|批准|签批|核准/u},
 // Two explicit contrasting clauses: edit only the first, leave payment untouched.
 {id:"approval-payment-contrast",lang:"ko",gate:/^결재(?:는|가)?\s*(?:완료됐|완료되었|완료했|끝났)(?:지만|으나)\s*아직\s*결제(?:하지\s*않|하지\s*못|를\s*하지\s*않)/u,wrong:/^(?:付款|支付|结算)(?=\s*(?:已经|已|完成)[^，,]{0,12}[，,]\s*(?:但|不过|但是)[^。]{0,25}(?:未|没有)[^。]{0,10}(?:付款|支付|结算))/u,replacement:"审批",already:/审批|批准|核准/u},
 {id:"cargo-freight",lang:"ko",gate:/운임/u,context:/선박|출항|선적|화물|컨테이너|해상\s*운송/u,exclude:passenger,wrong:/票价/u,replacement:"运费",already:/运费|运输费|货运费/u},
 {id:"container-entry",lang:"zh-Hans",gate:/集装箱进场截止日期/u,exclude:/市场|入市|交易所/u,wrong:/시장\s*입장\s*기간/u,replacement:"컨테이너 반입 마감일",already:/컨테이너/u},
 {id:"container-entry-followup",lang:"zh-Hans",gate:/集装箱进场截止(?:日期|时间)[^。]{0,50}逾期无法进场/u,exclude:/市场|入市|交易所/u,wrong:/시장에\s*진입할\s*수\s*없습니다/u,replacement:"반입할 수 없습니다"},
 {id:"exchange-item",lang:"ko",gate:/교환품/u,context:/반송|반품|발송|배송|상품|제품/u,exclude:/거래소|주식|증권|가상자산|코인/u,wrong:/发送交易所|寄出交易所/u,replacement:m=>m.replace("交易所","换货商品"),already:/换货商品|换货产品|更换的商品/u}
];
export function repairBusinessV22({text,source,output}){
 let out=output;const changes=[];
 if(!single(text)||!single(output))return {text:out,changes};
 for(const r of rules){
  if(source!==r.lang||!once(text,r.gate)||r.context&&!r.context.test(text)||r.exclude?.test(text)||r.already?.test(out)||!once(out,r.wrong))continue;
  const next=out.replace(r.wrong,r.replacement);
  if(next!==out&&sameNumericValues(out,next)){out=next;changes.push("v22-"+r.id);}
 }
 // Remove an exact duplicated leading date only when it matches both the source
 // deadline and the immediately repeated deadline. Source numeric values must match.
 if(source==="zh-Hans"&&changes.includes("v22-container-entry")){
  const date=text.match(/^集装箱进场截止日期为(\d{1,2})月(\d{1,2})日[，,]/u);
  if(date){const [,month,day]=date;
   const dupe=new RegExp("^"+month+"월\\s*"+day+"일\\s+(?=컨테이너 반입 마감일은\\s*"+month+"월\\s*"+day+"일)","u");
   const next=out.replace(dupe,"");
   if(next!==out&&sameNumericValues(text,next)){out=next;changes.push("v22-duplicate-deadline-date");}
  }
 }
 // Restore a missing duplicate-charge qualifier only in an explicit currency/amount
 // deduction with identical unique amount; no insertion into other charge clauses.
 if(source==="ko"&&!/중복\s*청구.{0,12}아닌|중복\s*청구.{0,12}아니|중복\s*청구.{0,12}않|중복\s*청구.{0,12}없/u.test(text)&&!/重复|双重|两次|多收|多计/u.test(out)){
  const matches=[...text.matchAll(/중복\s*청구된\s+(\d+(?:\.\d+)?)\s*위안(?:을|를)\s*차감/gu)];
  if(matches.length===1&&sameNumericValues(text,out)){
   const amount=matches[0][1].replace(/\./g,"\\.");
   const pat=new RegExp("(扣除|扣减|减去)(\\s*)("+amount+"\\s*元)(?![\\d.])","u");
   if(once(out,pat)){const next=out.replace(pat,"$1$2重复收取的$3");if(sameNumericValues(out,next)){out=next;changes.push("v22-duplicate-charge");}}
  }
 }
 return {text:out,changes};
}

// Residual meaning risks are still flagged even if one local repair succeeded.
export function businessRepairWarningsV22({text,source,output}){
 const warnings=[];
 if(!single(text)||!single(output))return warnings;
 if(source==="zh-Hans"&&/部长/u.test(text)&&/审批|申请|外出办公|部门/u.test(text)&&/장관/u.test(output)&&!/국무|정부|외교|국방|교육부|财政部|外交部|国防部|政府/u.test(text))warnings.push("직책 확인: 部长(부장·장관)");
 if(source==="ko"&&/부장/u.test(text)&&/经理/u.test(output)&&!/部长|部门经理|部门负责人/u.test(output))warnings.push("직책 확인: 부장");
 if(source==="ko"&&/출항/u.test(text)&&/선박|항구|화물|컨테이너/u.test(text)&&!/离港|出港|启航|起航|开船|开航|船期|驶出港口/u.test(output))warnings.push("물류 의미 확인: 출항");
 return warnings;
}
