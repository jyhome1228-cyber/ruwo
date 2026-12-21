// Source-grounded phrase hints. No full-sentence reference translations or user data.
// Each expression is intentionally narrow; aliases are only used to check target meaning.
export const GLOSSARY_V18=Object.freeze([
 {id:"approval-request",ko:/승인\s*요청|승인\s*신청/u,zh:/审批申请|申请审批/u,koTerm:"승인 요청",zhTerm:"审批申请",koOK:/승인\s*(?:요청|신청)|결재\s*(?:요청|신청)/u,zhOK:/审批申请|申请审批|申请批准|请求审批|审批请求|批准申请/u},
 {id:"internal-approval",ko:/결재/u,zh:/签批|签核/u,koTerm:"결재",zhTerm:"审批",koContext:/부장|팀장|업무|요청|서류|내부|승인|상사/u,koExclude:/결제|지불|결재권/u,koOK:/결재|승인/u,zhOK:/审批|批准|签批|核准|审核/u},
 {id:"outside-office",ko:/외근/u,zh:/外出办公/u,koTerm:"외근",zhTerm:"外出办公",koOK:/외근|외부.{0,8}업무|밖에서.{0,8}업무/u,zhOK:/外出办公|外勤|在外.{0,5}办公|外出.{0,5}工作/u},
 {id:"duplicate-billing",ko:/중복\s*청구/u,zh:/重复(?:收取|收费|计费|扣费|扣款)/u,koTerm:"중복 청구",zhTerm:"重复收费",koOK:/중복.{0,8}(?:청구|결제|부과|수납|징수)|이중.{0,8}(?:청구|결제|부과)|두\s*번.{0,8}(?:청구|결제|부과)/u,zhOK:/重复(?:收费|收取|计费|扣费|扣款|开单|收款)|多收|双重收费/u},
 {id:"exchange-goods",ko:/교환품/u,zh:/换货商品|换货产品/u,koTerm:"교환품",zhTerm:"换货商品",koOK:/교환품|교환\s*(?:용\s*)?(?:상품|제품|물품)/u,zhOK:/换货(?:商品|产品|物品)|更换(?:商品|产品|物品)|替换(?:商品|产品|物品)/u},
 {id:"unit-price",ko:/단가/u,zh:/单价/u,koTerm:"단가",zhTerm:"单价",koOK:/단가|개당\s*(?:가격|금액)/u,zhOK:/单价|每(?:件|个|套).{0,6}(?:元|价格)/u},
 {id:"minimum-order",ko:/최소\s*주문\s*수량/u,zh:/最低起订量|最小订单数量/u,koTerm:"최소 주문 수량",zhTerm:"最低起订量",koOK:/최소\s*(?:주문|발주)\s*(?:수량|량)/u,zhOK:/最低起订量|最小订单数量|最低订单数量|最少订购数量/u},
 {id:"container-entry",ko:/컨테이너\s*반입/u,zh:/集装箱进场/u,koTerm:"컨테이너 반입",zhTerm:"集装箱进场",koOK:/컨테이너.{0,8}(?:반입|입장|입고|진입)/u,zhOK:/集装箱.{0,8}(?:进场|进港|运入|入场)/u},
 {id:"cargo-freight",ko:/운임/u,zh:/运费/u,koTerm:"운임",zhTerm:"运费",koContext:/선박|출항|선적|화물|컨테이너/u,zhContext:/船舶|离港|装运|货物|集装箱/u,koExclude:/여객|택시|승차권|버스/u,zhExclude:/客运|车票|机票/u,koOK:/운임|운송\s*(?:비용|비|료)/u,zhOK:/运费|运输费|海运费/u},
 {id:"vat",ko:/부가세|부가가치세/u,zh:/增值税/u,koTerm:"부가세",zhTerm:"增值税",koOK:/부가(?:가치)?세|VAT/i,zhOK:/增值税|VAT/i},
 {id:"packing-fee",ko:/포장비/u,zh:/包装费/u,koTerm:"포장비",zhTerm:"包装费",koOK:/포장\s*(?:비용|비|료)/u,zhOK:/包装费|包装成本/u},
 {id:"balance-received",ko:/잔금\s*입금/u,zh:/尾款到账/u,koTerm:"잔금 입금",zhTerm:"尾款到账",koOK:/잔금.{0,8}(?:입금|수령|수금)|잔금이.{0,8}들어/u,zhOK:/尾款.{0,8}(?:到账|收到|汇入)|收到.{0,8}尾款/u},
 {id:"defect",ko:/불량/u,zh:/不合格品|质量问题/u,koTerm:"불량",zhTerm:"不合格",koContext:/제품|상품|검수|수량|부품|품질/u,koExclude:/불량배|불량식품/u,koOK:/불량|품질\s*문제|하자|부적합/u,zhOK:/不合格|质量问题|缺陷|瑕疵|次品/u},
 {id:"retroactive",ko:/소급\s*적용/u,zh:/追溯适用|溯及既往/u,koTerm:"소급 적용",zhTerm:"追溯适用",koOK:/소급/u,zhOK:/追溯|溯及/u}
]);
const excluded=/[\n“”‘’「」『』"']/u;
export function glossaryHints({text,source}){
 const lang=source==="ko"?"ko":source==="zh-Hans"?"zh":null;
 if(!lang||excluded.test(text))return [];
 const target=lang==="ko"?"zh":"ko";
 const hints=GLOSSARY_V18.filter(c=>c[lang].test(text)&&(!c[lang+"Context"]||c[lang+"Context"].test(text))&&!c[lang+"Exclude"]?.test(text)).map(c=>({id:c.id,from:text.match(c[lang])[0],to:c[target+"Term"]})).slice(0,5);
 if(source==="ko"&&/제품|상품|부품|수량|주문|불량/u.test(text)&&!/종류|종의|가지|종[\s,.!?]|품목|모델|색상\s*수|업체|회사|공장|국가|나라|지역|지점|매장|거래처|항목|서류|박스|세트|묶음/u.test(text)){
  for(const m of text.matchAll(/(?<![\d.,-])([1-9]\d{0,6})\s*개(?!월|국|사|년|의\s*종류)/gu)){
   if(hints.length>=5)break;
   if(!hints.some(h=>h.from===m[0]))hints.push({id:"piece-count",from:m[0],to:m[1]+"件"});
  }
 }
 return hints;
}
