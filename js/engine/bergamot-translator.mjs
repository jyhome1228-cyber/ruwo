export function createBergamotTranslator({workerFactory=()=>new Worker(new URL('./bergamot/worker.js?v=32',import.meta.url)),onState=()=>{}}={}){
 let worker=null,pair=null,prepared=false,pending=null,serial=0;
 const supported=typeof WebAssembly==='object'&&typeof Worker==='function';
 function reset(reason=new DOMException('취소됨','AbortError')){
  const p=pending;pending=null;worker?.terminate();worker=null;pair=null;prepared=false;
  p?.finish(reason);
 }
 function request(message,signal,timeout){
  if(signal?.aborted)return Promise.reject(new DOMException('취소됨','AbortError'));
  if(pending)return Promise.reject(new Error('엔진 사용 중'));
  return new Promise((resolve,reject)=>{
   const id=++serial;
   const cancel=()=>reset();
   const timer=setTimeout(()=>reset(new Error('엔진 응답 시간 초과')),timeout);
   const finish=(err,value)=>{clearTimeout(timer);signal?.removeEventListener('abort',cancel);err?reject(err):resolve(value);};
   pending={id,finish};signal?.addEventListener('abort',cancel,{once:true});
   try{worker.postMessage({...message,id});}catch(e){reset(e);}
  });
 }
 async function prepare(source,target,{signal}={}){
  const key=source+'|'+target;
  if(signal?.aborted)throw new DOMException('취소됨','AbortError');
  if(prepared&&pair===key)return;
  reset();
  worker=workerFactory();pair=key;
  worker.onmessage=({data})=>{
   if(data.type==='progress'&&pending){onState({status:'loading',loaded:data.loaded,total:data.total,stage:data.stage});return;}
   if(!pending||pending.id!==data.id)return;
   if(data.type==='error'){reset(new Error(data.message));return;}
   const p=pending;pending=null;p.finish(null,data.text);
  };
  worker.onerror=e=>{e.preventDefault?.();reset(new Error(e.message||'WASM 실행 실패'));};
  worker.onmessageerror=()=>reset(new Error('엔진 메시지 오류'));
  await request({type:'load',source,target},signal,480000);prepared=true;
 }
 async function translate({text,source,target,signal}){
  if(!prepared||pair!==source+'|'+target)throw new Error('모델 준비 필요');
  return request({type:'translate',text,source,target},signal,60000);
 }
 return {supported,prepare,translate,ready:(s,t)=>prepared&&pair===s+'|'+t,reset};
}
