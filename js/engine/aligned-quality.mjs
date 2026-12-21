import {splitSentences} from "./sentence-translation.mjs?v=151";
import {sameNumericValues} from "./numeric-quality.mjs?v=151";
// Source-anchored semantic roles. Match a local construction, never a reference sentence.
const rules=[
 ["whether-not-if","ko",/((?:참석|참여|방문|회신|출국|출근|입금|납품)\s*여부).*?(?:알려|회신|답변)/u,/如果您(参加|参与|访问|回复|出境|上班|付款|交货)，请告诉(我们|我)/gu,(_,action,who)=>"请告诉"+who+"您是否"+action],
 ["cost-responsibility","zh-Hans",/(?:费用|运费|手续费|关税|成本)[^。！？?]{0,10}由谁承担/u,/누구에게 책임이 있습니까/gu,"누가 부담합니까"],
 ["document-transmission","zh-Hans",/(?:发一下|发送|发给|寄给|发来|发一份)[^。！？?]{0,20}(?:版本|文件|附件|修订版|修改稿|资料)/u,/(게시|공개)할 수 있습니까/gu,"보내 주실 수 있습니까"]
];
const forbidden=/[“”‘’「」『』"'\n]|https?:\/\//u;
const complete=t=>/[。！？.!?]$/u.test(t.trim());
const q=t=>(t.match(/[?？]/gu)||[]).length;
export function alignedQuality({text,source,output}){
 const unchanged={text:output,changes:[]};
 if(forbidden.test(text+output))return unchanged;
 const target=source==="ko"?"zh-Hans":"ko";
 const a=splitSentences(text,source),b=splitSentences(output,target);
 if(!a.length||a.length!==b.length||a.length>10||a.join("")!==text||b.join("")!==output||a.some((s,i)=>!complete(s)||!complete(b[i])||q(s)!==q(b[i])))return unchanged;
 const changes=[];
 for(let i=0;i<a.length;i++){
  for(const [id,lang,context,wrong,replacement] of rules){
   if(lang!==source||!context.test(a[i])||[...b[i].matchAll(new RegExp(wrong.source,wrong.flags))].length!==1)continue;
   // Do not convert a genuinely conditional source, public posting, or mixed-topic reference.
   if(id==="whether-not-if"){
    if(/만약|경우|한다면|하시면|하면/u.test(a[i]))continue;
    const map={참석:"参加",참여:"参与",방문:"访问",회신:"回复",출국:"出境",출근:"上班",입금:"付款",납품:"交货"};
    const sourceAction=a[i].match(context)?.[1].replace(/\s*여부$/u,"");
    const targetAction=[...b[i].matchAll(new RegExp(wrong.source,wrong.flags))][0]?.[1];
    if(map[sourceAction]!==targetAction)continue;
   }
   if(id==="document-transmission"&&/发布|公布|公开|发表/u.test(a[i]))continue;
   const next=b[i].replace(wrong,replacement);
   if(sameNumericValues(b[i],next)){b[i]=next;changes.push(id);}
  }
 }
 return {text:b.join(""),changes:[...new Set(changes)]};
}
