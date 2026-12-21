/* Verified model assets only. Stream progress, bound idle time, retry alternate host. */
// WebKit may not expose CacheStorage inside workers. IndexedDB is a local
// persistence fallback, keyed by the same immutable verified asset URL.
function createModelDatabase(name){
 if(typeof indexedDB==="undefined")return null;
 let opening;
 const open=()=>opening||=(new Promise((resolve,reject)=>{
  const request=indexedDB.open(name,1);
  request.onupgradeneeded=()=>request.result.createObjectStore("assets");
  request.onsuccess=()=>resolve(request.result);
  request.onerror=()=>reject(request.error);
  request.onblocked=()=>reject(new Error("모델 저장소 열기 지연"));
 })).catch(e=>{opening=null;throw e;});
 const perform=async(mode,action)=>{
  const db=await open();return new Promise((resolve,reject)=>{
   const txn=db.transaction("assets",mode),req=action(txn.objectStore("assets"));let value;
   req.onsuccess=()=>{value=req.result;};txn.oncomplete=()=>resolve(value);
   txn.onabort=txn.onerror=()=>reject(txn.error||req.error||new Error("모델 저장소 오류"));
  });
 };
 return {match:async key=>{const data=await perform("readonly",s=>s.get(key));return data?new Response(data):null;},
  put:async(key,data)=>perform("readwrite",s=>s.put(data,key)),
  delete:async key=>perform("readwrite",s=>s.delete(key))};
}
function createAssetLoader({base,mirror,cacheName,fetcher=fetch,cacheStorage=typeof caches==="undefined"?null:caches,cryptoApi=crypto,secondaryStorage=createModelDatabase(cacheName),idleMs=12000,cacheMs=4000}){
 const bounded=(promise,ms,label)=>new Promise((resolve,reject)=>{
  const timer=setTimeout(()=>reject(new Error(label)),ms);
  Promise.resolve(promise).then(v=>{clearTimeout(timer);resolve(v);},e=>{clearTimeout(timer);reject(e);});
 });
 async function read(response,entry,update){
  if(!response.ok)throw new Error("HTTP "+response.status);
  if(!response.body?.getReader){
   const data=await bounded(response.arrayBuffer(),idleMs,"파일 응답 지연");update(data.byteLength);return data;
  }
  const reader=response.body.getReader(),bytes=new Uint8Array(entry.size);let offset=0;
  try{
   for(;;){
    const {done,value}=await bounded(reader.read(),idleMs,"파일 다운로드 지연");
    if(done)break;
    if(!value?.byteLength)continue;
    if(offset+value.byteLength>entry.size)throw new Error("모델 파일 크기 불일치");
    bytes.set(value,offset);offset+=value.byteLength;update(offset);
   }
   if(offset!==entry.size)throw new Error("모델 파일 크기 불일치");
   return bytes.buffer;
  }catch(e){try{reader.cancel().catch(()=>{});}catch{}throw e;}
  finally{try{reader.releaseLock();}catch{}}
 }
 async function verified(response,entry,update){
  const data=await read(response,entry,update);
  if(data.byteLength!==entry.size)throw new Error("모델 파일 크기 불일치");
  const hash=Array.from(new Uint8Array(await cryptoApi.subtle.digest("SHA-256",data)),n=>n.toString(16).padStart(2,"0")).join("");
  if(hash!==entry.hash)throw new Error("모델 무결성 검사 실패");
  return data;
 }
 return async function load(entry,progress=()=>{}){
  const key=base+entry.location;
  let cache;try{if(cacheStorage)cache=await bounded(cacheStorage.open(cacheName),cacheMs,"캐시 응답 지연");}catch{}
  for(const storage of [cache,secondaryStorage]){
   if(!storage)continue;
   let cached;try{cached=await bounded(storage.match(key),cacheMs,"캐시 응답 지연");}catch{}
   if(cached){
    try{return await verified(cached,entry,n=>progress(n,"cache"));}
    catch{progress(0,"retry");try{await bounded(storage.delete(key),cacheMs,"캐시 삭제 지연");}catch{}}
   }
  }
  let last;
  for(const candidate of [mirror+entry.filename,key]){
   const controller=new AbortController();
   try{
    const response=await bounded(fetcher(candidate,{credentials:"omit",referrerPolicy:"no-referrer",signal:controller.signal}),idleMs,"서버 응답 지연");
    const data=await verified(response,entry,n=>progress(n,"download"));
    // Cache writes must not leave translation waiting indefinitely.
    let stored=false;
    if(secondaryStorage)try{await bounded(secondaryStorage.put(key,data),cacheMs,"모델 저장 지연");stored=true;}catch{}
    if(!stored&&cache)try{await bounded(cache.put(key,new Response(data)),cacheMs,"캐시 저장 지연");}catch{}
    return data;
   }catch(e){controller.abort();last=e;progress(0,"retry");}
  }
  throw new Error("모델 파일 다운로드 실패: "+entry.filename+" ("+String(last?.message||last)+")");
 };
}
