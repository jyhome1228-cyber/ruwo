// Conservative relation checks: cues are evidence, not proof of semantic correctness.
const simple=t=>!/[。！？!?\n“”‘’「」『』"]|\.(?!\d)/u.test(t.trim().replace(/[。！？.!?]+$/u,""));
const neg={ko:/않|아니|아닙|없|(?<!잘)못(?:\s|(?=먹|마시|가|하|보|쓰|받))|불가|금지|미만|제외|안\s|지\s*말|지\s*마/,zh:/不(?!便|良|错)|没|未|无|勿|禁止|低于|不足|除外/};
export function relationQuality({text,source,output}){
 const changes=[],warnings=[];
 const ko=source==="ko";
 if(simple(text)&&simple(output)&&ko){
  // Postponement destination: only when both source events are explicit, never invent a date.
  if(/취소된?\s*(?:것이\s*)?아니라/.test(text)&&/연기/.test(text)){
   const m=text.match(/(다음\s*주|이번\s*주|다음\s*달|내일|모레)로\s*연기/);
   const dates={"다음주":"下周","이번주":"本周","다음달":"下个月","내일":"明天","모레":"后天"};
   const date=m&&dates[m[1].replace(/\s/g,"")];
   if(date){
    const re=new RegExp("(没有取消|并未取消)[，,]\\s*但\\s*"+date+"被推迟了");
    const next=output.replace(re,"$1，而是推迟到了"+date);
    if(next!==output){output=next;changes.push("postponement-destination");}
   }
  }
 }
 const a=ko?neg.ko:neg.zh,b=ko?neg.zh:neg.ko;
 if(a.test(text)&&!b.test(output))warnings.push("부정 또는 제한 조건 보존 확인");
 const sourceContrast=ko?/아니라/.test(text):/(?:不是|并非|并没有|没有).{1,50}而是/s.test(text);
 const targetContrast=ko?/(?:不是|并非|没有|并未|并没有).{1,50}(?:而是|而非)/s.test(output):/아니라|않고|않았지만|않지만/.test(output);
 if(sourceContrast&&!targetContrast)warnings.push("부정·대조 관계 확인");
 // Only explicit condition markers; not every Korean -면 suffix denotes a condition.
 const condition=ko?/만약|경우에만|않았다면|않으면|미만이면|이상이면/.test(text):/如果|若|只有.{1,40}才|除非/.test(text);
 const targetCondition=ko?/如果|若|只要|只有|除非|时|的话|则|才/.test(output):/만약|경우|다면|으면|하면|때|한해서|해야만|라면/.test(output);
 if(condition&&!targetCondition)warnings.push("조건과 결과의 연결 확인");
 const sourceExclusive=ko?/경우에만|때에만|해야만/.test(text):/只有.{1,40}才|除非/.test(text);
 const targetExclusive=ko?/只有|仅在|才|除非/.test(output):/에만|해야만|한해서|아니면|않는 한/.test(output);
 if(sourceExclusive&&!targetExclusive)warnings.push("필수 조건 및 적용 범위 확인");
 // Explicit first-person plural only, never infer a subject from omitted Korean pronouns.
 if(ko&&/저희가|우리가|저희는|우리는/.test(text)&&/您|你们/.test(output)&&!/我们|我方|本公司/.test(output))warnings.push("행위 주체 확인");
 if(!ko&&/我们|我方/.test(text)&&/당신|귀하|귀사/.test(output)&&!/우리|저희|당사/.test(output))warnings.push("행위 주체 확인");
 return {text:output,changes,warnings:[...new Set(warnings)]};
}

