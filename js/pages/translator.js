import {languages} from "../../data/languages.mjs?v=151";
import {createState,setSource,setTarget,swapLanguages,setText,countCharacters} from "./translation-state.mjs?v=30";
import {createBergamotTranslator} from "../engine/bergamot-translator.mjs?v=32";
import {improveBergamot} from "../engine/bergamot-quality.mjs?v=27";
import {translateWithQuality,PIPELINE_VERSION} from "../engine/translation-pipeline.mjs?v=22";
import {lookupTrade,repairTrade} from "../engine/trade-phrases.mjs?v=30";
import {lookupPhrase} from "../engine/conversation-phrases.mjs?v=29";
import {createTranslationCache} from "../engine/translation-cache.mjs?v=29";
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
let state=createState(source.value,input.value),busy=false,seq=0,controller=null,alternatives=[];
const memory=createTranslationCache(),toneWrap=$("tone-wrap"),toneSelect=$("tone-select");
function setAlternatives(rows=[]){alternatives=rows;toneWrap.hidden=rows.length<2;toneSelect.innerHTML="";if(rows.length>1){for(const [i,row] of rows.entries()){const option=document.createElement("option");option.value=String(i);option.textContent=row.label;toneSelect.append(option);}toneSelect.value="0";}}
const engine=createBergamotTranslator({onState:s=>{
 if(busy&&s.status==="loading"){
  const action=s.stage==="retry"?"모델 연결 재시도":s.stage==="initializing"?"모델 초기화":s.stage==="cache"?"저장된 모델 불러오는 중":"모델 다운로드";
  status.textContent=action+" · "+Math.floor(s.loaded/s.total*100)+"% · "+(s.loaded/1e6).toFixed(1)+" / "+Math.round(s.total/1e6)+"MB";
 }
}});
function idleStatus(){
 if(countCharacters(state.text)>200)return "원문은 200자 이내로 입력해 주세요.";
 if(lookupTrade(state))return "RUWO 자체 번역 · 전문 표현 즉시 번역";
 if(lookupPhrase(state))return "RUWO 자체 번역 · 회화 표현 즉시 번역";
 if(memory.get(state))return "RUWO 자체 번역 · 이전 결과 즉시 사용";
 if(!engine.supported)return "WebAssembly와 Web Worker를 지원하는 최신 브라우저가 필요합니다.";
 return engine.ready(state.source,state.target)?"자체 번역 준비 완료 · 원문 외부 전송 없음":"RUWO 자체 번역 · 최초 방향별 약 111MB 모델 다운로드 · 원문 외부 전송 없음";
}
if(legacyConsent){const oldLabel=legacyConsent.closest("label");if(oldLabel)oldLabel.hidden=true;else legacyConsent.hidden=true;}
function render(){source.value=state.source;target.value=state.target;input.lang=state.source;label.textContent=languages[state.source].inputLabel;if(input.value!==state.text)input.value=state.text;count.textContent=countCharacters(state.text)+" / 200자";clear.disabled=!state.text;result.textContent=state.result||"번역 결과가 여기에 표시됩니다.";result.lang=state.result?state.target:"ko";submit.disabled=(!engine.supported&&!lookupTrade(state)&&!lookupPhrase(state)&&!memory.get(state))||busy||!state.text.trim()||countCharacters(state.text)>200;copy.disabled=!state.result||busy;if(fallbackCancel)fallbackCancel.hidden=!busy;submit.textContent=busy?"번역 중…":"번역하기";}
function change(next){seq++;controller?.abort();controller=null;busy=false;state=next;setAlternatives();status.textContent=idleStatus();render();}
source.addEventListener("change",()=>change(setSource(state,source.value)));target.addEventListener("change",()=>change(setTarget(state,target.value)));swap.addEventListener("click",()=>change(swapLanguages(state)));input.addEventListener("input",()=>change(setText(state,input.value)));clear.addEventListener("click",()=>{change(setText(state,""));input.focus();});
toneSelect.addEventListener("change",()=>{const chosen=alternatives[Number(toneSelect.value)];if(chosen&&!busy){state={...state,result:chosen.text};render();}});
fallbackCancel?.addEventListener("click",()=>change({...state,result:null}));
submit.addEventListener("click",async()=>{
 if(submit.disabled)return;
 const id=++seq,request={text:state.text,source:state.source,target:state.target};controller=new AbortController();const signal=controller.signal,begun=performance.now();
 busy=true;state={...state,result:null};setAlternatives();status.textContent="번역 준비 중…";render();
 try{
  let quality=memory.get(request),route=quality?"cache":"ai",prepareMs=0,start=begun;
  if(!quality){quality=lookupTrade(request);if(quality)route="trade";}
  if(!quality){quality=lookupPhrase(request);if(quality)route="phrase";}
  if(!quality){
   await engine.prepare(request.source,request.target,{signal});if(id!==seq)return;
   status.textContent="번역 중…";start=performance.now();prepareMs=start-begun;
   const base=await translateWithQuality({...request,signal,translate:r=>engine.translate(r),onRetry:()=>{if(id===seq)status.textContent="누락 의심 문장 추가 검사 중…";}});
   const corrected=improveBergamot({...request,output:base.text});const trade=repairTrade({...request,output:corrected.text});quality={...base,text:trade.text,changes:[...base.changes,...corrected.changes,...trade.changes],warnings:[...new Set([...base.warnings,...corrected.warnings])]};
  }
  if(id!==seq)return;
  const totalMs=performance.now()-begun,ms=performance.now()-start;
  if(route!=="cache"&&!quality.warnings.length)memory.set(request,quality);
  state={...state,result:quality.text};setAlternatives(quality.alternatives);
  recordQA({...request,status:"ok",engine:route==="ai"?"ruwo-bergamot":route==="phrase"?"ruwo-phrase":route==="trade"?"ruwo-trade":"ruwo-cache",output:quality.text,raw:quality.raw,changes:quality.changes,warnings:quality.warnings,retry:quality.retry,qualityVersion:quality.version,pipelineVersion:quality.pipelineVersion,ms,prepareMs,totalMs});
  status.textContent="자체 번역 완료 · "+(totalMs<10?"0.01초 미만":(totalMs/1000).toFixed(2)+"초")+(route==="cache"?" · 이전 결과":route==="phrase"?" · 회화 표현":route==="trade"?" · 전문 표현":"")+(quality.warnings.length?" · 검토 필요: "+quality.warnings.join(", "):"");
 }catch(e){if(id===seq){status.textContent="자체 번역 실패: "+String(e.message||e)+" · 인터넷 연결과 기기 메모리를 확인하고 다시 시도해 주세요.";recordQA({...request,status:"error",engine:"ruwo-bergamot",error:String(e.message||e)});}}
 finally{if(id===seq){busy=false;controller=null;render();}}
});
copy.addEventListener("click",async()=>{const text=state.result,id=seq;try{await navigator.clipboard.writeText(text);if(id===seq)feedback.textContent="복사 완료";}catch{if(id===seq)status.textContent="복사 실패 — 직접 선택해 복사하세요.";}});window.addEventListener("pagehide",()=>{seq++;controller?.abort();engine.reset();memory.clear();busy=false;});source.disabled=target.disabled=swap.disabled=false;status.textContent=idleStatus();render();

