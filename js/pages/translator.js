import {languages} from "../../data/languages.mjs?v=151";
import {createState,setSource,setTarget,swapLanguages,setText,countCharacters} from "./translation-state.mjs?v=151";
import {createFallbackTranslator} from "../engine/fallback-translator.mjs?v=25";
import {createNativeTranslator} from "../engine/native-translator.mjs?v=151";
import {translateWithQuality,PIPELINE_VERSION} from "../engine/translation-pipeline.mjs?v=22";
import {QUALITY_VERSION} from "../engine/quality.mjs?v=151";
const $=id=>document.getElementById(id);
const source=$("source-language"),target=$("target-language"),swap=$("swap-languages"),input=$("source-text"),clear=$("clear-source"),count=$("character-count"),result=$("translation-result"),feedback=$("local-feedback"),submit=$("translate-submit"),copy=$("copy-result"),legacyConsent=$("native-consent"),fallbackCancel=$("fallback-cancel"),status=$("service-status"),label=document.querySelector('label[for="source-text"]');
const qa=new URLSearchParams(location.search).get("qa")==="1",qaRows=[];
const qaPanel=$("qa-diagnostics"),qaExport=$("qa-export"),qaCount=$("qa-count");
qaPanel.hidden=!qa;
let pageMetrics=null;
const round=n=>Math.round(n*10)/10;
if(qa){
 $("qa-version").textContent=QUALITY_VERSION+" / "+PIPELINE_VERSION;
 const measure=()=>{
  const n=performance.getEntriesByType("navigation")[0];
  const p=performance.getEntriesByType("paint");
  if(!n)return;
  const fcp=p.find(x=>x.name==="first-contentful-paint");
  pageMetrics={ttfb:round(n.responseStart),domReady:round(n.domContentLoadedEventEnd),load:round(n.loadEventEnd),fcp:fcp?round(fcp.startTime):null,resources:performance.getEntriesByType("resource").length};
  $("qa-performance").textContent="페이지 로딩: TTFB "+pageMetrics.ttfb+"ms / DOM "+pageMetrics.domReady+"ms / load "+pageMetrics.load+"ms / FCP "+(pageMetrics.fcp===null?"미측정":pageMetrics.fcp+"ms")+" / 리소스 "+pageMetrics.resources+"개";
 };
 if(document.readyState==="complete")setTimeout(measure,0);
 else window.addEventListener("load",()=>setTimeout(measure,0),{once:true});
}

function updateQA(){qaCount.textContent=qaRows.length+"건";qaExport.disabled=!qaRows.length;const r=qaRows.at(-1);$("qa-latest").textContent=r?.status==="ok"?"최근 실행: 모델 준비 "+round(r.prepareMs)+"ms / 번역 "+round(r.ms)+"ms / 전체 "+round(r.totalMs)+"ms":r?.error||"";}
function recordQA(row){if(!qa)return;qaRows.push(row);if(qaRows.length>100)qaRows.shift();updateQA();}
$("qa-clear").addEventListener("click",()=>{qaRows.length=0;updateQA();});
qaExport.addEventListener("click",()=>{const url=URL.createObjectURL(new Blob([JSON.stringify({dataset:"ruwo-homepage-qa-v2",pageMetrics,createdAt:new Date().toISOString(),rows:qaRows},null,2)],{type:"application/json"}));const a=document.createElement("a");a.href=url;a.download="ruwo-homepage-qa.json";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);});
const native=createNativeTranslator();
let state=createState(source.value,input.value),busy=false,seq=0,controller=null;
let localMode=!native.supported||new URLSearchParams(location.search).get("engine")==="local";
const fallback=createFallbackTranslator({onState:s=>{
 if(!busy||!localMode)return;
 if(s.status==="loading")status.textContent=s.total>0?"대체 모델 다운로드: "+s.file+" · "+Math.min(100,Math.round(s.loaded/s.total*100))+"%":"무료 대체 모델 준비 중… 최초 다운로드 약 764MB";
}});
const activeEngine=()=>localMode?fallback:native;
const fallbackNotice="무료 대체 모델로 번역할 수 있습니다. 최초 약 764MB 다운로드 · Wi-Fi 권장 · 기밀 문장 입력 주의.";

const unavailable="이 브라우저는 내장 번역을 지원하지 않습니다. 최신 데스크톱 Google Chrome에서 열어 주세요.";
function idleStatus(){
 if(countCharacters(state.text)>200)return "원문은 200자 이내로 입력해 주세요.";
 if(localMode&&!fallback.supported)return "이 기기는 내장 번역과 대체 모델을 지원하지 않습니다.";
 if(localMode)return fallback.ready()?"대체 모델 번역 준비 완료":fallbackNotice;
 if(!native.supported)return unavailable;
 return native.ready(state.source,state.target)?"번역 준비 완료":"번역하기를 누르면 처음 한 번 브라우저 언어 모델을 준비합니다.";
}
function failureMessage(e){
 if(e?.name==="NotAllowedError")return "모델 다운로드가 허용되지 않았습니다. 번역하기를 다시 누르거나 Chrome 설정을 확인해 주세요.";
 if(e?.name==="NotSupportedError")return "이 브라우저에서 해당 언어 모델을 사용할 수 없습니다. 최신 데스크톱 Google Chrome을 확인해 주세요.";
 if(e?.name==="NetworkError")return "모델 다운로드에 실패했습니다. 인터넷 연결을 확인하고 다시 시도해 주세요.";
 return String(e?.message||"실행 환경 확인 필요")+" · 다시 시도하거나 최신 데스크톱 Chrome에서 확인해 주세요.";
}
// Older cached HTML still contains the manual consent checkbox. The visible
// primary action now explicitly starts local model preparation on demand.
if(legacyConsent){const oldLabel=legacyConsent.closest("label");if(oldLabel)oldLabel.hidden=true;else legacyConsent.hidden=true;}

function render(){source.value=state.source;target.value=state.target;input.lang=state.source;label.textContent=languages[state.source].inputLabel;if(input.value!==state.text)input.value=state.text;count.textContent=countCharacters(state.text)+" / 200자";clear.disabled=!state.text;result.textContent=state.result||"번역 결과가 여기에 표시됩니다.";result.lang=state.result?state.target:"ko";submit.disabled=!activeEngine().supported||busy||!state.text.trim()||countCharacters(state.text)>200;copy.disabled=!state.result||busy;if(fallbackCancel)fallbackCancel.hidden=!(localMode&&busy);submit.textContent=busy?"번역 중…":localMode&&!fallback.ready()?"대체 모델로 번역":"번역하기";}
function change(next){seq++;controller?.abort();controller=null;busy=false;state=next;status.textContent=idleStatus();render();}
source.addEventListener("change",()=>change(setSource(state,source.value)));target.addEventListener("change",()=>change(setTarget(state,target.value)));swap.addEventListener("click",()=>change(swapLanguages(state)));input.addEventListener("input",()=>change(setText(state,input.value)));clear.addEventListener("click",()=>{change(setText(state,""));input.focus();});
fallbackCancel?.addEventListener("click",()=>change({...state,result:null}));
submit.addEventListener("click",async()=>{if(submit.disabled)return;const id=++seq,request={text:state.text,source:state.source,target:state.target};controller=new AbortController();const signal=controller.signal;const engine=activeEngine(),usingFallback=localMode;const begun=performance.now();busy=true;state={...state,result:null};status.textContent=usingFallback?"무료 대체 모델 준비 중…":"번역 모델 준비 중…";render();try{await engine.prepare(request.source,request.target,{signal,onProgress:p=>{if(id===seq)status.textContent="모델 준비 "+Math.round(p*100)+"%";}});if(id!==seq)return;status.textContent="번역 중…";const start=performance.now(),prepareMs=start-begun;const quality=await translateWithQuality({...request,signal,translate:r=>engine.translate(r),onRetry:()=>{if(id===seq)status.textContent="누락 의심 문장 추가 검사 중…";}});if(id!==seq)return;state={...state,result:quality.text};recordQA({...request,status:"ok",engine:usingFallback?"local-wasm":"native",output:quality.text,raw:quality.raw,changes:quality.changes,warnings:quality.warnings,retry:quality.retry,qualityVersion:quality.version,pipelineVersion:quality.pipelineVersion,ms:performance.now()-start,prepareMs,totalMs:performance.now()-begun});status.textContent=(usingFallback?"대체 모델 번역 완료 · ":"검증용 번역 완료 · ")+((performance.now()-start)/1000).toFixed(2)+"초"+(quality.warnings.length?" · 검토 필요: "+quality.warnings.join(", "):"");}catch(e){if(id===seq){if(!usingFallback&&fallback.supported){localMode=true;status.textContent="내장 번역 실패. "+fallbackNotice;}
else status.textContent="번역 실패: "+(usingFallback?"대체 모델을 준비하거나 실행하지 못했습니다. 네트워크·메모리를 확인하고 다시 시도해 주세요. ("+String(e.message||e)+")":failureMessage(e));
recordQA({...request,status:"error",engine:usingFallback?"local-wasm":"native",error:String(e.message||e)});}}finally{if(id===seq){busy=false;controller=null;render();}}});
copy.addEventListener("click",async()=>{const text=state.result,id=seq;try{await navigator.clipboard.writeText(text);if(id===seq)feedback.textContent="복사 완료";}catch{if(id===seq)status.textContent="복사 실패 — 직접 선택해 복사하세요.";}});window.addEventListener("pagehide",()=>{seq++;controller?.abort();native.reset();fallback.reset();busy=false;});source.disabled=target.disabled=swap.disabled=false;status.textContent=idleStatus();render();

