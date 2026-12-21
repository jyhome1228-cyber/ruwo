// Only align complete sentences when both sides have the same count.
const breaks=/[^。！？!?\n.]*(?:[。！？!?]+|\.(?!\d)|\n+|$)/gu;
const quote=/["“”‘’「」『』`]|https?:\/\//u;
function segments(t){return t.match(breaks)?.filter(s=>s.length)||[];}
export function registerQuality({text,source,output}){
 const changes=[];
 // Preserve quotations, URLs, decimals and formatting-sensitive material.
 if(source!=="ko"||quote.test(text)||quote.test(output))return {text:output,changes};
 const a=segments(text),b=segments(output);
 if(a.join("")===text&&b.join("")===output&&a.length===b.length){
  for(let i=0;i<a.length;i++){
   // Standalone confirmation request: not a physical inspection instruction.
   if(/^\s*확인\s*(?:부탁드려요|부탁드립니다|부탁합니다|해\s*주세요|해\s*주시기\s*바랍니다)[.!。]?\s*$/u.test(a[i])&&/^\s*请检查[。.]?\s*$/u.test(b[i])){
    b[i]=b[i].replace("请检查","请确认");changes.push("confirmation-register");
   }
   // Generic "please let me know after checking" refers to confirmation, not inspection.
   if(/^\s*확인\s*후\s*(?:알려\s*주시겠어요|알려\s*주실\s*수\s*있나요)[?？]?\s*$/u.test(a[i])&&/^\s*检查后可以告诉我吗[?？]?\s*$/u.test(b[i])){
    b[i]=b[i].replace("检查后","确认后");changes.push("confirmation-register");
   }
  }
  output=b.join("");
 }
 // Chinese punctuation does not require an intervening ASCII space before Chinese prose.
 // Do not remove newlines or spaces before Latin identifiers, numbers or list items.
 const next=output.replace(/([。！？；，]) +(?=\p{Script=Han})/gu,"$1");
 if(next!==output){output=next;changes.push("zh-punctuation-spacing");}
 return {text:output,changes};
}
