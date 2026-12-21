// Fresh examples authored before live inference; separate from tuning corpus.
const rows=[
 ["ko","박람회 방문 여부를 내일까지 알려 주세요.","请在明天之前告知是否参观展会。"],
 ["ko","참석하시면 담당자에게 알려 주세요.","如果您参加，请告知负责人。"],
 ["ko","수정본을 오늘 오후에 전달해 주시겠어요?","能否今天下午发来修改后的版本？"],
 ["ko","수정 방법을 설명해 주시겠어요?","能否说明一下修改方法？"],
 ["ko","시제품 확인 후 양산 일정을 정하겠습니다.","确认样品后再确定量产时间。"],
 ["ko","양산시에서 다음 달 회의가 열립니다.","下个月将在梁山市举行会议。"],
 ["zh-Hans","手续费由谁承担？","수수료는 누가 부담합니까?"],
 ["zh-Hans","这次事故由谁负责？","이번 사고는 누가 책임지나요?"],
 ["zh-Hans","能否发一份修订版？","수정본을 한 부 보내 주시겠어요?"],
 ["zh-Hans","修改后的版本什么时候发布？","수정된 버전은 언제 공개되나요?"],
 ["zh-Hans","样品确认后才能开始量产。","샘플 확인 후에만 양산을 시작할 수 있습니다."],
 ["zh-Hans","我们想确认周五之前能否收到货款。","금요일까지 대금을 받을 수 있는지 확인하고 싶습니다."]
];
export const QUALITY_GENERALIZATION_CASES=rows.map(([source,text,reference],i)=>({id:"G15-"+(i+1),category:"신규 일반화",source,target:source==="ko"?"zh-Hans":"ko",text,reference}));
