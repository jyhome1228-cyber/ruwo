// Narrow, source-grounded concept checks; not a general semantic parser.
const single=t=>!/[。！？!?\n“”‘’「」『』"]|\.(?!\d)/u.test(t.trim().replace(/[。！？.!?]+$/u,''));
const concepts=[
 ['coupon-use','ko',/쿠폰을?\s*(?:적용|사용)/,/申请了?优惠券/g,'使用了优惠券',/申请.*쿠폰|쿠폰.*신청/],
 ['used-goods','zh-Hans',/已使用的商品/,/중고품/g,'이미 사용한 상품',/二手|旧货/],
 ['shipment-ko','ko',/선적.*(?:선하증권|잔금)|(?:선하증권|잔금).*선적/,/发货/g,'装运',/발송|배송/],
 ['shipment-zh','zh-Hans',/装运.*提单|提单.*装运/,/배송이 완료/g,'선적이 완료',/发货|配送|送达/],
 ['polite-resend','ko',/첨부\s*파일.*다시\s*보내\s*주실\s*수\s*있을까요/,/你能重新发送吗/g,'能否麻烦您重新发送一下',/반말|친구/]
];
const number='(\\d+(?:\\.\\d+)?)';
function weights(t,lang){const re=lang==='ko'?new RegExp('(총\\s*중량|순\\s*중량)(?:은|이|는|가|:)?\\s*'+number+'\\s*(?:kg|킬로그램)','gi'):new RegExp('(毛重|净重)\\s*(?:为|是|:|：)?\\s*'+number+'\\s*(?:kg|公斤|千克)','gi');return [...t.matchAll(re)].map(m=>({kind:/총|毛/.test(m[1])?'gross':'net',value:Number(m[2])}));}
export function semanticQuality({text,source,output}){
 const changes=[],warnings=[];
 if(single(text)&&single(output))for(const [id,lang,gate,pattern,replacement,exclude] of concepts){if(source!==lang||!gate.test(text)||exclude.test(text)||(output.match(pattern)||[]).length!==1)continue;output=output.replace(pattern,replacement);changes.push(id);}
 const expected=weights(text,source),target=source==='ko'?'zh-Hans':'ko';
 if(expected.length){
 // Recover labels only when the exact ordered two-weight structure is unambiguous.
 if(source==='ko'&&single(text)&&single(output)&&expected.length===2&&expected[0].kind==='gross'&&expected[1].kind==='net'&&expected[0].value!==expected[1].value&&weights(output,target).length===0){
 const re=new RegExp('重\\s*'+number+'\\s*(公斤|千克|kg)[，,]\\s*重\\s*'+number+'\\s*(公斤|千克|kg)','gi');const matches=[...output.matchAll(re)];if(matches.length===1&&Number(matches[0][1])===expected[0].value&&Number(matches[0][3])===expected[1].value&&!/毛重|净重/.test(output)){output=output.replace(re,(_m,a,u,b,v)=>'毛重为'+a+u+'，净重为'+b+v);changes.push('weight-labels');}}
 const actual=weights(output,target);if(expected.some(e=>!actual.some(a=>a.kind===e.kind&&a.value===e.value)))warnings.push('총중량·순중량과 수치 연결 확인');
 }
 if(source==='zh-Hans'&&/这附近|附近/.test(text)&&!/근처|주변|인근|가까운/.test(output)){
  // Restore only an explicit initial locative in an affirmative existential question.
  // Do not infer location for mixed sentences, quoted text, negation or other locatives.
  if(/^\s*(?:请问)?这附近有[^，,；;。！？!?\n"“”「」]{1,40}吗[？?]\s*$/u.test(text)&&!/[不没无]|有没有|还|只/.test(text)&&single(output)&&/^[가-힣][가-힣\s]{0,80}(?:있나요|있습니까|있어요|있을까요)[?？]$/u.test(output.trim())&&!/여기|저기|거기|어디|있지|없|에서|에\s/.test(output)){output="이 근처에 "+output.trim();changes.push("explicit-nearby-location");}
  else warnings.push('장소 범위 확인');
 }
 if(source==='ko'&&/아니라/.test(text)&&!/而是|而非|不是|并非/.test(output))warnings.push('부정·대조 관계 확인');
 if(source==='ko'&&/검토할 수 있/.test(text)&&/您可以查看|你可以查看/.test(output))warnings.push('검토 주체 및 행위 확인');
 return {text:output,changes,warnings};
}

