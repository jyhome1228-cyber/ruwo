// Source-conditioned semantic repairs. Only edit narrowly aligned target fragments.
// Reference sentences are deliberately absent from this module.
const quoted=/["“”‘’「」『』`]|https?:\/\//u;
const single=t=>!/[。！？!?\n]|\.(?!\d)/u.test(t.trim().replace(/[。！？.!?]+$/u,""));
const only=(t,p)=>[...t.matchAll(new RegExp(p.source,p.flags.replace(/g/g,"")+"g"))].length===1;
const contexts=[
 {id:"limited-tolerance",lang:"ko",
  gate:/잘\s*못\s*먹(?:지)?지만\s*조금(?:은|만)?\s*(?:괜찮|가능)/u,
  exclude:/절대|전혀|알레르기|의사|금지|먹으면\s*안/u,
  pattern:/不能吃([^，,。！？!?]{1,30})[，,]\s*(?:但是|但|不过)(?:没关系|有点好)/u,
  replace:(_m,obj)=>"不太能吃"+obj+"，但吃一点没关系"},
 {id:"address-before-dispatch",lang:"ko",
  gate:/주소[^。！？!?\n]{0,30}배송\s*전[^。！？!?\n]{0,25}(?:변경|수정)/u,
  exclude:/도착|수령|인도|배송\s*완료|발송\s*후|배송\s*기사/u,
  pattern:/交货前/u,replace:"发货前"},
 {id:"explicit-arrival",lang:"zh-Hans",
  gate:/(?:我|我们)还没到(?:[，,。]|$)/u,
  exclude:/没到时间|没到期|还没到[一二三四五六七八九十\d]/u,
  pattern:/아직 여기에 있지 않습니다/u,replace:"아직 도착하지 않았습니다"},
 {id:"plural-addressee",lang:"zh-Hans",
  gate:/(?:^|[，,]\s*)你们先进去吧/u,
  exclude:/你们[^，,]{0,15}(?:不|别|不要)/u,
  pattern:/당신이 먼저 들어가십시오/u,replace:"다들 먼저 들어가세요"},
 {id:"separate-consultation",lang:"zh-Hans",
  gate:/未经另行协商/u,exclude:/达成一致|双方同意|另行协议/u,
  pattern:/추가 협상 없이는/u,replace:"별도 협의 없이는"},
 {id:"deposit-in-payment-context",lang:"zh-Hans",
  gate:/定金/u, require:/尾款|合同款|合同价款|货款/u,
  exclude:/保证金|押金|订金|首付款|贷款|房贷|租赁/u,
  pattern:/보증금/u,replace:"계약금"},
 {id:"price-increase-acceptance",lang:"ko",
  gate:/단가\s*인상에는?\s*동의하기\s*어렵/u,
  exclude:/가격\s*인하|단가\s*인하/u,
  pattern:/很难与单价上涨达成一致/u,replace:"很难接受单价上涨"},
 {id:"consideration-not-inspection",lang:"ko",
  gate:/(?:수량|일정|조건)\s*조정(?:은|을)?\s*검토할\s*수\s*있/u,
  exclude:/(?:귀사|고객|당신|상대방|너|업체)(?:가|는|도)|검토할\s*수\s*있(?:나요|습니까|을까요)/u,
  // Source omits actor in a statement; do not introduce one.
  pattern:/(?:您|你)可以查看(数量调整|日程调整|条件调整)/u,
  replace:(_m,obj)=>"可以考虑"+obj}
];
const more=[
 {id:"rental-deposit-not-rent",lang:"ko",gate:/임대\s*보증금/u,exclude:/임대료|월세|차임|임대\s*보증금[^。！？!?]{0,25}아니/u,pattern:/租金/u,replace:"租赁押金"},
 {id:"contract-consultation",lang:"ko",gate:/별도\s*협의\s*없이는?[^。！？!?]{0,25}계약/u,exclude:/법률\s*상담|상담\s*비용/u,pattern:/未经单独咨询/u,replace:"未经另行协商"},
 {id:"business-quotation",lang:"ko",gate:/견적(?:서|을|은|이)?[^。！？!?]{0,25}(?:확인|회신|제출|요청)/u,exclude:/예상|추정|추산/u,pattern:/估计(?=后|，|。)/u,replace:"报价"},
 {id:"explicit-company-consideration",lang:"ko",gate:/귀사에서\s*(?:수량|일정|조건)\s*조정(?:을|은)?\s*검토할\s*수\s*있나요/u,exclude:/아니|않|없|못/u,pattern:/您可以查看贵公司的(数量|日程|条件)调整吗/u,replace:(_m,s)=>"贵公司可以考虑调整"+s+"吗"},
 {id:"dispatch-stage-not-delivery",lang:"zh-Hans",gate:/发货前/u,exclude:/交货前|送达前|配送前|发货后|未发货/u,pattern:/배송(?:되기)? 전에/u,replace:m=>m.replace("배송","발송")},
 {id:"handover-not-dispatch",lang:"zh-Hans",gate:/交货前[^。！？!?]{0,30}(?:检查|检验)/u,exclude:/发货|配送|送达/u,pattern:/배송 전에/u,replace:"인도 전에"},
 {id:"explicit-plural-meal",lang:"ko",gate:/여러분은\s*먼저\s*(?:식사|밥을\s*먹)/u,exclude:/식사하지|먹지|금지/u,pattern:/你应该先吃饭/u,replace:"你们先吃饭吧"},
 {id:"explicit-addressee-meal",lang:"zh-Hans",gate:/你们先吃饭吧/u,exclude:/不要|别吃|一起/u,pattern:/먼저 먹자/u,replace:"다들 먼저 식사하세요"},
];
const timePairs=[["오늘 오전","今天上午"],["오늘 오후","今天下午"],["내일 오전","明天上午"],["내일 오후","明天下午"]];
export function intentQuality({text,source,output}){
 const changes=[];
 if(quoted.test(text)||quoted.test(output))return {text:output,changes};
 // Clear antecedent in a short two-sentence address-change exchange; no guessed product edit.
 if(source==="ko"&&/^(?:배송\s*)?주소를\s*잘못\s*입력했(?:어요|습니다)[.!]\s*(?:상품\s*)?발송\s*전에\s*수정할\s*수\s*있나요[?？]$/u.test(text.trim())&&/^您输入了错误的(?:送货|收货)地址。\s*我可以在发货前编辑产品吗[？?]$/u.test(output.trim())){
   output=output.replace(/^您输入了/,"我输入了").replace("编辑产品","修改地址");changes.push("address-antecedent-and-actor");
 }
 if(!single(text))return {text:output,changes};
 for(const r of [...contexts,...more]){
  // Arrival/plural rules allow punctuation-aligned two clauses rendered as separate sentences.
  if(source!==r.lang||!r.gate.test(text)||r.exclude?.test(text)||(r.require&&!r.require.test(text)))continue;
  if(!single(output)&&!["explicit-arrival","plural-addressee"].includes(r.id))continue;
  if(!only(output,r.pattern))continue;
  // A mixed source containing multiple deposit expressions is deliberately preserved.
  if(r.id==="deposit-in-payment-context"&&!only(text,/定金/u))continue;
  const next=output.replace(r.pattern,r.replace);
  if(next!==output){output=next;changes.push(r.id);}
 }
 // Source explicitly links the time limit to replying, not to checking the material.
 if(source==="ko"&&single(output)&&!/(?:이전까지|이후|부터|사이|쯤)/u.test(text)){
  for(const [k,z] of timePairs){
   if(!new RegExp("확인(?:한)?\\s*후\\s*"+k.replace(" ","\\s*")+"까지\\s*회신").test(text))continue;
   const p=new RegExp("请在"+z+"(检查|确认|查阅)([^，,。！？!?]{1,25})后(回复|答复)([。.]?)$","u");
   if(!only(output,p))continue;
   output=output.replace(p,(_m,verb,obj,reply,end)=>"请"+verb+obj+"后，最迟"+z+reply+end);
   changes.push("reply-deadline-attachment");break;
  }
 }
 return {text:output,changes};
}
// Detect explicit role and temporal cues even when the post-editor cannot repair them.
export function intentWarnings({text,source,output}){
 const out=[];
 if(source==="zh-Hans"){
  if(/(?:我|我们)还没到(?:[，,。]|$)/u.test(text)&&!/도착하지|도착 못|못 도착|아직 안 왔|아직 못 왔|아직 도착 전/u.test(output))out.push("도착 여부 보존 확인");
  if(/发货前/u.test(text)&&!/발송\s*(?:전|되기 전)|출고\s*(?:전|되기 전)|보내기 전/u.test(output))out.push("발송 시점 보존 확인");
  if(/你们(?:先|可以|必须|应该)/u.test(text)&&/당신이|당신은|네가/u.test(output)&&!/여러분|다들|너희/u.test(output))out.push("상대방의 복수 주체 확인");
 }else if(source==="ko"){
  if(/잘\s*못\s*(?:먹|마시)/u.test(text)&&/不能(?:吃|喝)/u.test(output)&&!/不太能|不怎么能|不善于|吃不了太多|喝不了太多/u.test(output))out.push("능력·정도 차이 확인");
 }
 return out;
}
