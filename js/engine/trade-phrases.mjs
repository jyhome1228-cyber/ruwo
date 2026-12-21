// Curated full expressions and strictly anchored numeric patterns.
// No substring replacement, no guessing currencies, no conversion or external requests.
export const TRADE_VERSION = "ruwo-trade-1";
const pairs = [
 // Quotation and sourcing
 ["OEM 생산이 가능한가요?","请问可以做OEM代工吗？"],
 ["ODM 개발이 가능한가요?","请问可以做ODM开发吗？"],
 ["OEM과 ODM 모두 가능한가요?","请问OEM和ODM都可以做吗？"],
 ["자체 브랜드로 생산하고 싶습니다.","我们想以自有品牌进行生产。"],
 ["기존 금형을 사용할 수 있나요?","请问可以使用现有模具吗？"],
 ["신규 금형 제작 비용은 얼마인가요?","请问新开模的费用是多少？"],
 ["금형 비용은 별도인가요?","请问模具费是另计的吗？"],
 ["단가를 다시 확인해 주세요.","请重新确认一下单价。"],
 ["수량별 단가를 알려 주세요.","请提供不同订购数量对应的单价。"],
 ["MOQ를 낮출 수 있나요?","请问可以降低起订量吗？"],
 ["혼합 주문이 가능한가요?","请问可以混合下单吗？"],
 ["색상별 최소 주문 수량을 알려 주세요.","请告知每种颜色的最低起订量。"],
 ["견적에 포장비가 포함되어 있나요?","请问报价包含包装费吗？"],
 ["세금 포함 가격인가요?","请问这是含税价格吗？"],
 ["견적 유효기간은 언제까지인가요?","请问报价有效期到什么时候？"],
 ["거래 조건을 알려 주세요.","请告知交易条件。"],
 // Sample and development
 ["양산 전에 샘플을 확인하고 싶습니다.","我们想在量产前确认样品。"],
 ["샘플 제작 기간은 얼마나 걸리나요?","请问打样需要多长时间？"],
 ["샘플비는 양산 주문 시 차감되나요?","请问下量产订单时可以抵扣样品费吗？"],
 ["샘플 발송 후 운송장 번호를 알려 주세요.","样品寄出后请提供快递单号。"],
 ["승인된 샘플과 동일하게 생산해 주세요.","请按照已确认的样品生产。"],
 ["샘플을 다시 제작해 주세요.","请重新打样。"],
 ["샘플 승인 후 양산을 시작해 주세요.","请在样品确认后开始量产。"],
 ["제품 사양서를 보내 주세요.","请提供产品规格书。"],
 ["원재료 성분표를 보내 주세요.","请提供原材料成分表。"],
 ["도면을 확인해 주세요.","请确认图纸。"],
 ["재질을 변경할 수 있나요?","请问可以更换材质吗？"],
 ["제품 크기를 변경할 수 있나요?","请问可以调整产品尺寸吗？"],
 ["로고 위치를 수정해 주세요.","请调整标志的位置。"],
 ["인쇄 색상을 확인해 주세요.","请确认印刷颜色。"],
 ["인쇄 전 최종 시안을 보내 주세요.","印刷前请提供最终设计稿。"],
 ["별색 인쇄가 가능한가요?","请问可以做专色印刷吗？"],
 ["무광 코팅으로 제작해 주세요.","请采用哑光覆膜工艺制作。"],
 ["개별 포장이 필요한 제품입니다.","这款产品需要单独包装。"],
 ["외박스에 바코드를 부착해 주세요.","请在外箱上贴上条形码。"],
 ["포장 규격을 알려 주세요.","请告知包装规格。"],
 // Factory and quality
 ["현재 생산 진척 상황을 알려 주세요.","请告知目前的生产进度。"],
 ["양산 일정이 확정되었나요?","请问量产排期已经确定了吗？"],
 ["납기를 앞당길 수 있나요?","请问可以提前交货吗？"],
 ["출고 전에 전수 검사를 진행해 주세요.","请在出货前进行全数检验。"],
 ["출고 전에 사진과 영상을 보내 주세요.","出货前请发送照片和视频。"],
 ["검수 결과를 보내 주세요.","请提供验货结果。"],
 ["불량률이 너무 높습니다.","不良率太高了。"],
 ["불량 원인을 확인해 주세요.","请查明不良品产生的原因。"],
 ["불량품은 교환해 주세요.","请更换不良品。"],
 ["불량품은 출고하지 말아 주세요.","请不要发出不良品。"],
 ["색상 편차를 줄여 주세요.","请减少色差。"],
 ["허용 오차 범위를 알려 주세요.","请告知允许的公差范围。"],
 ["재작업이 가능한가요?","请问可以返工吗？"],
 ["검수 기준은 사전에 협의해야 합니다.","验货标准需要提前协商。"],
 ["승인 없이 사양을 변경하지 말아 주세요.","未经确认请勿更改规格。"],
 ["생산이 완료되면 알려 주세요.","生产完成后请通知我们。"],
 // Payments and shipping
 ["선금과 잔금 비율을 알려 주세요.","请告知预付款和尾款的比例。"],
 ["잔금은 검수 완료 후 지급하겠습니다.","验货完成后我们会支付尾款。"],
 ["송금 수수료는 누가 부담하나요?","请问汇款手续费由谁承担？"],
 ["은행 계좌 정보를 보내 주세요.","请提供银行账户信息。"],
 ["입금 내역을 확인해 주세요.","请确认收款记录。"],
 ["결제 조건을 다시 협의하고 싶습니다.","我们想重新协商付款条件。"],
 ["선적 일정을 알려 주세요.","请告知装运计划。"],
 ["해상 운송으로 진행해 주세요.","请安排海运。"],
 ["항공 운송으로 진행해 주세요.","请安排空运。"],
 ["운송비 견적을 보내 주세요.","请提供运输费用报价。"],
 ["수출용 포장을 부탁드립니다.","请使用出口包装。"],
 ["상업송장을 보내 주세요.","请提供商业发票。"],
 ["포장명세서를 보내 주세요.","请提供装箱单。"],
 ["원산지증명서를 발급할 수 있나요?","请问可以办理原产地证书吗？"],
 ["선하증권 사본을 보내 주세요.","请提供提单副本。"],
 ["통관에 필요한 서류를 보내 주세요.","请提供清关所需的文件。"],
 ["HS 코드를 확인해 주세요.","请确认HS编码。"],
 ["FOB 조건으로 견적을 보내 주세요.","请按FOB条件报价。"],
 ["EXW 조건으로 견적을 보내 주세요.","请按EXW条件报价。"],
 ["CIF 조건으로 견적을 보내 주세요.","请按CIF条件报价。"],
 ["DDP 조건으로 견적을 보내 주세요.","请按DDP条件报价。"],
 ["출고 수량과 주문 수량이 다릅니다.","出货数量与订购数量不一致。"],
 // Whole-term dictionary, unambiguous complete input only
 ["최소 주문 수량","最低起订量"],["공급 단가","供货单价"],["양산","量产"],
 ["샘플 제작","打样"],["금형 비용","模具费"],["생산 리드타임","生产周期"],
 ["전수 검사","全数检验"],["샘플링 검사","抽样检验"],["불량률","不良率"],
 ["원산지증명서","原产地证书"],["상업송장","商业发票"],["포장명세서","装箱单"],
 ["선하증권","提单"],["통관 서류","清关文件"],["잔금","尾款"],
 ["수출용 포장","出口包装"],["외박스","外箱"],["인쇄 시안","印刷设计稿"],
 ["제품 사양서","产品规格书"],["허용 오차","公差"],["운송장 번호","快递单号"],
 ["자체 브랜드","自有品牌"],["해상 운임","海运费"],["항공 운임","空运费"],
 ["납기일","交货日期"],["원재료","原材料"],["재작업","返工"],["출고 수량","出货数量"]
];
const normal=s=>s.normalize("NFC").trim().replace(/[ \t]+/g," ").replace(/[？?]$/u,"?").replace(/[。.]$/u,"");
const maps={ko:new Map(pairs.map(([k,z])=>[normal(k),z])), "zh-Hans":new Map(pairs.map(([k,z])=>[normal(z),k]))};
export const tradeCounts={ko:maps.ko.size,"zh-Hans":maps["zh-Hans"].size};
const integer="(0|[1-9]\\d{0,8}|[1-9]\\d{0,2}(?:,\\d{3}){1,2})";
const decimal="(0|[1-9]\\d{0,8}|[1-9]\\d{0,2}(?:,\\d{3}){1,2})(\\.\\d{1,4})?";
const pct="(100|[1-9]?\\d)";
const templates={ko:[
 [`^(?:MOQ는|MOQ은|최소 주문 수량은) ${integer}개입니다$`,m=>`最低起订量为${m[1]}件。`],
 [`^주문 수량은 ${integer}개입니다$`,m=>`订购数量为${m[1]}件。`],
 [`^샘플비는 ${decimal}위안입니다$`,m=>`样品费为${m[1]}${m[2]||""}元人民币。`],
 [`^개당 단가는 ${decimal}위안입니다$`,m=>`单价为${m[1]}${m[2]||""}元人民币/件。`],
 [`^생산 기간은 ${integer}일입니다$`,m=>`生产周期为${m[1]}天。`],
 [`^${integer}일 이내에 출고해 주세요$`,m=>`请在${m[1]}天内发货。`],
 [`^선금 ${pct}%와 잔금 ${pct}%를 지급하겠습니다$`,m=>Number(m[1])+Number(m[2])===100?`我们会支付${m[1]}%的预付款和${m[2]}%的尾款。`:null],
 [`^불량률은 ${decimal}%입니다$`,m=>Number(m[1].replaceAll(",","")+(m[2]||""))<=100?`不良率为${m[1]}${m[2]||""}%。`:null],
 ],"zh-Hans":[
 [`^(?:MOQ为|最低起订量为)${integer}件$`,m=>`최소 주문 수량은 ${m[1]}개입니다.`],
 [`^订购数量为${integer}件$`,m=>`주문 수량은 ${m[1]}개입니다.`],
 [`^样品费为${decimal}元人民币$`,m=>`샘플비는 ${m[1]}${m[2]||""}위안입니다.`],
 [`^单价为${decimal}元人民币/件$`,m=>`개당 단가는 ${m[1]}${m[2]||""}위안입니다.`],
 [`^生产周期为${integer}天$`,m=>`생산 기간은 ${m[1]}일입니다.`],
 [`^请在${integer}天内发货$`,m=>`${m[1]}일 이내에 출고해 주세요.`],
 [`^我们会支付${pct}%的预付款和${pct}%的尾款$`,m=>Number(m[1])+Number(m[2])===100?`선금 ${m[1]}%와 잔금 ${m[2]}%를 지급하겠습니다.`:null],
 [`^不良率为${decimal}%$`,m=>Number(m[1].replaceAll(",","")+(m[2]||""))<=100?`불량률은 ${m[1]}${m[2]||""}%입니다.`:null],
 ]};
for(const rules of Object.values(templates))for(const rule of rules)rule[0]=new RegExp(rule[0],"u");
export function lookupTrade({source,text}){
 if(typeof text!=="string"||/[\r\n]/u.test(text)||Array.from(text).length>200)return null;
 const key=normal(text);let translated=maps[source]?.get(key),kind="exact";
 if(!translated){kind="template";for(const [pattern,format] of templates[source]||[]){const match=key.match(pattern);if(match){translated=format(match);break;}}}
 if(!translated)return null;
 return {text:translated,raw:null,changes:["reviewed-trade-"+kind],warnings:[],version:TRADE_VERSION,pipelineVersion:TRADE_VERSION,retry:null,alternatives:[],kind:"trade"};
}

// Observed mistranslations in the existing model, repaired only for explicit,
// unique Chinese source terms and unique corresponding Korean error spans.
// Quotes and complex contexts remain untouched; numbers are never altered.
const repairRules=[
 [/报价/u,/FOB|EXW|CIF|DDP|单价|供应商|采购|工厂|订单/u,/따옴표를/u,"견적을",/引号|引用|标点|文字/u],
 [/新开模/u,/费用|成本|模具|工厂|生产/u,/새 모델의 비용/u,"신규 금형 제작 비용",/型号|新款|模型/u],
 [/样品费/u,null,/표본 요금은/u,"샘플비는",/样本|抽样/u],
 [/不良率/u,null,/나쁜 비율/u,"불량률",/比例|比率|不良品率/u],
 [/不良品/u,null,/나쁜 제품/u,"불량품",/坏产品|劣质产品/u]
];
const occurrences=(text,re)=>[...text.matchAll(new RegExp(re.source,"gu"))].length;
export function repairTrade({source,text,output}){
 let out=output;const changes=[];
 if(source!=="zh-Hans"||/[\r\n"'“”‘’「」『』;；]/u.test(text)||/[\r\n"'“”‘’「」『』;；]/u.test(output))return {text:out,changes};
 for(const [term,context,error,replacement,exclude] of repairRules){
  if(occurrences(text,term)!==1||context&&!context.test(text)||exclude.test(text)||occurrences(out,error)!==1||out.includes(replacement))continue;
  out=out.replace(error,replacement);changes.push("trade-observed-term");
 }
 return {text:out,changes};
}
