import {languages} from "../../data/languages.mjs?v=151";
import {createState,setSource,setTarget,swapLanguages,setText,countCharacters} from "./translation-state.mjs?v=151";
import {createBergamotTranslator} from "../engine/bergamot-translator.mjs?v=28";
import {improveBergamot} from "../engine/bergamot-quality.mjs?v=27";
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
let state=createState(source.value,input.value),busy=false,seq=0,controller=null;
const engine=createBergamotTranslator({onState:s=>{
 if(busy&&s.status==="loading")status.textContent="자체 모델 준비: "+Math.round(s.loaded/s.total*100)+"% · "+Math.round(s.loaded/1e6)+" / "+Math.round(s.total/1e6)+"MB";
}});
function idleStatus(){
 if(countCharacters(state.text)>200)return "원문은 200자 이내로 입력해 주세요.";
 if(!engine.supported)return "WebAssembly와 Web Worker를 지원하는 최신 브라우저가 필요합니다.";
 return engine.ready(state.source,state.target)?"자체 번역 준비 완료 · 원문 외부 전송 없음":"RUWO 자체 번역 · 최초 방향별 약 111MB 모델 다운로드 · 원문 외부 전송 없음";
}
if(legacyConsent){const oldLabel=legacyConsent.closest("label");if(oldLabel)oldLabel.hidden=true;else legacyConsent.hidden=true;}
function render(){source.value=state.source;target.value=state.target;input.lang=state.source;label.textContent=languages[state.source].inputLabel;if(input.value!==state.text)input.value=state.text;count.textContent=countCharacters(state.text)+" / 200자";clear.disabled=!state.text;result.textContent=state.result||"번역 결과가 여기에 표시됩니다.";result.lang=state.result?state.target:"ko";submit.disabled=!engine.supported||busy||!state.text.trim()||countCharacters(state.text)>200;copy.disabled=!state.result||busy;if(fallbackCancel)fallbackCancel.hidden=!busy;submit.textContent=busy?"번역 중…":"번역하기";}
function change(next){seq++;controller?.abort();controller=null;busy=false;state=next;status.textContent=idleStatus();render();}
source.addEventListener("change",()=>change(setSource(state,source.value)));target.addEventListener("change",()=>change(setTarget(state,target.value)));swap.addEventListener("click",()=>change(swapLanguages(state)));input.addEventListener("input",()=>change(setText(state,input.value)));clear.addEventListener("click",()=>{change(setText(state,""));input.focus();});
fallbackCancel?.addEventListener("click",()=>change({...state,result:null}));
submit.addEventListener("click",async()=>{
 if(submit.disabled)return;
 const id=++seq,request={text:state.text,source:state.source,target:state.target};controller=new AbortController();const signal=controller.signal,begun=performance.now();
 busy=true;state={...state,result:null};status.textContent="자체 번역 모델 준비 중…";render();
 try{
  await engine.prepare(request.source,request.target,{signal});if(id!==seq)return;
  status.textContent="번역 중…";const start=performance.now(),prepareMs=start-begun;
  const base=await translateWithQuality({...request,signal,translate:r=>engine.translate(r),onRetry:()=>{if(id===seq)status.textContent="누락 의심 문장 추가 검사 중…";}});
  const corrected=improveBergamot({...request,output:base.text});const quality={...base,text:corrected.text,changes:[...base.changes,...corrected.changes],warnings:[...new Set([...base.warnings,...corrected.warnings])]};
  if(id!==seq)return;state={...state,result:quality.text};
  recordQA({...request,status:"ok",engine:"ruwo-bergamot",output:quality.text,raw:quality.raw,changes:quality.changes,warnings:quality.warnings,retry:quality.retry,qualityVersion:quality.version,pipelineVersion:quality.pipelineVersion,ms:performance.now()-start,prepareMs,totalMs:performance.now()-begun});
  status.textContent="자체 번역 완료 · "+((performance.now()-start)/1000).toFixed(2)+"초"+(quality.warnings.length?" · 검토 필요: "+quality.warnings.join(", "):"");
 }catch(e){if(id===seq){status.textContent="자체 번역 실패: "+String(e.message||e)+" · 인터넷 연결과 기기 메모리를 확인하고 다시 시도해 주세요.";recordQA({...request,status:"error",engine:"ruwo-bergamot",error:String(e.message||e)});}}
 finally{if(id===seq){busy=false;controller=null;render();}}
});
copy.addEventListener("click",async()=>{const text=state.result,id=seq;try{await navigator.clipboard.writeText(text);if(id===seq)feedback.textContent="복사 완료";}catch{if(id===seq)status.textContent="복사 실패 — 직접 선택해 복사하세요.";}});window.addEventListener("pagehide",()=>{seq++;controller?.abort();engine.reset();busy=false;});source.disabled=target.disabled=swap.disabled=false;status.textContent=idleStatus();render();

