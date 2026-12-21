// New contrast/robustness challenge cases for v9. Evaluation only, not runtime engine input.
// These are targeted challenge cases, not a blind independent corpus.
const pairs=[
 ["일상·정도","기름진 음식은 잘 못 먹지만 조금은 괜찮아요.","我不太能吃油腻的食物，不过吃一点没关系。"],
 ["일상·대조","매운 음식은 전혀 못 먹어요. 물만 주세요.","我完全不能吃辣，请只给我水。"],
 ["일상·복수","저는 아직 도착하지 않았으니 여러분은 먼저 식사하세요.","我还没到，你们先吃饭吧。"],
 ["고객 응대·배송","배송 주소를 잘못 입력했어요. 상품 발송 전에 수정할 수 있나요?","我填错了收货地址，可以在商品发货前修改吗？"],
 ["고객 응대·인도","상품을 인도하기 전에 외관을 검사해야 합니다.","交货前必须检查商品外观。"],
 ["업무·마감","수정된 견적을 확인한 후 내일 오전까지 회신 부탁드립니다.","请确认修改后的报价，最迟明天上午回复。"],
 ["업무·주체","귀사에서 수량 조정을 검토할 수 있나요?","贵公司可以考虑调整数量吗？"],
 ["무역·협의","별도 협의 없이는 계약이 자동 연장되지 않습니다.","未经另行协商，合同不会自动续期。"],
 ["무역·대금","잔금 500달러는 선적 전에 지급하며 계약금은 환불되지 않습니다.","500美元尾款须在装运前支付，定金不予退还。"],
 ["무역·구분","임대 보증금 3000위안은 계약 종료 후 반환합니다.","租赁押金3000元将在合同结束后退还。"]
];
export const CHALLENGE_CASES=pairs.flatMap(([category,ko,zh],i)=>[
 {id:"C9-"+(i+1)+"-K",category,source:"ko",target:"zh-Hans",text:ko,reference:zh},
 {id:"C9-"+(i+1)+"-Z",category,source:"zh-Hans",target:"ko",text:zh,reference:ko}
]);
