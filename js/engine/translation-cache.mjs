// Session-only bounded cache. Original and results are never persisted or sent.
export function createTranslationCache(limit=100){
 const map=new Map();
 const key=({source,target,text})=>JSON.stringify([source,target,text]);
 return {get(request){const k=key(request),v=map.get(k);if(v){map.delete(k);map.set(k,v);}return v;},
  set(request,value){const k=key(request);map.delete(k);map.set(k,value);while(map.size>limit)map.delete(map.keys().next().value);},
  clear(){map.clear();},get size(){return map.size;}};
}
