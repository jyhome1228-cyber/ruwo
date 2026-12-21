// Normalize only unambiguous clock-hour expressions, not arbitrary number words.
const chineseDigits="零一二三四五六七八九";
function chineseHour(value){
 if(/^\d{1,2}$/.test(value))return Number(value);
 if(value==="两")return 2;
 if(value==="十")return 10;
 if(value.includes("十")){
  const [a,b]=value.split("十");
  const tens=a?chineseDigits.indexOf(a):1,ones=b?chineseDigits.indexOf(b):0;
  return tens>0&&ones>=0?tens*10+ones:NaN;
 }
 return chineseDigits.indexOf(value);
}
export function numericTokens(text){
 let t=text.normalize("NFKC");
 // Ignore fractional points, prices, score units and other uses of 点.
 t=t.replace(/(上午|下午|早上|晚上|凌晨|中午)(\s*)([零一二两三四五六七八九十]{1,3}|\d{1,2})(?:点钟|点)(?![\d零一二两三四五六七八九十])/gu,(all,p,space,n)=>{
  const h=chineseHour(n);return h>=1&&h<=12?p+space+h+"点":all;
 });
 // :00 is equivalent to a whole hour only in a valid clock expression.
 t=t.replace(/(?<![\d.:])([01]?\d|2[0-3]):00(?![\d.:])/gu,"$1");
 return t.match(/\d+(?:[.,]\d+)*/gu)||[];
}
export function sameNumericValues(a,b){
 return JSON.stringify(numericTokens(a).sort())===JSON.stringify(numericTokens(b).sort());
}
