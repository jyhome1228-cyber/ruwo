/* RUWO's local translation worker. The upstream runtime is vendored under MPL-2.0. */
importScripts('./runtime.js','./manifest.js','./asset-loader.js?v=31');
const BASE='https://firefox-settings-attachments.cdn.mozilla.net/';
const CACHE='ruwo-bergamot-2.1-wasm3';
const loadAsset=createAssetLoader({base:BASE,mirror:'https://raw.githubusercontent.com/jyhome1228-cyber/ruwo/9120b81445cc26b3a2f0dc05eca893e5a089da83/',cacheName:CACHE});
let runtime,models,service,activePair,busy=false;
const CONFIG=['beam-size: 1','normalize: 1.0','word-penalty: 0','max-length-break: 128','mini-batch-words: 1024','workspace: 128','max-length-factor: 2.0','skip-cost: true','cpu-threads: 0','quiet: true','quiet-translation: true','gemm-precision: int8shiftAlphaAll','alignment: soft'].join('\n')+'\n';
async function buildModel(pair,source,target,progress){
 const allocated={};
 const allocate=async entry=>{
  const bytes=await loadAsset(entry,(n,stage)=>progress(entry,n,stage));
  const block=new runtime.AlignedMemory(bytes.byteLength,entry.type==='model'?256:64);
  block.getByteArrayView().set(new Uint8Array(bytes));allocated[entry.type]=block;progress(entry,entry.size,"verified");
 };
 // One large weights download plus the smaller vocabulary/lexicon files.
 // Model pairs remain sequential, bounding peak RAM.
 const files=RUWO_ASSETS.pairs[pair],large=files.find(x=>x.type==='model');
 await Promise.all([allocate(large),(async()=>{for(const entry of files.filter(x=>x!==large))await allocate(entry);})()]);
 const vocabs=new runtime.AlignedMemoryList();
 if(allocated.vocab)vocabs.push_back(allocated.vocab);
 else {vocabs.push_back(allocated.srcvocab);vocabs.push_back(allocated.trgvocab);}
 progress(null,0,"initializing");
 return new runtime.TranslationModel(source,target,CONFIG,allocated.model,allocated.lex,vocabs,null);
}
async function prepare(source,target){
 const pair=source==='ko'&&target==='zh-Hans'?['koen','enzh']:source==='zh-Hans'&&target==='ko'?['zhen','enko']:null;
 if(!pair)throw new Error('지원하지 않는 언어');
 const total=RUWO_ASSETS.wasm.size+pair.flatMap(p=>RUWO_ASSETS.pairs[p]).reduce((n,x)=>n+x.size,0);
 const amounts=new Map();let last=0;
 const progress=(entry,n,stage)=>{
  if(entry)amounts.set(entry.filename,n);
  const loaded=[...amounts.values()].reduce((a,b)=>a+b,0);
  const now=Date.now();
  if((stage==="download"||stage==="cache")&&now-last<100&&loaded!==total)return;
  last=now;postMessage({type:'progress',loaded,total,stage});
 };
 const wasmBinary=await loadAsset(RUWO_ASSETS.wasm,(n,stage)=>progress(RUWO_ASSETS.wasm,n,stage));
 progress(RUWO_ASSETS.wasm,wasmBinary.byteLength,"initializing");
 runtime=await new Promise((resolve,reject)=>{const m=loadBergamot({wasmBinary,INITIAL_MEMORY:41943040,print:()=>{},onAbort:()=>reject(new Error('WASM 초기화 실패')),onRuntimeInitialized:()=>queueMicrotask(()=>resolve(m))});});
 models=[await buildModel(pair[0],source,'en',progress),await buildModel(pair[1],'en',target,progress)];
 service=new runtime.BlockingService({cacheSize:0});activePair=source+'|'+target;
}
function translate(text){
 const messages=new runtime.VectorString(),opts=new runtime.VectorResponseOptions();let responses;
 try{
  messages.push_back(text);opts.push_back({qualityScores:false,alignment:true,html:false});
  responses=service.translateViaPivoting(models[0],models[1],messages,opts);
  const output=responses.get(0).getTranslatedText();
  if(!output?.trim())throw new Error('빈 번역 결과');return output;
 }finally{responses?.delete();messages.delete();opts.delete();}
}
self.onmessage=async({data:m})=>{
 if(busy){postMessage({type:'error',id:m.id,message:'엔진 사용 중'});return;}busy=true;
 try{
  if(m.type==='load'){await prepare(m.source,m.target);postMessage({type:'ready',id:m.id});}
  else if(m.type==='translate'){
   if(!service||activePair!==m.source+'|'+m.target||typeof m.text!=='string'||!m.text.trim()||Array.from(m.text).length>200)throw new Error('잘못된 번역 요청');
   postMessage({type:'translation-result',id:m.id,text:translate(m.text)});
  }
 }catch(e){postMessage({type:'error',id:m.id,message:String(e.message||e)});}
 finally{busy=false;}
};
