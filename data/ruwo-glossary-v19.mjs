import {GLOSSARY_V18,glossaryHints as legacyHints} from "./ruwo-glossary-v18.mjs?v=18";
// Curated business lexicon (not sentence translations). Narrow phrases, one bilingual concept per row.
// Used only as opt-in experimental model hints. Public output is never rewritten by this dictionary.
const entries=[
 ["payment-remittance","송금 수수료","汇款手续费"],
 ["remitter","송금인","汇款人"],
 ["payee","수취인","收款人"],
 ["bank-transfer","은행 송금","银行汇款"],
 ["payment-due","지급 기한","付款期限"],
 ["advance-payment","선급금","预付款"],
 ["balance-payment","잔금 결제","尾款支付"],
 ["partial-payment","분할 결제","分期付款"],
 ["payment-confirmation","입금 확인","到账确认"],
 ["payment-method","결제 수단","支付方式"],
 ["refund-account","환불 계좌","退款账户"],
 ["invoice-issue","세금계산서 발행","开具税务发票"],
 ["commercial-invoice","상업 송장","商业发票"],
 ["duplicate-payment","중복 결제","重复付款"],
 ["bank-charge","은행 수수료","银行手续费"],
 ["exchange-rate","적용 환율","适用汇率"],
 ["purchase-order","발주서","采购订单"],
 ["quotation","견적서","报价单"],
 ["quotation-validity","견적 유효기간","报价有效期"],
 ["order-confirmation","주문 확인서","订单确认书"],
 ["order-cancellation","주문 취소","取消订单"],
 ["order-quantity","주문 수량","订购数量"],
 ["supplier","공급처","供应商"],
 ["lead-time","납기","交期"],
 ["delivery-schedule","납품 일정","交货安排"],
 ["delivery-delay","납품 지연","交货延迟"],
 ["delivery-address","납품 주소","交货地址"],
 ["sample-approval","샘플 승인","样品批准"],
 ["mass-production","대량 생산","量产"],
 ["production-lot","생산 로트","生产批次"],
 ["production-schedule","생산 일정","生产计划"],
 ["production-capacity","생산 능력","生产能力"],
 ["raw-material","원자재","原材料"],
 ["finished-product","완제품","成品"],
 ["semi-finished","반제품","半成品"],
 ["inventory-quantity","재고 수량","库存数量"],
 ["out-of-stock","재고 부족","库存不足"],
 ["safety-stock","안전 재고","安全库存"],
 ["inspection-report","검수 보고서","验收报告"],
 ["quality-control","품질 관리","质量控制"],
 ["quality-standard","품질 기준","质量标准"],
 ["defect-rate","불량률","不良率"],
 ["dimensional-tolerance","치수 공차","尺寸公差"],
 ["outer-dimensions","외형 치수","外形尺寸"],
 ["net-weight","순중량","净重"],
 ["gross-weight","총중량","毛重"],
 ["contents","내용물","内容物"],
 ["outer-packaging","외부 포장","外包装"],
 ["packaging-damage","포장 손상","包装破损"],
 ["packaging-spec","포장 사양","包装规格"],
 ["replacement-parts","교체 부품","替换零件"],
 ["return-goods","반품 신청","退货申请"],
 ["refund-request","환불 요청","退款申请"],
 ["warranty-period","보증 기간","质保期"],
 ["after-sales","사후 관리","售后服务"],
 ["port-destination","목적항","目的港"],
 ["port-origin","출발항","起运港"],
 ["port-arrival","입항 예정","预计到港"],
 ["departure","출항 예정","预计离港"],
 ["shipping-date","선적일","装运日期"],
 ["shipping-document","선적 서류","装运单据"],
 ["bill-of-lading","선하증권","提单"],
 ["packing-list","포장 명세서","装箱单"],
 ["customs-clearance","통관 절차","清关手续"],
 ["customs-duty","수입 관세","进口关税"],
 ["certificate-origin","원산지 증명서","原产地证书"],
 ["delivery-tracking","운송장 번호","运单号码"],
 ["container-number","컨테이너 번호","集装箱号码"],
 ["warehouse-entry","창고 입고","入库"],
 ["warehouse-release","창고 출고","出库"],
 ["contract-term","계약 기간","合同期限"],
 ["contract-renewal","계약 갱신","续签合同"],
 ["contract-termination","계약 해지","解除合同"],
 ["contract-amendment","계약 변경","合同变更"],
 ["revised-clause","개정 조항","修订条款"],
 ["effective-date","발효일","生效日期"],
 ["confidentiality-agreement","비밀유지 계약","保密协议"],
 ["intellectual-property","지식재산권","知识产权"],
 ["breach-contract","계약 위반","违约"],
 ["liquidated-damages","위약금","违约金"],
 ["force-majeure","불가항력","不可抗力"],
 ["written-consent","서면 동의","书面同意"],
 ["submission-deadline","제출 기한","提交期限"],
 ["meeting-minutes","회의록","会议纪要"],
 ["business-trip","출장 일정","出差日程"],
 ["work-handover","업무 인수인계","工作交接"],
 ["design-draft","디자인 시안","设计初稿"],
 ["print-proof","인쇄 교정본","印刷打样"],
 ["color-difference","색상 차이","色差"],
 ["production-artwork","인쇄용 원본","印刷源文件"],
 ["product-spec","제품 사양","产品规格"],
 ["revision-request","수정 요청","修改请求"],
 ["final-approval","최종 승인","最终批准"],
 ["cutoff-time","마감 시간","截止时间"],
 ["cutoff-date","마감 날짜","截止日期"],
 ["start-time","시작 시간","开始时间"],
 ["payment","결제 완료","付款完成"],
 ["inspection-failure","검수 불합격","验收不合格"]
];
const escape=s=>s.replace(/[.*+?^\${}()|[\]\\]/g,"\\$&");
const phrase=s=>new RegExp(escape(s).replace(/ /g,"\\s*"),"u");
export const GLOSSARY_V19=Object.freeze([...GLOSSARY_V18,...entries.map(([id,koTerm,zhTerm])=>Object.freeze({id,koTerm,zhTerm,ko:phrase(koTerm),zh:phrase(zhTerm),koOK:phrase(koTerm),zhOK:phrase(zhTerm)}))]);
export function glossaryHintsV19({text,source}){
 const lang=source==="ko"?"ko":source==="zh-Hans"?"zh":null;
 if(!lang||typeof text!=="string"||/[\n“”‘’「」『』"']/u.test(text))return [];
 const target=lang==="ko"?"zh":"ko";
 const old=legacyHints({text,source});
 const fresh=entries.flatMap(([id,koTerm,zhTerm])=>{
  const c=lang==="ko"?koTerm:zhTerm,m=text.match(phrase(c));
  if(!m)return [];
  return [{id,from:m[0],to:target==="ko"?koTerm:zhTerm}];
 });
 // Prefer longer, specific phrases; never use overlapping fragments, max three hints per request.
 const sorted=[...old,...fresh].sort((a,b)=>b.from.length-a.from.length);
 const selected=[];
 for(const h of sorted){if(selected.some(x=>x.from.includes(h.from)||h.from.includes(x.from)))continue;selected.push(h);if(selected.length===3)break;}
 return selected;
}
