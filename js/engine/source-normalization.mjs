// Experimental source variants. No reference sentences or inferred subjects.
const rules=[
 ["walk-zh","zh-Hans",/走到(?=[^。！？!?\n]{1,40}(?:多久|多长时间))/u,"步行到","도보 이동 의미 확인"],
 ["shipment-ko","ko",/선적(?=\s*(?:전|후|이|을|완료))/u,"화물 선적","선적과 발송 구분 확인"],
 ["nearby-zh","zh-Hans",/这附近/u,"这里附近","장소 범위 확인"]
];
export function sourceVariant({text,source,warnings}){
 if(/["“”‘’「」『』'\n]/u.test(text))return null;
 for(const [id,lang,pattern,replacement,warning] of rules){
  if(source!==lang||!warnings.includes(warning)||!pattern.test(text))continue;
  if(id==="shipment-ko"&&/화물\s*선적|여객|발송|배송/.test(text))continue;
  const variant=text.replace(pattern,replacement);
  if(variant!==text&&Array.from(variant).length<=200)return {id,text:variant};
 }
 return null;
}
