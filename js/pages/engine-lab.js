import {protectedGlossaryCandidate} from "../engine/protected-glossary-experiment.mjs?v=1";
import {PRACTICAL_CASES} from "../../data/practical-cases.mjs?v=1";
import {QUALITY_GENERALIZATION_CASES} from "../../data/quality-generalization-cases.mjs?v=151";
import {createModelLoader} from "../engine/model-loader.mjs?v=151";
import {countCharacters} from "./translation-state.mjs?v=151";
import {translateSegments} from "../engine/sentence-translation.mjs?v=151";
import {CASES} from "../../data/benchmark-cases.mjs?v=151";
import {HOLDOUT_CASES} from "../../data/holdout-cases.mjs?v=151";
import {CHALLENGE_CASES} from "../../data/challenge-cases.mjs?v=151";
import {runBenchmark,latencySummary} from "../engine/benchmark.mjs?v=151";
import {createNativeTranslator} from "../engine/native-translator.mjs?v=151";
import {translateWithQuality} from "../engine/translation-pipeline.mjs?v=18.1";
import {ENGINE_COMPARISON_CASES} from "../../data/engine-comparison-cases.mjs?v=151";
import {segmentedNative} from "../engine/segmented-native.mjs?v=151";
import {contextCandidate} from "../engine/business-context.mjs?v=16";
const batchNative=createNativeTranslator();
const $=id=>document.getElementById(id), modes=["whole","split","chrome"];
const batchModes=[...modes,"native-raw","native-split","native-glossary","native-context"];
const isNative=m=>m==="chrome"||m.startsWith("native-");
const outputs={whole:"",split:"",chrome:""};
let busy=null,generation=0,availability=null,chromeSession=null,chromeAbort=null;
let batchDataset="ruwo-holdout-30-v1";
let batchRows=[],batchAbort=null,batchSessions=new Map();
const pair=()=>({source:$("direction").value,target:$("direction").value==="ko"?"zh-Hans":"ko"});
const options=()=>({sourceLanguage:pair().source,targetLanguage:pair().target});
const availableAPI=()=>globalThis.Translator;
function render(){
 $("prepare-ko").disabled=!!busy||!batchNative.supported||!$("batch-consent").checked||batchNative.ready("ko","zh-Hans");$("prepare-zh").disabled=!!busy||!batchNative.supported||!$("batch-consent").checked||batchNative.ready("zh-Hans","ko");
 const selected=batchModes.filter(m=>$("batch-"+m).checked);
 $("batch-run").disabled=!!busy||loader.status==="loading"||!selected.length||selected.some(m=>!isNative(m)&&loader.status!=="ready")||(selected.some(isNative)&&(!batchNative.supported||!$("batch-consent").checked||!batchNative.ready("ko","zh-Hans")||!batchNative.ready("zh-Hans","ko")));
 $("batch-stop").disabled=busy!=="batch";$("batch-export").disabled=!!busy||!batchRows.length;
 for(const k of ["batch-size",...batchModes.map(m=>"batch-"+m),"batch-consent"])$(k).disabled=!!busy;
 const ready=loader.status==="ready",loading=loader.status==="loading",valid=$("input").value.trim()&&countCharacters($("input").value)<=200;
 $("consent").disabled=loading||ready||!!busy;$("load").disabled=!$("consent").checked||loading||ready||!!busy;$("cancel").disabled=!loading&&!ready&&!busy;
 for(const id of ["direction","sample","input","regression","chrome-check","chrome-consent"])$(id).disabled=!!busy;
 $("count").textContent=countCharacters($("input").value)+" / 200자";
 for(const mode of modes){$(mode+"-run").disabled=!!busy||!valid||(mode==="chrome"?(!availableAPI()||availability===null||availability==="unavailable"||(availability!=="available"&&!$("chrome-consent").checked)):!ready);$(mode+"-copy").disabled=!!busy||!outputs[mode];}
}
function clearResults(){generation++;for(const m of modes){outputs[m]="";$(m+"-output").textContent="실행 결과가 여기에 표시됩니다.";$(m+"-status").textContent="";}}
function resetChrome(){chromeSession?.destroy?.();chromeSession=null;availability=null;$("chrome-consent").checked=false;$("chrome-availability").textContent="지원 확인을 눌러 주세요.";}
function stop(){batchNative.reset();$("batch-ready").textContent="양방향 모델 준비 필요";if(busy==="batch"){$("batch-status").textContent="중단됨 · "+batchRows.length+"개 결과 유지";}batchAbort?.abort();batchAbort=null;for(const s of batchSessions.values())s.destroy?.();batchSessions.clear();generation++;chromeAbort?.abort();chromeAbort=null;chromeSession?.destroy?.();chromeSession=null;busy=null;loader.cancel();render();}
const loader=createModelLoader({onState:s=>{
 $("model-status").textContent=({idle:"모델 미실행",loading:"모델 준비 중",ready:"M2M100 모델 준비 완료",error:s.message||"모델 준비 실패"})[s.status];
 $("progress").hidden=s.status!=="loading";
 if(s.status==="loading"&&s.total>0){$("progress").max=s.total;$("progress").value=Math.min(s.loaded,s.total);$("file-progress").textContent=s.file+" · "+Math.round(s.loaded/s.total*100)+"% (현재 파일)";}else{$("progress").removeAttribute("value");$("file-progress").textContent="";}
 render();
}});
$("consent").addEventListener("change",render);$("load").addEventListener("click",()=>loader.load($("consent").checked));$("cancel").addEventListener("click",stop);
$("direction").addEventListener("change",()=>{clearResults();resetChrome();$("input").lang=pair().source;render();});
$("sample").addEventListener("click",()=>{clearResults();$("input").value=pair().source==="ko"?"납품 일정을 확인해 주세요.":"请确认一下交货日期。";render();});
$("regression").addEventListener("click",()=>{if(pair().source!=="zh-Hans"){$("direction").value="zh-Hans";resetChrome();}clearResults();$("input").lang="zh-Hans";$("input").value="我是韩国人，你是哪国人？你会说中文吗？";render();});
$("input").addEventListener("input",()=>{clearResults();render();});
$("chrome-consent").addEventListener("change",render);
$("chrome-check").addEventListener("click",async()=>{
 const id=++generation;busy="check";render();try{
 const api=availableAPI();const value=api?await api.availability(options()):"unavailable";
 if(id!==generation)return;availability=value;$("chrome-availability").textContent=({available:"사용 가능",downloadable:"다운로드 필요 — 동의 후 실행",downloading:"모델 다운로드 중 — 동의 후 실행",unavailable:"이 기기 또는 언어 조합에서 사용 불가"})[value]||"지원 상태: "+value;
 }catch{if(id===generation){availability="unavailable";$("chrome-availability").textContent="지원 확인 실패";}}finally{if(id===generation){busy=null;render();}}
});
for(const mode of modes){
 $(mode+"-run").addEventListener("click",async()=>{
 if($(mode+"-run").disabled)return;
 const id=++generation;busy=mode;outputs[mode]="";$(mode+"-output").textContent="";const status=$(mode+"-status");status.textContent="처리 중…";render();
 const request={text:$("input").value,...pair()};let start=performance.now(),count=null;
 try{
 let result;
 if(mode==="chrome"){
 chromeAbort=new AbortController();
 if(!chromeSession){
 const api=availableAPI();
 const session=await api.create({...options(),signal:chromeAbort.signal,monitor(m){m.addEventListener("downloadprogress",e=>{if(id===generation)status.textContent="Chrome 모델 준비 · "+Math.round(e.loaded*100)+"%";});}});
 if(id!==generation){session.destroy?.();return;}chromeSession=session;
 }
 start=performance.now();status.textContent="번역 처리 중…";const q=await translateWithQuality({...request,signal:chromeAbort.signal,translate:r=>chromeSession.translate(r.text,{signal:r.signal})});result=q.text;
 }else if(mode==="split"){
 const r=await translateSegments({...request,translate:req=>loader.translate(req),isCurrent:()=>id===generation});result=r.text;count=r.count;
 }else result=await loader.translate(request);
 if(id!==generation)return;if(typeof result!=="string"||!result.trim())throw new Error("빈 번역 결과");
 outputs[mode]=result;$(mode+"-output").lang=request.target;$(mode+"-output").textContent=result;status.textContent="번역 완료 · "+((performance.now()-start)/1000).toFixed(2)+"초"+(count===null?"":" · "+count+"개 문장");
 }catch(e){if(id===generation)status.textContent=e.message||"실행 실패";}
 finally{if(id===generation){busy=null;chromeAbort=null;render();}}
 });
 $(mode+"-copy").addEventListener("click",async()=>{try{await navigator.clipboard.writeText(outputs[mode]);$(mode+"-status").textContent="결과 복사 완료";}catch{$(mode+"-status").textContent="복사 실패 — 직접 선택해 복사하세요.";}} );
}
function appendRow(row){
 const card=document.createElement("article");card.className="lab-result";card.dataset.qualityVersion=row.qualityVersion||"";
 for(const value of [row.id+" · "+row.category+" · "+row.mode+" · "+row.status, "원문: "+row.text,"참조: "+row.reference,"출력: "+(row.output||row.error||""),row.raw!==undefined?"보정 전: "+row.raw:"",row.changes?.length?"보정 규칙: "+row.changes.join(", "):"",row.warnings?.length?"검토 필요: "+row.warnings.join(", "):"",row.retry?.sourceVariant?"명확화한 원문 (실험): "+row.retry.sourceVariant:"",row.retry?.candidate?"추가 번역 후보 ("+(row.retry.decision==="adopt-verified-insertion"?"검증 후 자동 채택":"자동 채택 안 함") + "): "+row.retry.candidate:"",row.ms===null?"시간 미측정":"번역 "+row.ms.toFixed(1)+"ms",row.flags?"숫자 검토: 누락 "+(row.flags.missing.join(", ")||"없음")+" / 추가 "+(row.flags.extra.join(", ")||"없음"):""]){const p=document.createElement("p");p.textContent=value;card.append(p);}
 if(row.status==="ok"){const label=document.createElement("label");label.textContent="수동 종합 평가 ";const select=document.createElement("select");select.className="field";for(const [v,t] of [["unreviewed","미평가"],["pass","통과"],["minor","개선 필요"],["fail","불합격"]]){const o=document.createElement("option");o.value=v;o.textContent=t;select.append(o);}select.addEventListener("change",()=>{row.review=select.value;summary();});label.append(select);card.append(label);}
 $("batch-results").append(card);
}
function summary(){
 $("batch-summary").textContent=batchModes.filter(m=>batchRows.some(x=>x.mode===m)).map(m=>{const r=batchRows.filter(x=>x.mode===m),ok=r.filter(x=>x.status==="ok");const timing=latencySummary(ok.map(x=>x.ms));const avg=timing?.mean??null;return m+": 성공 "+ok.length+"/"+r.length+", 평균 "+(avg===null?"—":avg+"ms")+", P50 "+(timing?timing.p50+"ms":"—")+", P95 "+(timing?timing.p95+"ms":"—")+", 최대 "+(timing?timing.max+"ms":"—")+", 수동 통과 "+r.filter(x=>x.review==="pass").length+", 미평가 "+ok.filter(x=>x.review==="unreviewed").length;}).join(" | ");
}
for(const k of ["batch-size",...batchModes.map(m=>"batch-"+m),"batch-consent"])$(k).addEventListener("change",render);
for(const [button,source,target] of [["prepare-ko","ko","zh-Hans"],["prepare-zh","zh-Hans","ko"]]){
 $(button).addEventListener("click",async()=>{if($(button).disabled)return;const id=++generation;busy="prepare";batchAbort=new AbortController();const signal=batchAbort.signal;render();try{await batchNative.prepare(source,target,{signal,onProgress:p=>{if(id===generation)$("batch-ready").textContent="모델 준비 "+Math.round(p*100)+"%";}});if(id===generation)$("batch-ready").textContent="한→중 "+(batchNative.ready("ko","zh-Hans")?"준비 완료":"미준비")+" / 중→한 "+(batchNative.ready("zh-Hans","ko")?"준비 완료":"미준비");}catch(e){if(id===generation)$("batch-ready").textContent="준비 실패: "+e.message;}finally{if(id===generation){busy=null;batchAbort=null;render();}}});
}
$("batch-stop").addEventListener("click",stop);
$("batch-run").addEventListener("click",async()=>{
 if($("batch-run").disabled)return;
 const selected=batchModes.filter(m=>$("batch-"+m).checked),scope=$("batch-size").value,cases=scope==="practical"?PRACTICAL_CASES:scope==="generalization"?QUALITY_GENERALIZATION_CASES:scope==="compare"?ENGINE_COMPARISON_CASES:scope==="10"?CASES.filter(c=>c.id.split("-")[1]==="1"):scope==="holdout"?HOLDOUT_CASES:scope==="all"?[...CASES,...HOLDOUT_CASES]:scope==="challenge"?CHALLENGE_CASES:scope==="full"?[...CASES,...HOLDOUT_CASES,...CHALLENGE_CASES]:CASES;
 batchDataset=({practical:"ruwo-practical-80-v1",generalization:"ruwo-generalization-12-v15",compare:"ruwo-engine-comparison-20-v13",10:"ruwo-smoke-10-v1",60:"ruwo-initial-60-v1",holdout:"ruwo-holdout-30-v1",all:"ruwo-combined-90-v1",challenge:"ruwo-challenge-20-v9",full:"ruwo-combined-110-v9"})[scope];
 const id=++generation;busy="batch";batchRows=[];batchAbort=new AbortController();const signal=batchAbort.signal;
 $("batch-results").replaceChildren();$("batch-progress").max=cases.length*selected.length;$("batch-progress").value=0;$("batch-status").textContent="평가 준비 중";render();summary();
 const unsupported=new Set();
 try{await runBenchmark({cases,modes:selected,isCurrent:()=>id===generation,onRow:(row,n)=>{batchRows.push(row);appendRow(row);$("batch-progress").value=n;$("batch-status").textContent=n+" / "+$("batch-progress").max+" 실행 완료";summary();},translate:async(c,m)=>{
 let session,start;
 if(m==="native-context"){const start=performance.now();const r=await contextCandidate({text:c.text,source:c.source,target:c.target,signal,translate:r=>batchNative.translate(r)});return {...r,ms:performance.now()-start};}
 if(m==="native-glossary"){const start=performance.now();const r=await protectedGlossaryCandidate({text:c.text,source:c.source,signal,translate:(text,signal)=>batchNative.translate({text,source:c.source,target:c.target,signal})});return {...r,ms:performance.now()-start};}
 if(m==="native-raw"||m==="native-split"){
 start=performance.now();const request={text:c.text,source:c.source,target:c.target,signal};const text=m==="native-raw"?await batchNative.translate(request):(await segmentedNative({...request,translate:r=>batchNative.translate(r)})).text;return {text,ms:performance.now()-start};
 }
 if(m==="chrome"){
 start=performance.now();const quality=await translateWithQuality({text:c.text,source:c.source,target:c.target,signal,translate:r=>batchNative.translate(r)});return {...quality,ms:performance.now()-start};
 }
 start=performance.now();const request={text:c.text,source:c.source,target:c.target};
 const text=m==="split"?(await translateSegments({...request,translate:r=>loader.translate(r),isCurrent:()=>id===generation})).text:await loader.translate(request);return {text,ms:performance.now()-start};
 }});if(id===generation)$("batch-status").textContent="일괄 실행 완료 · "+batchRows.length+"개 기록";
 }finally{if(id===generation){for(const s of batchSessions.values())s.destroy?.();batchSessions.clear();batchAbort=null;busy=null;render();}}
});
$("batch-export").addEventListener("click",()=>{const blob=new Blob([JSON.stringify({dataset:batchDataset,createdAt:new Date().toISOString(),rows:batchRows},null,2)],{type:"application/json"});const url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download="ruwo-benchmark.json";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);});
window.addEventListener("pagehide",stop);$("input").lang="ko";render();

