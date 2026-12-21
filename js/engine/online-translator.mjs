// Optional third-party API, only called after the user selects online translation.
// No key, paid fallback, contribution endpoint, or silently transmitted text.
const language={"ko":"ko","zh-Hans":"zh-CN"};
export const onlineBytes=t=>new TextEncoder().encode(t).length;
export function createOnlineTranslator({fetcher=globalThis.fetch}={}){
 return {
  supported:typeof fetcher==="function",
  ready:()=>true,prepare:async()=>{},
  async translate({text,source,target,signal}){
   if(!language[source]||!language[target]||source===target||!text.trim())throw new Error("언어 또는 원문을 확인하세요.");
   if(onlineBytes(text)>500)throw new Error("온라인 번역은 한 번에 UTF-8 500바이트까지 지원합니다. 원문을 나눠 주세요.");
   const url=new URL("https://api.mymemory.translated.net/get");
   url.search=new URLSearchParams({q:text,langpair:language[source]+"|"+language[target]}).toString();
   const controller=new AbortController();const abort=()=>controller.abort();
   if(signal?.aborted)abort();else signal?.addEventListener("abort",abort,{once:true});
   const timer=setTimeout(abort,20000);
   try{
    const res=await fetcher(url,{signal:controller.signal,credentials:"omit",referrerPolicy:"no-referrer",cache:"no-store"});
    if(res.status===429)throw new Error("무료 온라인 번역 사용량을 초과했습니다. 나중에 다시 시도해 주세요.");
    if(!res.ok)throw new Error("온라인 번역 서비스 응답 오류 ("+res.status+")");
    const data=await res.json();
    if(data.quotaFinished||Number(data.responseStatus)===429)throw new Error("무료 온라인 번역 사용량을 초과했습니다. 나중에 다시 시도해 주세요.");
    if(Number(data.responseStatus)!==200)throw new Error("온라인 번역 서비스에서 번역을 제공하지 못했습니다.");
    const result=data.responseData?.translatedText;
    if(typeof result!=="string"||!result.trim()||/MYMEMORY WARNING|YOU USED ALL AVAILABLE FREE TRANSLATIONS/i.test(result))throw new Error("온라인 번역 결과를 받지 못했습니다.");
    return result;
   }catch(e){if(signal?.aborted)throw new DOMException("취소됨","AbortError");if(controller.signal.aborted)throw new Error("온라인 번역 응답 시간이 초과되었습니다.");throw e;}
   finally{clearTimeout(timer);signal?.removeEventListener("abort",abort);}
  },reset(){}
 };
}
