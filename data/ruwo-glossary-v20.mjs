import {GLOSSARY_V19,glossaryHintsV19} from "./ruwo-glossary-v19.mjs?v=19";
// Bilingual terminology, not full-sentence reference examples. Experimental hints only.
const entries=[
 ["internal-signoff","결재 완료","审批完成"],
 ["authorization","승인 권한","审批权限"],
 ["approval-process","승인 절차","审批流程"],
 ["authorization-document","위임장","授权书"],
 ["payment-delay","지급 지연","付款延迟"],
 ["payment-condition","결제 조건","付款条件"],
 ["account-number","계좌 번호","银行账号"],
 ["account-holder","예금주","账户持有人"],
 ["refund-amount","환불 금액","退款金额"],
 ["refund-processing","환불 처리","退款处理"],
 ["transaction-record","거래 내역","交易明细"],
 ["billing-statement","청구 내역","账单明细"],
 ["receivable","미수금","应收未收款"],
 ["payable","미지급금","应付未付款"],
 ["total-amount","총 금액","总金额"],
 ["tax-exclusive","세금 별도","税费另计"],
 ["tax-inclusive","세금 포함","含税"],
 ["price-adjustment","가격 조정","价格调整"],
 ["price-increase","단가 인상","单价上调"],
 ["price-decrease","단가 인하","单价下调"],
 ["deposit-payment","계약금 지급","支付定金"],
 ["advance-distribution","선결제","预先付款"],
 ["order-change","주문 변경","订单变更"],
 ["purchase-quantity","구매 수량","采购数量"],
 ["procurement-plan","구매 계획","采购计划"],
 ["manufacturing-cost","제조 원가","制造成本"],
 ["assembly-line","조립 라인","装配线"],
 ["production-start","생산 개시","开始生产"],
 ["production-complete","생산 완료","生产完成"],
 ["sample-production","샘플 제작","样品制作"],
 ["sample-delivery","샘플 발송","寄送样品"],
 ["prototype","시제품","原型样品"],
 ["trial-production","시험 생산","试生产"],
 ["material-spec","소재 사양","材料规格"],
 ["surface-finish","표면 처리","表面处理"],
 ["mold-fee","금형 제작비","模具制作费"],
 ["mold-modification","금형 수정","模具修改"],
 ["assembly-process","조립 공정","装配工序"],
 ["production-process","제조 공정","制造工艺"],
 ["process-improvement","공정 개선","工艺改进"],
 ["batch-inspection","로트 검사","批次检验"],
 ["sampling-inspection","샘플링 검사","抽样检验"],
 ["full-inspection","전수 검사","全数检验"],
 ["reinspection","재검사","复检"],
 ["inspection-criteria","검사 기준","检验标准"],
 ["inspection-result","검사 결과","检验结果"],
 ["product-defect","제품 하자","产品缺陷"],
 ["defective-stock","불량품","不合格品"],
 ["acceptance-test","인수 검사","验收检验"],
 ["acceptance-certificate","검수 확인서","验收确认书"],
 ["return-shipping","반품 배송비","退货运费"],
 ["exchange-request","교환 요청","换货申请"],
 ["sealed-packaging","밀봉 포장","密封包装"],
 ["unopened","미개봉","未拆封"],
 ["open-package","포장 개봉","拆开包装"],
 ["inner-packaging","내부 포장","内包装"],
 ["shipping-box","운송용 박스","运输纸箱"],
 ["cushioning","완충재","缓冲材料"],
 ["packaging-material","포장재","包装材料"],
 ["labeling","라벨 부착","贴标"],
 ["lot-number","로트 번호","批号"],
 ["manufacturing-date","제조일자","生产日期"],
 ["expiration-date","사용기한","使用期限"],
 ["storage-condition","보관 조건","储存条件"],
 ["temperature-control","온도 관리","温度控制"],
 ["stacking-limit","적재 한도","堆码限额"],
 ["freight-forwarder","운송 주선업체","货运代理"],
 ["shipper","송하인","发货人"],
 ["consignee","수하인","收货人"],
 ["shipping-reservation","선복 예약","订舱"],
 ["customs-document","통관 서류","清关文件"],
 ["customs-declaration","수입 신고","进口申报"],
 ["export-declaration","수출 신고","出口申报"],
 ["customs-inspection","세관 검사","海关查验"],
 ["bonded-warehouse","보세 창고","保税仓库"],
 ["delivery-receipt","인수증","签收单"],
 ["delivery-proof","배송 확인서","送达证明"],
 ["delivery-completion","배송 완료","配送完成"],
 ["dispatch-completion","발송 완료","发货完成"],
 ["contract-party","계약 당사자","合同当事人"],
 ["contract-signature","계약 체결","签订合同"],
 ["contract-expiration","계약 만료","合同到期"],
 ["notice-period","통지 기간","通知期限"],
 ["written-notice","서면 통지","书面通知"],
 ["written-confirmation","서면 확인","书面确认"],
 ["prior-consent","사전 동의","事先同意"],
 ["separate-agreement","별도 합의","另行约定"],
 ["negotiation","별도 협의","另行协商"],
 ["dispute-resolution","분쟁 해결","争议解决"],
 ["document-version","문서 버전","文件版本"],
 ["revision-history","수정 이력","修订记录"],
 ["attachment-file","첨부 파일","附件"],
 ["original-file","원본 파일","源文件"],
 ["print-spec","인쇄 사양","印刷规格"],
 ["printing-plate","인쇄판","印版"],
 ["print-quantity","인쇄 수량","印刷数量"],
 ["color-proof","색상 교정","色彩校样"],
 ["brand-guideline","브랜드 가이드라인","品牌指南"]
];
const escape=s=>s.replace(/[.*+?^\${}()|[\]\\]/g,"\\$&");
const phrase=s=>new RegExp(escape(s).replace(/ /g,"\\s*"),"u");
export const GLOSSARY_V20=Object.freeze([...GLOSSARY_V19,...entries.map(([id,koTerm,zhTerm])=>Object.freeze({id,koTerm,zhTerm,ko:phrase(koTerm),zh:phrase(zhTerm),koOK:phrase(koTerm),zhOK:phrase(zhTerm)}))]);
export function glossaryHintsV20({text,source}){
 const lang=source==="ko"?"ko":source==="zh-Hans"?"zh":null;
 if(!lang||typeof text!=="string"||/[\n“”‘’「」『』"']/u.test(text))return [];
 const target=lang==="ko"?"zh":"ko";
 // Prioritize high-risk distinctions only when the source explicitly contains both concepts.
 const priority=[];
 if(lang==="ko"&&/결재/u.test(text)&&/결제/u.test(text)){
  priority.push({id:"approval-contrast",from:"결재",to:"审批"},{id:"payment-contrast",from:"결제",to:"付款"});
 }
 if(lang==="zh"&&/审批/u.test(text)&&/付款/u.test(text)){
  priority.push({id:"approval-contrast",from:"审批",to:"결재"},{id:"payment-contrast",from:"付款",to:"결제"});
 }
 // Unfulfilled authorization followed by an explicit prohibition: conditional phrasing, not a claim of past events.
 if(lang==="zh"){
  const hit=text.match(/(?:未获|未经)(?:样品批准|批准|书面同意|授权)(?=[，,]\s*(?:不|不得|禁止|不能))/u);
  if(hit){const to=hit[0].includes("样品")?"샘플 승인을 받지 못한 경우":hit[0].includes("书面同意")?"서면 동의를 받지 못한 경우":hit[0].includes("授权")?"권한을 부여받지 못한 경우":"승인을 받지 못한 경우";priority.push({id:"conditional-approval",from:hit[0],to});}
 }
 const fresh=entries.flatMap(([id,koTerm,zhTerm])=>{
  const c=lang==="ko"?koTerm:zhTerm,m=text.match(phrase(c));return m?[{id,from:m[0],to:target==="ko"?koTerm:zhTerm}]:[];
 });
 const candidates=[...priority,...[...glossaryHintsV19({text,source}),...fresh].sort((a,b)=>b.from.length-a.from.length)];
 const selected=[];for(const h of candidates){if(!text.includes(h.from)||selected.some(x=>x.from.includes(h.from)||h.from.includes(x.from)))continue;selected.push(h);if(selected.length===3)break;}
 return selected;
}
