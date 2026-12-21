// Local WASM fallback. Downloads only on an explicit fallback button click.
import {createModelLoader} from "./model-loader.mjs?v=151";
export function createFallbackTranslator({workerFactory,onState=()=>{}}={}){
 let preparation=null;
 const loader=createModelLoader({workerFactory,onState:s=>{
  onState(s);
  if(s.status==="ready")preparation?.resolve();
  if(s.status==="error")preparation?.reject(new Error(s.message||"대체 모델 준비 실패"));
  if(s.status==="idle")preparation?.reject(new DOMException("취소됨","AbortError"));
 }});
 function prepare(_source,_target,{signal}={}){
  if(signal?.aborted)return Promise.reject(new DOMException("취소됨","AbortError"));
  if(loader.status==="ready")return Promise.resolve();
  if(preparation)return preparation.promise;
  let resolve,reject;
  const promise=new Promise((r,j)=>{resolve=r;reject=j;});
  const cancel=()=>loader.cancel();
  preparation={promise,resolve,reject};
  signal?.addEventListener("abort",cancel,{once:true});
  const cleanup=()=>{signal?.removeEventListener("abort",cancel);preparation=null;};
  promise.then(cleanup,cleanup);
  if(!loader.load(true))reject(new Error("대체 모델 시작 실패"));
  return promise;
 }
 async function translate({signal,...request}){
  if(signal?.aborted)throw new DOMException("취소됨","AbortError");
  const cancel=()=>loader.cancel();
  signal?.addEventListener("abort",cancel,{once:true});
  try{return await loader.translate(request);}
  finally{signal?.removeEventListener("abort",cancel);}
 }
 return {supported:typeof WebAssembly==="object",prepare,translate,ready:()=>loader.status==="ready",reset:()=>loader.cancel()};
}
