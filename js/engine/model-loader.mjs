// No download occurs until load() is called with explicit consent.
export function createModelLoader({ workerFactory = () => new Worker(new URL("./model-worker.js?v=151", import.meta.url), {type:"module"}), onState = () => {}, timeoutMs = 600000 } = {}) {
  let worker = null, timer = null, status = "idle", pending = null, sequence = 0;
  function settle(error, value) { if (!pending) return; const p = pending; pending = null; clearTimeout(p.timer); if (error) p.reject(new Error(error)); else p.resolve(value); }
  function emit(next, detail = {}) { status = next; onState({status, ...detail}); }
  function release() { settle("모델 실행이 중단되었습니다."); clearTimeout(timer); timer = null; if (worker) worker.terminate(); worker = null; }
  function fail(message) { release(); emit("error", {message}); }
  function load(consent) {
    if (consent !== true || status === "loading" || status === "ready") return false;
    emit("loading");
    try {
      const current = workerFactory();
      worker = current;
      current.onmessage = ({data}) => {
        if (worker !== current) return;
        if (pending && data?.id === pending.id) {
          if (data.type === "translation-result" && typeof data.text === "string" && data.text.trim()) settle(null, data.text);
          else if (data.type === "translation-error") settle(data.message || "번역 실패");
          return;
        }
        if (status !== "loading") return;
        if (data?.type === "progress") onState({status:"loading", file:data.file, loaded:data.loaded, total:data.total});
        if (data?.type === "ready") { clearTimeout(timer); timer = null; emit("ready"); }
        if (data?.type === "error") fail(data.message || "모델 로딩 실패");
      };
      current.onerror = () => { if (worker === current) fail("브라우저 모델 실행 오류"); };
      current.onmessageerror = () => { if (worker === current) fail("모델 메시지 처리 오류"); };
      timer = setTimeout(() => { if (worker === current && status === "loading") fail("모델 로딩 제한 시간 초과"); }, timeoutMs);
      current.postMessage({type:"load"});
      return true;
    } catch { fail("이 브라우저에서 모델을 시작할 수 없습니다."); return false; }
  }
  function translate({text,source,target,variant}) {
    if (status !== "ready" || !worker || pending) return Promise.reject(new Error("모델이 준비되지 않았거나 사용 중입니다."));
    if (typeof text !== "string" || !text.trim() || Array.from(text).length > 200 || !["ko","zh-Hans"].includes(source) || !["ko","zh-Hans"].includes(target) || source === target) return Promise.reject(new Error("실험용 입력 조건을 확인하세요."));
    return new Promise((resolve,reject)=>{
      const id = ++sequence;
      pending = {id,resolve,reject,timer:setTimeout(()=>{ settle("번역 시간 초과"); fail("번역 시간 초과"); },120000)};
      try { worker.postMessage({type:"translate",id,text,source,target,...(["glossary","glossary-v19","context-v20"].includes(variant)?{variant}:{})}); } catch { settle("번역 요청 실패"); }
    });
  }
  function cancel() { release(); emit("idle"); }
  return {load, translate, cancel, get status() { return status; }};
}

