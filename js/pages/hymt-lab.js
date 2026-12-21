import {createModelLoader} from "../engine/model-loader.mjs?v=20";
import {createNativeTranslator} from "../engine/native-translator.mjs?v=151";
import {translateWithQuality} from "../engine/translation-pipeline.mjs?v=22";
import {runBenchmark,latencySummary} from "../engine/benchmark.mjs?v=151";
import {PRACTICAL_CASES} from "../../data/practical-cases.mjs?v=1";
import {HOLDOUT_V17} from "../../data/holdout-v17.mjs?v=17";
import {HYMT} from "../engine/hymt-config.mjs?v=20";
import {precisionWarnings} from "../engine/precision-v18.mjs?v=19";
import {glossaryHints} from "../../data/ruwo-glossary-v18.mjs?v=18";
import {glossaryHintsV19} from "../../data/ruwo-glossary-v19.mjs?v=19";
import {engineAdvice} from "../engine/engine-advice-v19.mjs?v=19";
import {glossaryHintsV20} from "../../data/ruwo-glossary-v20.mjs?v=20";
import {contextWarningsV20} from "../engine/context-v20.mjs?v=20";
const $=id=>document.getElementById(id),native=createNativeTranslator();
let busy=false,generation=0,rows=[],batchScope="",controller=null,gpu=false;
const pair=()=>({source:$("direction").value,target:$("direction").value==="ko"?"zh-Hans":"ko"});
// HTML and JS files can be cached independently. Only bind modes present in the active HTML.
const modeDefinitions=[["chrome","mode-native","native-output"],["hymt","mode-hy","hy-output"],["hymt-glossary","mode-glossary","glossary-output"],["hymt-v19","mode-v19","v19-output"],["hymt-v20","mode-v20","v20-output"]];
const modes=modeDefinitions.filter(([,control,output])=>$(control)&&$(output));
const selected=()=>modes.filter(([,control])=>$(control).checked).map(([mode])=>mode);
const setText=(id,value)=>{const el=$(id);if(el)el.textContent=value;};
const setExperimentalDisabled=()=>{for(const [mode,id] of modes){$(id).disabled=busy||(mode==="chrome"?!native.supported:!gpu);}};

const bothNative=()=>native.ready("ko","zh-Hans")&&native.ready("zh-Hans","ko");
const loader=createModelLoader({workerFactory:()=>new Worker(new URL("../engine/hymt-worker.js?v=20",import.meta.url),{type:"module"}),
 onState:s=>{
 $("hy-status").textContent=({idle:"모델 미실행",loading:"모델 준비 중",ready:"Hy-MT2 준비 완료 (실제 번역 검증 전)",error:s.message||"모델 준비 실패"})[s.status];
 $("hy-progress").hidden=!(s.status==="loading"&&s.total>0);
 if(s.status==="loading"&&s.total>0){$("hy-progress").max=s.total;$("hy-progress").value=Math.min(s.loaded,s.total);$("hy-status").textContent=s.file+" · "+Math.round(s.loaded/s.total*100)+"%";}
 render();
 }});
function render(){
 const loading=loader.status==="loading",ready=loader.status==="ready",valid=$("text").value.trim()&&Array.from($("text").value).length<=200;
 $("hy-load").disabled=busy||!gpu||!$("hy-consent").checked||loading||ready;
 $("hy-stop").disabled=!busy&&!loading&&!ready;
 $("hy-consent").disabled=!gpu||busy||loading||ready;
 for(const [id,s,t] of [["prepare-ko","ko","zh-Hans"],["prepare-zh","zh-Hans","ko"]])$(id).disabled=busy||!native.supported||!$("native-consent").checked||native.ready(s,t);
 $("native-consent").disabled=busy;
 $("single").disabled=busy||!valid||!selected().length||selected().some(m=>m!=="chrome"?!ready:!$("native-consent").checked||!native.ready(pair().source,pair().target));
 $("batch").disabled=busy||!selected().length||selected().some(m=>m!=="chrome"?!ready:!$("native-consent").checked||!bothNative());
 $("export").disabled=busy||!rows.length;
 for(const id of ["direction","text","scope"])$(id).disabled=busy;
 setExperimentalDisabled();
}
async function checkGpu(){
 // Native must remain independently usable even when GPU probing never settles.
 let timer;
 try{
  const a=await Promise.race([Promise.resolve(navigator.gpu?.requestAdapter()),new Promise(resolve=>{timer=setTimeout(()=>resolve(null),5000);})]);
  gpu=!!a;setText("gpu-status",gpu?"WebGPU 어댑터 확인 — 실험 모델을 선택할 수 있습니다.":"이 브라우저에서 WebGPU를 사용할 수 없습니다. 다운로드는 시작하지 않습니다.");
 }catch{setText("gpu-status","WebGPU 확인 실패 — Chrome 번역은 별도로 이용할 수 있습니다.");}
 finally{clearTimeout(timer);render();}
}
function stop(){generation++;controller?.abort();controller=null;loader.cancel();native.reset();busy=false;$("native-status").textContent="Chrome 준비 전";$("batch-status").textContent=rows.length?"중단됨 · "+rows.length+"개 결과 유지":"실행 전";render();}
for(const id of ["hy-consent","native-consent","direction","text","scope",...modes.map(([,id])=>id)])$(id).addEventListener(id==="text"?"input":"change",()=>{
 if(id==="text"||id==="direction"){setText("advice","");for(const [, ,out] of modes)setText(out,"실행 전");}
 render();
});
$("hy-load").addEventListener("click",()=>loader.load($("hy-consent").checked));
$("hy-stop").addEventListener("click",stop);
for(const [id,source,target] of [["prepare-ko","ko","zh-Hans"],["prepare-zh","zh-Hans","ko"]])$(id).addEventListener("click",async()=>{
 const run=++generation;busy=true;controller=new AbortController();render();
 try{await native.prepare(source,target,{signal:controller.signal,onProgress:p=>{if(run===generation)$("native-status").textContent="Chrome 모델 준비 · "+Math.round(p*100)+"%";}});if(run===generation)$("native-status").textContent="한→중 "+(native.ready("ko","zh-Hans")?"완료":"미준비")+" / 중→한 "+(native.ready("zh-Hans","ko")?"완료":"미준비");}
 catch(e){if(run===generation)$("native-status").textContent=String(e.message||e);}
 finally{if(run===generation){busy=false;controller=null;render();}}
});
async function translate(c,mode,signal){
 const start=performance.now(),request={text:c.text,source:c.source,target:c.target,signal};
 if(mode!=="chrome"){const variant=mode==="hymt-v20"?"context-v20":mode==="hymt-v19"?"glossary-v19":mode==="hymt-glossary"?"glossary":"base";const text=await loader.translate({...request,variant});const hints=variant==="context-v20"?glossaryHintsV20(c):variant==="glossary-v19"?glossaryHintsV19(c):variant==="glossary"?glossaryHints(c):[];return {text,ms:performance.now()-start,warnings:[...new Set([...precisionWarnings({...c,output:text}),...contextWarningsV20({...c,output:text})])],changes:hints.map(h=>h.from+" → "+h.to)};}
 const q=await translateWithQuality({...request,translate:r=>native.translate(r)});return {...q,ms:performance.now()-start};
}
$("single").addEventListener("click",async()=>{
 const run=++generation;busy=true;controller=new AbortController();const signal=controller.signal,c={text:$("text").value,...pair()};render();
 const ids=modes.map(([mode,,out])=>[mode,out]),chosen=selected();for(const [m,id] of ids)setText(id,chosen.includes(m)?"실행 중…":"선택 안 함");setText("advice","");const results=[];
 try{for(const [m,id] of ids.filter(([m])=>chosen.includes(m)))try{const r=await translate(c,m,signal);if(run!==generation)return;results.push({mode:m,status:"ok",output:r.text,warnings:r.warnings||[]});$(id).textContent=r.text+"\n("+Math.round(r.ms)+"ms)"+(r.warnings?.length?"\n검토: "+r.warnings.join(", "):"");}catch(e){if(run===generation)$(id).textContent="실행 실패: "+String(e.message||e);}}
 finally{if(run===generation){setText("advice",engineAdvice(results).reason);busy=false;controller=null;render();}}
});
const contextIds=["V17-01-02-K","V17-04-02-Z","V17-01-03-Z","V17-02-03-K","V17-04-03-K","V17-06-03-Z","V17-08-03-K","V17-10-03-Z"];
const scopeCases=scope=>scope==="context8"?contextIds.map(id=>HOLDOUT_V17.find(c=>c.id===id)):scope==="all"?[...PRACTICAL_CASES,...HOLDOUT_V17]:scope==="independent10"?HOLDOUT_V17.filter(c=>{const m=c.id.match(/^V17-(\d+)-02-([KZ])$/);return m&&m[2]===(Number(m[1])%2?"K":"Z");}):scope==="practical"?PRACTICAL_CASES:scope==="fresh"?HOLDOUT_V17:HOLDOUT_V17.filter(c=>c.id.endsWith("-01-K")||c.id.endsWith("-01-Z")).slice(0,10);
function appendRow(row){
 const item=document.createElement("article");item.className="lab-result";
 for(const line of [row.id+" · "+row.mode+" · "+row.status,"원문: "+row.text,"참조: "+row.reference,"출력: "+(row.output||row.error||""),row.ms===null?"시간 미측정":Math.round(row.ms)+"ms",...(row.changes||[]).map(c=>"용어/변경: "+c),...(row.warnings||[])]){const p=document.createElement("p");p.textContent=line;item.append(p);}
 if(row.status==="ok"){const label=document.createElement("label");label.textContent="의미 품질 판정 ";const select=document.createElement("select");select.className="field";for(const [v,t] of [["unreviewed","미평가"],["pass","통과"],["minor","개선 필요"],["fail","불합격"]]){const o=document.createElement("option");o.value=v;o.textContent=t;select.append(o);}select.addEventListener("change",()=>{row.review=select.value;});label.append(select);item.append(label);}
 $("results").append(item);
}
$("batch").addEventListener("click",async()=>{
 const run=++generation;busy=true;controller=new AbortController();const signal=controller.signal;rows=[];batchScope=$("scope").value;const cases=scopeCases(batchScope),modes=selected();$("results").replaceChildren();$("batch-progress").max=cases.length*modes.length;$("batch-progress").value=0;render();
 try{await runBenchmark({cases,modes,isCurrent:()=>run===generation,translate:(c,m)=>translate(c,m,signal),onRow:(row,n)=>{rows.push(row);appendRow(row);$("batch-progress").value=n;$("batch-status").textContent=n+" / "+$("batch-progress").max+" 실행";}});if(run===generation){const summary=modes.map(m=>{const rs=rows.filter(r=>r.mode===m),ok=rs.filter(r=>r.status==="ok"),timing=latencySummary(ok.map(r=>r.ms));return m+": 성공 "+ok.length+"/"+rs.length+(timing?", 평균 "+timing.mean+"ms, P95 "+timing.p95+"ms":"");});$("batch-status").textContent="실행 완료 · "+summary.join(" | ");}}
 finally{if(run===generation){busy=false;controller=null;render();}}
});
$("export").addEventListener("click",()=>{const url=URL.createObjectURL(new Blob([JSON.stringify({model:HYMT,scope:batchScope,createdAt:new Date().toISOString(),rows},null,2)],{type:"application/json"}));const a=document.createElement("a");a.href=url;a.download="ruwo-hymt-v22-benchmark.json";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);});
// Chrome-only default, even if an older HTML still had experimental choices preselected.
for(const [mode,id] of modes){$(id).checked=mode==="chrome"&&native.supported;}
if(!native.supported)setText("native-status","이 브라우저는 Chrome 내장 번역을 지원하지 않습니다.");
window.addEventListener("pagehide",stop);render();setText("lab-version","v22 · 초기화 완료");checkGpu();
