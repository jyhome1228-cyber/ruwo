// Warning-only semantic relation checks. Explicit surface cues are not semantic equivalence.
// No source rewriting, inferred facts, numerical conversion, or automatic model selection.
const quote=/[“”‘’「」『』"'\n]|https?:\/\//u;
const conditions={
 ko:/만약|경우(?:에는?|에만)?|(?:않|없|못하|못 받|되|했|받았|받지 못했|가능하|불가능하|충족하|미달하|초과하|도착하|완료하)(?:으)?면|(?:을|를)?\s*받(?:으)?면|(?:하는|되는|받는|않는|없는)\s*한|해야만|때에만|전에는/u,
 zh:/如果|若是|若(?=[^\s，,。]{1,30})|假如|倘若|除非|只有.{1,60}才|只要|(?:的话|情况下|条件下)|(?:未获|未经)(?:[^，,。]{1,25})(?=[，,]\s*(?:不|不得|禁止|不能))/u
};
const conditionTarget={
 ko:/만약|경우|(?:으)?면|다면|라면|않는 한|한해서|해야만|에만|전에는|때에만|이후에만|(?:해야|되어야|받아야).{0,25}(?:가능|시작|할 수)/u,
 zh:/如果|若|假如|倘若|除非|只有|只要|如(?:有|无|未|需|能|遇|发生|不能|无法)|仅在.{1,50}才|的话|情况下|条件下|(?:未获|未经)[^，,。]{1,25}[，,]\s*(?:不|不得|禁止|不能)|(?:后|前)才|当[^，,。]{1,60}时|(?:则|才能)/u
};
const sourceRelations={
 ko:{
  optional:/필요\s*(?:가|는|도)?\s*없|지\s*않(?:아|으셔|으시어)도|안\s*해도|생략해도|하지 않아도/u,
  prohibition:/금지(?:됩|합|되어|이다)|(?:하면|해서는|하여서는|받으면|보내면|제출하면|지불하면|사용하면|발송하면)\s*안\s*(?:됩|돼|되)|하지\s*말아|절대로.{0,20}(?:하지|해서는)/u,
  obligation:/반드시|필수(?:입니다|로|인)|의무(?:가|로|입니다)|해야\s*(?:합|됩|돼)|하여야|해야만/u
 },
 zh:{
  optional:/不必|无需|不用|不需要|可不(?:用|必|以)/u,
  prohibition:/不得|严禁|禁止|不允许|不可以|切勿/u,
  obligation:/必须|务必|应当|有义务|必需/u
 }
};
const targetRelations={
 ko:{
  optional:/필요\s*(?:가|는|도)?\s*없|지\s*않(?:아|으셔|으시어)도|안\s*해도|생략해도|하지 않아도|하지 않으셔도|필요\s*없|하지 않아도 괜찮/u,
  prohibition:/금지|(?:하면|해서는|하여서는|받으면|보내면|제출하면|사용하면|발송하면)\s*안\s*(?:됩|돼|되)|하지\s*말|할\s*수\s*없|허용되지/u,
  obligation:/반드시|필수|의무|(?:해야|하여야|받아야|제출해야|보내야|지켜야|확인해야|부담해야|납부해야|지불해야)\s*(?:합|됩|돼|함|만)|해야만|시키도록/u
 },
 zh:{
  optional:/不必|无需|不用|不需要|可以不|不一定要|没必要/u,
  prohibition:/不得|严禁|禁止|不允许|不可以|不能|切勿|不可|不要|请勿|别/u,
  obligation:/必须|务必|应当|应须|有义务|需要|须|必须要|一定要|必需|仍需|另需|需另行/u
 }
};
const labels={optional:"선택·면제와 의무 구분",prohibition:"금지와 허용 구분",obligation:"필수 의무 보존"};
export function contextWarningsV20({text,source,output}){
 if(!["ko","zh-Hans"].includes(source)||typeof text!=="string"||typeof output!=="string"||quote.test(text)||quote.test(output))return [];
 const from=source==="ko"?"ko":"zh",to=from==="ko"?"zh":"ko",warnings=[];
 const temporalKo=from==="ko"&&(/전에는/u.test(text)&&/之前|以前|前/u.test(output)||/(?:도착|완료|복귀|입고|입금)하(?:면|였으면)/u.test(text)&&/后|之后|以后|时/u.test(output));
 if(conditions[from].test(text)&&!conditionTarget[to].test(output)&&!temporalKo)warnings.push("조건 관계 확인: 조건과 단정·인과 구분");
 const types=Object.keys(sourceRelations[from]).filter(k=>sourceRelations[from][k].test(text));
 // Mixed modal statements may legitimately contain opposite cues; flag only missing explicit categories.
 for(const k of types)if(!targetRelations[to][k].test(output))warnings.push("의무 관계 확인: "+labels[k]);
 const before=from==="ko"?/(?:납품|발송|출고|선적|제출|승인|결제|결재|계약|생산|입금)\s*전(?:에|까지)?/u:/(?:交货|发货|出库|装运|提交|审批|付款|签约|生产|到账)(?:之前|前)/u;
 const after=from==="ko"?/(?:납품|발송|출고|선적|제출|승인|결제|결재|계약|생산|입금)\s*후(?:에|부터)?/u:/(?:交货|发货|出库|装运|提交|审批|付款|签约|生产|到账)(?:之后|后)/u;
 const targetBefore=to==="ko"?/전(?:에|까지|에는|입니다|이어야)|이전|하기 전|전까지|하기 전에|때까지/u:/之前|以前|前|先/u;
 const targetAfter=to==="ko"?/후|이후|다음에|한 뒤|하고 나서|되고 나서/u:/之后|以后|后|再/u;
 if(before.test(text)&&!after.test(text)&&!targetBefore.test(output))warnings.push("순서 관계 확인: 이전과 이후 구분");
 if(after.test(text)&&!before.test(text)&&!targetAfter.test(output))warnings.push("순서 관계 확인: 이후와 이전 구분");
 // Only explicit business politeness contrasted with an overtly forceful/informal command.
 if(from==="ko"&&/부탁드립|부탁드려|주실 수 있|주시기 바랍니다|주시겠어요/u.test(text)&&!/반드시|해야|금지/u.test(text)&&/你必须|你一定要|你给我/u.test(output))warnings.push("말투 확인: 정중한 요청과 강제 명령 구분");
 if(from==="zh"&&/麻烦您|请您|能否请|劳驾|敬请/u.test(text)&&!sourceRelations.zh.obligation.test(text)&&/(?:해라|보내라|확인해라|제출해라|빨리 해)[.!。]?\s*$/u.test(output))warnings.push("말투 확인: 정중한 요청과 반말 명령 구분");
 // Explicit completion commitment is stronger than dealing with the matter.
 if(from==="zh"&&/处理完毕|处理完成|完成处理|负责到底/u.test(text)&&!/마무리|완료|끝까지|처리해\s*끝내|다\s*처리/u.test(output))warnings.push("완료 관계 확인: 처리와 완료 구분");
 if(from==="ko"&&/처리\s*완료|끝까지\s*처리|책임지고\s*마무리/u.test(text)&&!/处理完|完成处理|处理到|到底|办妥|办完/u.test(output))warnings.push("완료 관계 확인: 처리와 완료 구분");
 return [...new Set(warnings)];
}
