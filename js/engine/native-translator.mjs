export function createNativeTranslator({api=globalThis.Translator}={}){
 const sessions=new Map(),pending=new Map();let epoch=0;
 const key=(source,target)=>source+"-"+target;
 const abortError=()=>new DOMException("준비 취소","AbortError");
 function wait(entry,signal,onProgress){
  if(signal?.aborted)return Promise.reject(abortError());
  return new Promise((resolve,reject)=>{
   const cleanup=()=>{entry.listeners.delete(onProgress);signal?.removeEventListener("abort",cancel);};
   const cancel=()=>{cleanup();reject(abortError());};
   entry.listeners.add(onProgress);signal?.addEventListener("abort",cancel,{once:true});
   entry.promise.then(s=>{cleanup();resolve(s);},e=>{cleanup();reject(e);});
  });
 }
 function prepare(source,target,{signal,onProgress=()=>{}}={}){
  if(signal?.aborted)return Promise.reject(abortError());
  if(!api?.create)return Promise.reject(new Error("이 브라우저는 내장 번역을 지원하지 않습니다."));
  if(!["ko","zh-Hans"].includes(source)||!["ko","zh-Hans"].includes(target)||source===target)return Promise.reject(new Error("지원하지 않는 언어 조합"));
  const k=key(source,target);if(sessions.has(k))return Promise.resolve(sessions.get(k));if(pending.has(k))return wait(pending.get(k),signal,onProgress);
  const e=epoch,entry={controller:new AbortController(),listeners:new Set(),promise:null};
  // Session lifetime is independent of individual input/translation cancellation.
  let request;try{request=api.create({sourceLanguage:source,targetLanguage:target,signal:entry.controller.signal,monitor(m){m.addEventListener("downloadprogress",ev=>{for(const fn of entry.listeners)fn(ev.loaded);});}});}catch(err){return Promise.reject(err);}
  entry.promise=Promise.resolve(request).then(s=>{if(e!==epoch||entry.controller.signal.aborted){s.destroy?.();throw abortError();}sessions.set(k,s);return s;}).finally(()=>{if(pending.get(k)===entry)pending.delete(k);});pending.set(k,entry);return wait(entry,signal,onProgress);
 }
 async function translate({text,source,target,signal}){
 if(signal?.aborted)throw abortError();
 const s=sessions.get(key(source,target));if(!s)throw new Error("해당 방향의 모델을 먼저 준비하세요.");
 if(typeof text!=="string"||!text.trim())throw new Error("원문을 입력하세요.");
 const result=await s.translate(text,{signal});if(signal?.aborted)throw abortError();if(typeof result!=="string"||!result.trim())throw new Error("빈 번역 결과");return result;
 }
 function reset(){epoch++;for(const e of pending.values())e.controller.abort();for(const s of sessions.values())s.destroy?.();sessions.clear();pending.clear();}
 return {supported:!!api?.create,prepare,translate,ready:(s,t)=>sessions.has(key(s,t)),reset};
}
