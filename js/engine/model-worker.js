import { MODEL, LANGUAGE_CODES } from "./config.mjs?v=151";
let engine;
let loading = false;
let busy = false;
self.addEventListener("message", async ({data}) => {
  if (data?.type === "translate") {
    if (!engine || busy) { self.postMessage({type:"translation-error", id:data.id, message:"모델이 준비되지 않았거나 사용 중입니다."}); return; }
    busy = true;
    try {
      const {text,source,target,id} = data;
      if (typeof text !== "string" || !text.trim() || Array.from(text).length > 200 || !Object.hasOwn(LANGUAGE_CODES,source) || !Object.hasOwn(LANGUAGE_CODES,target) || source === target) throw new Error("invalid input");
      const output = await engine(text, {src_lang:LANGUAGE_CODES[source],tgt_lang:LANGUAGE_CODES[target],max_new_tokens:512});
      const translated = output?.[0]?.translation_text;
      if (typeof translated !== "string" || !translated.trim()) throw new Error("empty output");
      self.postMessage({type:"translation-result",id,text:translated});
    } catch { self.postMessage({type:"translation-error",id:data.id,message:"번역에 실패했습니다. 입력이나 실행 환경을 확인하세요."}); }
    finally { busy = false; }
    return;
  }
  if (data?.type !== "load" || loading || engine) return;
  loading = true;
  try {
    const { pipeline, env } = await import(MODEL.runtime);
    env.allowLocalModels = false;
    env.allowRemoteModels = true;
    env.useBrowserCache = true;
    env.backends.onnx.wasm.numThreads = 1;
    engine = await pipeline("translation", MODEL.id, {
      revision: MODEL.revision, dtype: MODEL.dtype, device: MODEL.device,
      progress_callback: (p) => {
        if (p.status === "progress") self.postMessage({
          type: "progress",
          file: String(p.file ?? ""),
          loaded: Number(p.loaded) || 0,
          total: Number(p.total) || 0,
        });
      },
    });
    self.postMessage({type:"ready"});
  } catch {
    self.postMessage({type:"error", message:"모델을 불러오지 못했습니다. 네트워크 또는 기기 메모리를 확인하세요."});
  } finally { loading = false; }
});

