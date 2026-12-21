// Phrase-level candidates; never supply a complete reference translation.
const rules = [
 ["stock-notification", "ko", /재고.*(?:들어오|입고).*문자.*안내/, /当库存有库存时/g, "到货后"],
 ["sms-notification", "ko", /문자.*안내/, /通过短信指导您/g, "通过短信通知您"],
 ["message-transfer", "ko", /전달한\s*내용/, /交付的内容/g, "转达的内容"],
 ["moq-term", "ko", /최소\s*주문\s*수량/, /最小订单数量/g, "最低起订量"],
 ["moq-question", "ko", /문의드립|문의합니다/, /请询问您是否可以/g, "请问是否可以"],
 ["contract-negotiation", "ko", /계약.*협의\s*중/, /正在讨论中/g, "正在协商中"],
 ["shipment-schedule", "ko", /납품\s*일정/, /交货时间表/g, "交货安排"],
 ["return-policy", "zh-Hans", /拆封.*不便退货/, /반품하기가 불편합니다/g, "반품이 어렵습니다"],
 ["nonurgent", "zh-Hans", /^(?:这件事)?不着急[，,。]/, /걱정하지 마세요/g, "급한 건 아닙니다"],
 ["order-record", "ko", /주문\s*내역/, /订单历史记录/g, "订单记录"],
 ["korean-spacing", "zh-Hans", /吃辣/, /매운거 못먹/g, "매운 거 못 먹"]
];
export function applyContextRules({text,source,output}) {
 const changes=[];
 // Refuse multi-sentence or mixed quoted contexts rather than guessing alignment.
 const clauses=text.trim().replace(/[。！？.!?]+$/u,"");
 if(/[。！？!?\n“”‘’「」『』"\u0027]|\.(?!\d)/u.test(clauses))return {text:output,changes};
 for(const [id,lang,gate,pattern,replacement] of rules){
  if(source!==lang||!gate.test(clauses)||(output.match(pattern)||[]).length!==1)continue;
  const next=output.replace(pattern,replacement);
  if(next!==output){output=next;changes.push(id);}
 }
 return {text:output,changes};
}
export function contextWarnings({text,source,output}){
 const warnings=[];
 if(source==="ko"){
  if(/까지\s*회신/.test(text)&&!/之前|以前|前回复|前答复|最迟|截至|不晚于/.test(output))warnings.push("회신 마감 시점 확인");
  if(/배송\s*전/.test(text)&&/交货前/.test(output))warnings.push("발송 전과 인도 전 구분 확인");
 }else if(source==="zh-Hans"){
  if(/走到|步行/.test(text)&&!/걸어서|걸어|도보/.test(output))warnings.push("도보 이동 의미 확인");
 }
 return warnings;
}
