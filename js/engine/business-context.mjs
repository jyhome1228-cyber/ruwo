// Source-side disambiguation candidate. Never auto-adopt; no reference lookup.
// Rules are deliberately bounded to clear business contexts; no facts are added.
const businessKo=/부장|팀장|회사|사무실|업무|회의|요청|승인|서류|주문|공급|선박|운송|화물|대금|제품|상품|반품|배송/u;
const businessZh=/部门|经理|部长|公司|办公室|公务|会议|申请|审批|订单|货物|船舶|运费|货款|商品|发货|退货/u;
const rewrites=[
 {id:'outside-office',source:'ko',pattern:/외근\s*중/u,replacement:'회사 밖에서 업무를 보는 중',context:businessKo},
 {id:'approval-not-payment',source:'ko',pattern:/결재(?=\s*(?:는|를|가|도|만|을|요청|받|완료|절차|신청|승인|$))/u,replacement:'업무 승인 절차',context:businessKo},
 {id:'cargo-freight',source:'ko',pattern:/운임/u,replacement:'화물 운송 요금',context:/선박|화물|컨테이너|선적|출항/u,exclude:/기차|버스|택시|여객|승차권|항공권|운송\s*요금/u},
 {id:'exchange-item',source:'ko',pattern:/교환품/u,replacement:'교환용 제품',context:/반송|반품|발송|불량|상품|제품/u},
 {id:'duplicate-charge',source:'ko',pattern:/중복\s*청구/u,replacement:'이중으로 청구',context:/금액|비용|대금|차감|청구서|결제/u},
 {id:'outside-office-zh',source:'zh-Hans',pattern:/正在外出办公/u,replacement:'正在办公室外处理公务',context:businessZh},
 {id:'container-entry',source:'zh-Hans',pattern:/集装箱进场/u,replacement:'集装箱进入场地',context:/截止|日期|码头|船|货物|逾期/u},
 {id:'freight-zh',source:'zh-Hans',pattern:/运费/u,replacement:'货物运输费用',context:/货物|船舶|集装箱|装船|离港/u,exclude:/客运|车票|机票|运输费用/u}
];
const unsafeText=/[\n“”‘’「」『』"']/u;
export function contextualSource({text,source}){
 if(unsafeText.test(text))return {text,changes:[]};
 let out=text;const changes=[];
 for(const r of rewrites){if(r.source!==source||!r.context.test(text)||r.exclude?.test(text)||!r.pattern.test(out))continue;
  const count=[...out.matchAll(new RegExp(r.pattern.source,'gu'))].length;if(count!==1)continue;
  out=out.replace(r.pattern,r.replacement);changes.push(r.id);
 }
 return Array.from(out).length<=200?{text:out,changes}:{text,changes:[]};
}
export async function contextCandidate({text,source,target,signal,translate}){
 const variant=contextualSource({text,source});
 if(signal?.aborted)throw new DOMException('취소됨','AbortError');
 const raw=await translate({text:variant.text,source,target,signal});
 if(signal?.aborted)throw new DOMException('취소됨','AbortError');
 return {text:raw,raw,changes:variant.changes,warnings:[variant.changes.length?'실험 후보: 원문 표현 명확화, 의미 별도 검수 필요':'실험: 명확화 대상 없음'],retry:{strategy:'context-source',sourceVariant:variant.text,decision:'manual-only'}};
}
// These are warning-only checks, not corrections or a confidence score.
const guards=[
 ['ko',/외근/u,businessKo,/外出|外勤|在外|外面|外部|出差/u,'외근 의미'],
 ['ko',/결재/u,businessKo,/审批|批准|核准|审核|签批|签核|授权/u,'결재(승인)와 결제(지불) 구분'],
 ['ko',/운임/u,/선박|화물|컨테이너|선적|출항/u,/运费|运输费|海运费|货运费/u,'화물 운임'],
 ['ko',/중복\s*청구/u,/금액|비용|대금|차감|청구서|결제/u,/重复|两次|双重|多收|多计/u,'중복 청구'],
 ['ko',/교환품/u,/반송|반품|발송|불량|상품|제품/u,/换货|更换|替换|置换/u,'교환용 제품'],
 ['ko',/소급\s*적용/u,/계약|법|규정|변경|조항/u,/追溯|溯及/u,'소급 적용'],
 ['zh-Hans',/外出办公/u,businessZh,/외근|외부|밖|외출|출장/u,'외근 의미'],
 ['zh-Hans',/集装箱进场/u,/截止|日期|码头|船|货物|逾期/u,/컨테이너/u,'컨테이너 반입'],
 ['zh-Hans',/运费/u,/货物|船舶|集装箱|装船|离港/u,/운임|운송비|운송료|운송\s*비용|해상\s*운송|해상\s*운임/u,'화물 운임'],
 ['zh-Hans',/尾款到账/u,/付款|确认|发货|合同|订单/u,/입금|수금|입금액|이체|송금|대금\s*수령/u,'잔금 입금']
];
export function businessWarnings({text,source,output}){
 if(unsafeText.test(text))return [];
 return guards.filter(([lang,term,context,accepted])=>lang===source&&term.test(text)&&context.test(text)&&!accepted.test(output)).map(([, , , , label])=>'실무 의미 보존 확인: '+label);
}
