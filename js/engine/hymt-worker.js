import {HYMT,hymtMessages,hymtOutput} from "./hymt-config.mjs?v=19";
let generator=null,loading=false,busy=false;
const progress=p=>{if(p.status==="progress")self.postMessage({type:"progress",file:String(p.file??""),loaded:Number(p.loaded)||0,total:Number(p.total)||0});};
self.addEventListener("message",async({data})=>{
 if(data?.type==="load"&&!loading&&!generator){
  loading=true;
  try{
   if(!navigator.gpu)throw Error("WebGPU를 지원하지 않는 환경입니다. 모델 다운로드를 시작하지 않았습니다.");
   const adapter=await navigator.gpu.requestAdapter();
   if(!adapter)throw Error("WebGPU 어댑터를 사용할 수 없습니다. 모델 다운로드를 시작하지 않았습니다.");
   const dtype=adapter.features.has("shader-f16")?"q4f16":"q4";
   self.postMessage({type:"progress",file:"WebGPU "+dtype,loaded:0,total:0});
   const {pipeline,env}=await import(HYMT.runtime);
   env.allowLocalModels=false;env.allowRemoteModels=true;env.useBrowserCache=true;
   generator=await pipeline("text-generation",HYMT.id,{revision:HYMT.revision,device:HYMT.device,dtype,progress_callback:progress});
   self.postMessage({type:"ready",dtype});
  }catch(e){self.postMessage({type:"error",message:String(e?.message||"모델 불러오기 실패").slice(0,350)});}
  finally{loading=false;}
  return;
 }
 if(data?.type!=="translate")return;
 const id=data.id;
 if(!generator||busy){self.postMessage({type:"translation-error",id,message:"모델이 준비되지 않았거나 사용 중입니다."});return;}
 busy=true;
 try{
  const messages=hymtMessages(data);
  const result=await generator(messages,{max_new_tokens:HYMT.maxNewTokens,do_sample:false,repetition_penalty:1.05,return_full_text:false});
  self.postMessage({type:"translation-result",id,text:hymtOutput(result)});
 }catch(e){self.postMessage({type:"translation-error",id,message:String(e?.message||"번역 실패").slice(0,350)});}
 finally{busy=false;}
});
