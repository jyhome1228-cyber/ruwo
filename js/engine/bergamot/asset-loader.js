/* Verified model assets only. Stream progress, bound idle time, retry alternate host. */
function createAssetLoader({base,mirror,cacheName,fetcher=fetch,cacheStorage=typeof caches==="undefined"?null:caches,cryptoApi=crypto,idleMs=12000,cacheMs=4000}){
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
  let cached;try{if(cache)cached=await bounded(cache.match(key),cacheMs,"캐시 응답 지연");}catch{}
  if(cached){
   try{return await verified(cached,entry,n=>progress(n,"cache"));}
   catch{progress(0,"retry");try{await bounded(cache.delete(key),cacheMs,"캐시 삭제 지연");}catch{}}
  }
  let last;
  for(const candidate of [mirror+entry.filename,key]){
   const controller=new AbortController();
   try{
    const response=await bounded(fetcher(candidate,{credentials:"omit",referrerPolicy:"no-referrer",signal:controller.signal}),idleMs,"서버 응답 지연");
    const data=await verified(response,entry,n=>progress(n,"download"));
    // Cache writes must not leave translation waiting indefinitely.
    if(cache)try{await bounded(cache.put(key,new Response(data)),cacheMs,"캐시 저장 지연");}catch{}
    return data;
   }catch(e){controller.abort();last=e;progress(0,"retry");}
  }
  throw new Error("모델 파일 다운로드 실패: "+entry.filename+" ("+String(last?.message||last)+")");
 };
}
