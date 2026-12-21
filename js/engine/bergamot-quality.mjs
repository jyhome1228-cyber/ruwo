// Source-gated post-edits for systematic pivot artifacts, not a replacement dictionary.
export function improveBergamot({text,source,output}){
 let value=output;const changes=[],warnings=[];
 const single=!/[。！？!?\n]|\.(?!\d)/u.test(text.trim().replace(/[。！？.!?]+$/u,""));
 const quoted=/["“”‘’「」『』]/u.test(text);
 const replace=(rule,pattern,replacement)=>{const next=value.replace(pattern,replacement);if(next!==value){value=next;changes.push(rule);}};
 if(source==="ko"){
  if(single&&!quoted&&/배송비|택배비/.test(text)&&!/해운|선박|운송업/.test(text))replace("shipping-cost-zh",/航运(?=\s*(?:费|[\d,]))(?:费)?/g,"运费");
  if(/밥\s*(?:은|을)?\s*먹었/.test(text)&&!/吃[过了]|吃饭|吃完/.test(value))warnings.push("식사 여부·시제 표현 확인");
 }else if(source==="zh-Hans"){
  if(single&&!quoted&&/运费|邮费|配送费/.test(text)&&!/货物|货品|货运/.test(text)){replace("shipping-cost-ko-topic",/화물은/g,"배송비는");replace("shipping-cost-ko-subject",/화물이/g,"배송비가");replace("shipping-cost-ko",/화물(?=의|\s|$)/g,"배송비");}
  if(single&&!quoted)replace("clock-spacing",/(\d)\s+시까\s+지/g,"$1시까지");
  if(/(?:他妈的|操你妈|妈的|混蛋|王八蛋)/u.test(text)&&!/씨발|시발|젠장|빌어먹|개새끼|망할|좆/u.test(value))warnings.push("비속어 강도·말투 확인");
  if(/吃饭了[吗没]|吃过饭[吗没]/u.test(text)&&/먹어본 적/.test(value))warnings.push("식사 여부·시제 표현 확인");
 }
 return {text:value,changes,warnings};
}
