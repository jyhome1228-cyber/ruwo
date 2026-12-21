import {GLOSSARY_V18,glossaryHints} from "../../data/ruwo-glossary-v18.mjs?v=18";

// Warning only. Numeric equality alone cannot distinguish 500 pieces from 500 types.
const number=String.raw`(?<![\d.,-])([0-9]+(?:\.[0-9]+)?)\s*`;
const definitions=[
 {id:"pieces",label:"개수",ko:"개(?!월|국|사|년|조|인)",zh:"件|个|只|台|支|瓶|盒",koGate:/제품|상품|부품|수량|주문|불량|재고|납품/u,zhGate:/产品|商品|零件|数量|订单|不合格|库存|交货/u},
 {id:"types",label:"종류 수",ko:"종류|종|가지",zh:"种|类",koGate:/제품|상품|부품|종류|품목|색상/u,zhGate:/产品|商品|种类|品类|颜色|零件/u},
 {id:"kg",label:"kg",ko:"kg|킬로그램",zh:"kg|公斤|千克"},
 {id:"g",label:"g",ko:"g|그램",zh:"g|克"},
 {id:"ml",label:"mL",ko:"ml|밀리리터",zh:"ml|毫升"},
 {id:"l",label:"L",ko:"l|리터",zh:"l|升"},
 {id:"mm",label:"mm",ko:"mm|밀리미터",zh:"mm|毫米"},
 {id:"cm",label:"cm",ko:"cm|센티미터",zh:"cm|厘米"},
 {id:"percent",label:"%",ko:"%|퍼센트",zh:"%|百分比"},
 {id:"day",label:"날짜",ko:"일(?![가-힣])|일(?=까지|부터|이후|이전|에)",zh:"日|号",koGate:/\d+월|마감|일정|기한|납품|배송|반입|출항|도착/u,zhGate:/\d+月|截止|日期|时间|交货|发货|进场|离港|到达/u},
 {id:"hour",label:"시각",ko:"시(?!간|작|점|료|험|제품)",zh:"点钟|点|时",koGate:/오전|오후|새벽|아침|저녁|마감|시각/u,zhGate:/上午|下午|早上|晚上|凌晨|截止|中午/u},
];
// ASCII unit boundary prevents e.g. 'mL' from matching 'mLTest'; Korean suffixes remain valid.
function values(text,lang,d){
 const units=d[lang].replace(/\b(kg|g|ml|l|mm|cm)\b/g,"$1(?![A-Za-z])");
 return [...text.normalize("NFKC").matchAll(new RegExp(number+"(?:"+units+")","giu"))].map(m=>Number(m[1]));
}
export function precisionWarnings({text,source,output}){
 if(!["ko","zh-Hans"].includes(source)||typeof text!=="string"||typeof output!=="string")return [];
 const lang=source==="ko"?"ko":"zh",target=lang==="ko"?"zh":"ko",warnings=[];
 // Glossary warnings check concepts, not literal translations. No term substitution or automatic selection.
 for(const {id} of glossaryHints({text,source})){
  const c=GLOSSARY_V18.find(x=>x.id===id);
  if(c&&!c[target+"OK"].test(output))warnings.push("전문 용어 확인: "+c[lang+"Term"]);
 }
 for(const d of definitions){
  if(d[lang+"Gate"]&&!d[lang+"Gate"].test(text))continue;
  if(d.id==="pieces"&&/업체|회사|공장|국가|나라|지역|지점|매장|거래처|항목|서류|박스|세트|묶음|公司|工厂|国家|地区|门店|客户|项目|文件|套装/u.test(text))continue;
  const expected=values(text,lang,d),actual=values(output,target,d);
  if(!expected.length)continue;
  const counts=new Map();for(const n of actual)counts.set(n,(counts.get(n)||0)+1);
  if(expected.some(n=>{const k=counts.get(n)||0;counts.set(n,k-1);return k<=0;}))warnings.push("수량·단위 연결 확인: "+d.label);
 }
 if(lang==="zh"&&/截止时间|截止日期|截止期限|最后期限/u.test(text)&&!/마감|기한|종료\s*(?:시간|일시)|까지|최종\s*(?:시간|일자)/u.test(output))warnings.push("기한 관계 확인: 마감과 시작 구분");
 if(lang==="ko"&&/마감\s*(?:시간|일시|일자|기한)|(?:반입|제출|신청|주문|접수|납품)\s*마감/u.test(text)&&!/截止|截至|最后期限|到期|结束|最晚/u.test(output))warnings.push("기한 관계 확인: 마감과 시작 구분");
 // Coexisting approval and payment are different concepts; neither may be collapsed.
 if(lang==="ko"&&/결재/u.test(text)&&/결제/u.test(text)&&(!/审批|批准|签批|核准|审核/u.test(output)||!/付款|支付|结算/u.test(output)))warnings.push("업무 의미 확인: 결재와 결제 구분");
 if(lang==="zh"&&/审批|批准|签批/u.test(text)&&/付款|支付|结算/u.test(text)&&(!/결재|승인/u.test(output)||!/결제|지급|지불|송금|납부/u.test(output)))warnings.push("업무 의미 확인: 결재와 결제 구분");
 return [...new Set(warnings)];
}

// Very narrow correction: explicit subset of a count of physical products, not a kind.
// Any additional numbers, clauses, mixed entity or explicit type make this ineligible.
export function correctProductSubset({text,source,output}){
 const unchanged={text:output,changes:[]};
 const single=t=>!/[\n"“”‘’「」『』!?。！？.]|;/u.test(t.trim().replace(/[.。]+$/u,""));
 if(source!=="ko"||!single(text)||!single(output))return unchanged;
 if(/종류|가지|품목|모델|업체|회사|공장|국가|지역|색상|세트|박스|묶음|종\s|다른|각각|별로|유형|타입|형태|규격|사이즈/u.test(text))return unchanged;
 const m=text.match(/^(?:전체\s*)?(?:제품|상품|부품)\s*([1-9]\d{0,6})\s*개\s*중\s*([1-9]\d{0,6})\s*개(?:만|가|는|를|에서|의)?(?:\s|$)/u);
 if(!m||Number(m[2])>=Number(m[1])||(text.match(/\d+/g)||[]).length!==2)return unchanged;
 const nums=output.match(/\d+/g)||[];
 if(nums.length!==2||nums[0]!==m[1]||nums[1]!==m[2]||!/产品|商品|零件/u.test(output))return unchanged;
 const first=new RegExp('(?<![\\d.,])'+m[1]+'\\s*种(?=\\s*(?:产品|商品|零件))','u');
 const second=new RegExp('(?<![\\d.,])'+m[2]+'\\s*种(?![\\d])','u');
 if(!first.test(output)||!second.test(output)||/品种|种类|类型|不同|类别/u.test(output))return unchanged;
 const result=output.replace(first,m[1]+"件").replace(second,m[2]+"件");
 return {text:result,changes:["product-subset-count"]};
}
