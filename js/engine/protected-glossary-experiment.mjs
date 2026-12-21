// Experimental only: protect unambiguous domain phrases through neural translation.
// No production imports, no reference translation lookup, no automatic adoption.
const glossary=[
 ["외근","外出办公"],["결재","审批"],["회의록","会议纪要"],["담당자","负责人"],
 ["최소 주문 수량","最低起订量"],["양산","量产"],["시제품","试制品"],["발주서","采购订单"],
 ["포장재","包装材料"],["금형비","模具费"],["납품 기한","交付期限"],["견적서","报价单"],
 ["컨테이너 반입","集装箱进场"],["선박 출항","船舶离港"],["수입신고","进口申报"],["통관","清关"],
 ["수하인","收货人"],["총중량","毛重"],["순중량","净重"],["선적","装船"],["출고","发货"],
 ["송금 수수료","汇款手续费"],["송금인","汇款人"],["수취인","收款人"],["선급금","预付款"],
 ["잔금","尾款"],["입금 확인","到账确认"],["중복 청구","重复收取"],["교환품","换货商品"],
 ["불량 원인","不良原因"],["재검사","复检"],["불가항력","不可抗力"],["소급 적용","追溯适用"],
 ["계약 해지","解除合同"],["영업일","工作日"],["납기","交期"]
];
const escapeRe=s=>s.replace(/[.*+?^$${}()|[\]\\]/g,"\\$&");
export function protectTerms(text,source){
 const left=source==="ko"?0:1,right=1-left,entries=glossary.slice().sort((a,b)=>b[left].length-a[left].length);
 const terms=new Map(entries.map(x=>[x[left],x[right]]));
 // Reject non-business meanings of highly polysemous terms.
 if(source==="ko"&&!/업무|회사|부장|대리|공급|납품|선박|화물|운임|선적|출고|주문|계약|대금|송금|상품|제품|거래|품질|검사|견적|회의|금액|정산|비용|수량/u.test(text))return {text,items:[]};
 if(source==="zh-Hans"&&!/办公|公司|经理|部长|供货|交货|交付|船舶|货物|运费|装船|发货|订单|合同|货款|汇款|商品|产品|客户|质量|检验|报价|会议|金额|费用|数量/u.test(text))return {text,items:[]};
 if(/ZXQ[A-Z]+QXZ/i.test(text))return {text,items:[]};
 const re=new RegExp(entries.map(x=>escapeRe(x[left])).join("|"),"gu"),items=[];
 const replaced=text.replace(re,m=>{
   if(items.length>=12)return m;
   // 양산시 denotes a locality, not mass production.
   if(m==="양산"&&text.includes("양산시"))return m;
   const marker="ZXQ"+String.fromCharCode(65+items.length)+"QXZ";
   items.push({marker,source:m,target:terms.get(m)});return marker;
 });
 return {text:replaced,items};
}
export function restoreTerms(output,items){
 let restored=output;
 for(const item of items){
   const re=new RegExp(item.marker,"gi"),hits=restored.match(re)||[];
   if(hits.length!==1)return null;
   restored=restored.replace(re,item.target);
 }
 if(/ZXQ[A-Z]+QXZ/i.test(restored))return null;
 return restored;
}
export async function protectedGlossaryCandidate({text,source,translate,signal}){
 const p=protectTerms(text,source);
 if(!p.items.length)return {text:await translate(text,signal),changes:[],warnings:["실험: 보호 대상 없음"]};
 const raw=await translate(p.text,signal),out=restoreTerms(raw,p.items);
 if(out===null)return {text:await translate(text,signal),raw,changes:[],warnings:["실험: 보호 토큰 손실로 원본 복귀"]};
 return {text:out,raw,changes:p.items.map(x=>x.source+" → "+x.target),warnings:["실험 후보: 문맥 및 문법 별도 검수 필요"]};
}
