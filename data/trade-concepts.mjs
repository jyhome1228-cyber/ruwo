// Explicit bilingual concepts. Ambiguous legal/payment terms are warning-only.
export const TRADE_CONCEPTS=[
 {id:"final-payment",ko:/잔금/u,zh:/尾款/u,koContext:/선적|납품|계약|대금|결제|지급/u,zhContext:/装运|交货|合同|货款|支付|付清/u,koExclude:/잔액|계좌|통장/u,zhExclude:/余额|账户/u,koWrong:/잔액/g,zhWrong:/余额/g,koTerm:"잔금",zhTerm:"尾款"},
 {id:"cargo-freight",ko:/운임/u,zh:/运费/u,koContext:/관세|선적|화물|통관|견적/u,zhContext:/关税|装运|货物|清关|报价/u,koExclude:/기차|버스|승차권|항공권|여객|택시|배송비/u,zhExclude:/车票|机票|乘客|配送费/u,koWrong:/배송비(?:가|를|는|와|로)?/g,zhWrong:/票价/g,koTerm:"운임",zhTerm:"运费"},
 {id:"quotation",ko:/견적(?:서)?/u,zh:/报价(?:单)?/u,koContext:/운임|단가|납품|공급|거래|발주|견적서/u,zhContext:/运费|单价|交货|供应|交易|采购|报价单/u,koExclude:/추산|추정|예상/u,zhExclude:/估算|估计|预测/u,zhWrong:/估算|估计/g,koTerm:"견적",zhTerm:"报价"},
 {id:"bill-of-lading",ko:/선하\s*증권/u,zh:/提单/u,koTerm:"선하증권",zhTerm:"提单"},
 {id:"packing-list",ko:/포장\s*명세서/u,zh:/装箱单/u,koTerm:"포장명세서",zhTerm:"装箱单"},
 {id:"commercial-invoice",ko:/상업\s*송장/u,zh:/商业发票/u,koTerm:"상업송장",zhTerm:"商业发票"},
 {id:"minimum-order",ko:/최소\s*주문\s*수량/u,zh:/最低起订量|最小订单数量/u,koTerm:"최소 주문 수량",zhTerm:"最低起订量"},
 {id:"origin",ko:/원산지/u,zh:/原产地|原产国/u,koTerm:"원산지",zhTerm:"原产地"},
 {id:"mass-production",koAccept:/대량\s*생산/u,zhAccept:/批量生产/u,ko:/양산/u,zh:/量产/u,koContext:/일정|계획|준비|시작|샘플|시제품|생산/u,zhContext:/时间|计划|安排|样品|试产|开始|准备/u,koExclude:/우산|양산시|지역/u,zhExclude:/伞/u,zhWrong:/大规模生产/g,koTerm:"양산",zhTerm:"量产"},
 {id:"revised-document",koAccept:/수정된\s*버전|개정판|수정판|개정본/u,ko:/수정본/u,zh:/修改后的版本|修订版/u,koContext:/보내|전달|첨부|파일|문서|확인|제출/u,zhContext:/发|传|附件|文件|确认|提交/u,koExclude:/수정\s*사항|수정\s*방법/u,zhExclude:/发布|公布|发表/u,zhWrong:/修改(?=吗|吧|[。！？?!])/g,koTerm:"수정본",zhTerm:"修改后的版本"},
 {id:"shipment",ko:/선적/u,zh:/装运/u,koContext:/선하\s*증권|잔금|화물|선박/u,zhContext:/提单|尾款|货物|船舶/u,koExclude:/발송|배송/u,zhExclude:/发货|配送|送达/u,koWrong:/배송(?=\s*(?:전|후|이|을|완료))/g,zhWrong:/发货/g,koTerm:"선적",zhTerm:"装运"}
];

