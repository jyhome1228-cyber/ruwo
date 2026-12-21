import {sameNumericValues,numericTokens} from "./numeric-quality.mjs?v=151";
const units=new Map(Object.entries({
 "人民币":"CNY","元":"CNY","위안":"CNY","CNY":"CNY","RMB":"CNY",
 "美元":"USD","미국 달러":"USD","달러":"USD","USD":"USD","$":"USD",
 "韩元":"KRW","韩国元":"KRW","원":"KRW","KRW":"KRW",
 "日元":"JPY","엔":"JPY","JPY":"JPY","欧元":"EUR","유로":"EUR","EUR":"EUR",
 "港币":"HKD","港元":"HKD","홍콩 달러":"HKD","HKD":"HKD"
}));
const unit=[...units.keys()].filter(x=>x!=="$").sort((a,b)=>b.length-a.length).join("|");
const number="[+-]?(?:\\d{1,3}(?:,\\d{3})+|\\d+)(?:\\.\\d+)?";
const scales={만:4,천:3,백:2};
// Decimal-string normalization avoids floating-point rounding on large amounts.
function canonical(number,scale){
 const raw=number.replace(/,/g,""),negative=raw.startsWith("-");
 const [whole,fraction=""]=raw.replace(/^[+-]/,"").split(".");
 const digits=whole+fraction,point=whole.length+(scales[scale]||0);
 const a=(digits.slice(0,point)+"0".repeat(Math.max(0,point-digits.length))).replace(/^0+(?=\d)/,"");
 const b=digits.slice(point).replace(/0+$/,"");
 return (negative&&(a!=="0"||b)?"-":"")+a+(b?"."+b:"");
}
const spelling={ko:{CNY:"위안",USD:"달러",KRW:"원",JPY:"엔",EUR:"유로",HKD:"홍콩 달러"},"zh-Hans":{CNY:"元",USD:"美元",KRW:"韩元",JPY:"日元",EUR:"欧元",HKD:"港元"}};
function extract(text){
 const re=new RegExp("(?<![A-Za-z0-9.,])(?:(USD|CNY|RMB|KRW|JPY|EUR|HKD|\\$)\\s*("+number+")|("+number+")\\s*([만천백])?\\s*("+unit+"))(?![A-Za-z0-9])","gu");
 return [...text.matchAll(re)].map(m=>({start:m.index,end:m.index+m[0].length,number:m[2]||m[3],scale:m[4]||"",currency:units.get(m[1]||m[5]),symbol:m[1]==="$",value:canonical(m[2]||m[3],m[4]||"")}));
}
function residual(text,slots){let rest=text;for(const s of [...slots].reverse())rest=rest.slice(0,s.start)+" "+rest.slice(s.end);return rest;}
const equivalent=(a,b)=>a.length===b.length&&a.every((x,i)=>x.currency===b[i].currency&&x.value===b[i].value);
export function currencyQuality({text,source,output}){
 const a=extract(text),b=extract(output),changes=[],warnings=[];
 if(!a.length)return {text:output,changes,warnings,numericEquivalent:false};
 const target=source==="ko"?"zh-Hans":source==="zh-Hans"?"ko":null;
 const sensitive=/["“”‘’「」『』`]|https?:\/\/|환산|환율|换算|兑换|汇率/u;
 // Recover one isolated explicitly labelled amount only; no inferred conversions or multi-amount alignment.
 if(target&&a.length===1&&b.length===1&&!equivalent(a,b)&&!a[0].scale&&!a[0].symbol&&!sensitive.test(text)&&!sensitive.test(output)&&!/[0-9]/u.test(residual(text,a))&&!/[0-9]/u.test(residual(output,b))&&!a[0].value.startsWith("-")&&!b[0].value.startsWith("-")){
  const s=b[0];output=output.slice(0,s.start)+a[0].number+spelling[target][a[0].currency]+output.slice(s.end);changes.push("explicit-currency-amount-preservation");
 }
 // Multiple amounts: restore currency labels only when the ordered values match exactly,
 // each amount is unique, all source labels are explicit, and unrelated numbers agree.
 else if(target&&a.length>1&&a.length===b.length&&!equivalent(a,b)&&!sensitive.test(text)&&!sensitive.test(output)
  &&a.every((x,i)=>!x.symbol&&!x.value.startsWith("-")&&x.value===b[i].value)
  &&new Set(a.map(x=>x.value)).size===a.length
  &&JSON.stringify(numericTokens(residual(text,a)))===JSON.stringify(numericTokens(residual(output,b)))){
  for(let i=b.length-1;i>=0;i--){
   if(a[i].currency===b[i].currency)continue;
   const slot=b[i],amount=a[i].scale?a[i].value:a[i].number;
   output=output.slice(0,slot.start)+amount+spelling[target][a[i].currency]+output.slice(slot.end);
   changes.push("aligned-currency-label-preservation");
  }
 }
 const c=extract(output),same=equivalent(a,c);
 if(!same)warnings.push("금액·통화 단위 보존 확인");
 return {text:output,changes,warnings,numericEquivalent:same&&sameNumericValues(residual(text,a),residual(output,c))};
}

export function comparableNumericTokens(text){
 const slots=extract(text);
 return [...numericTokens(residual(text,slots)),...slots.map(s=>s.currency+":"+String(s.value))];
}
