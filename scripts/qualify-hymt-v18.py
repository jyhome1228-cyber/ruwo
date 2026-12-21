#!/usr/bin/env python3
"""Local-only comparison runner. Requires llama-cpp-python and a downloaded GGUF.
No paid endpoints, no model download, no references in inference prompt."""
import argparse, hashlib, json, os, pathlib, subprocess, time
from datetime import datetime, timezone

MODEL_SHA256 = "dc5f44fcf1fa496ee7ad725982c0c8c553a4de00259b53af84c4b89fb0c06699"
ROOT = pathlib.Path(__file__).resolve().parent.parent

def main():
    p=argparse.ArgumentParser()
    p.add_argument("--model",required=True,type=pathlib.Path)
    p.add_argument("--output",required=True,type=pathlib.Path)
    p.add_argument("--scope",choices=["smoke","practical","fresh"],default="smoke")
    p.add_argument("--threads",type=int,default=6)
    args=p.parse_args()
    with args.model.open("rb") as f: digest=hashlib.file_digest(f,"sha256").hexdigest()
    if digest!=MODEL_SHA256: raise SystemExit("Unexpected model SHA-256; use official pinned Q4_K_M.")
    dataset=json.loads(subprocess.check_output(["node","--input-type=module","-e",'''
      import {PRACTICAL_CASES} from './data/practical-cases.mjs';
      import {HOLDOUT_V17} from './data/holdout-v17.mjs';
      import {hymtMessages} from './js/engine/hymt-config.mjs';
      import {glossaryHints} from './data/ruwo-glossary-v18.mjs';
      const s=process.argv[1];
      const cases=s==="fresh"?HOLDOUT_V17:s==="practical"?PRACTICAL_CASES:[...PRACTICAL_CASES.filter(x=>["P01-K","P01-Z","P17-K","P17-Z","P24-K","P24-Z","P30-K","P30-Z"].includes(x.id)),...HOLDOUT_V17.filter(x=>x.id.endsWith("-01-K")||x.id.endsWith("-01-Z")).slice(0,10)];
      console.log(JSON.stringify(cases.map(c=>({...c,hints:glossaryHints(c),prompt:hymtMessages({...c,variant:"glossary"})[0].content})).filter(c=>c.hints.length)));
    ''',args.scope],cwd=ROOT,text=True))
    from llama_cpp import Llama
    import llama_cpp
    start=time.perf_counter()
    llm=Llama(model_path=str(args.model),n_ctx=1024,n_threads=max(1,args.threads),n_gpu_layers=0,verbose=False,seed=17)
    load_ms=round((time.perf_counter()-start)*1000,1)
    records=[]
    # Save after each case to preserve evidence even when interrupted.
    args.output.parent.mkdir(parents=True,exist_ok=True)
    def save():
        payload={"createdAt":datetime.now(timezone.utc).isoformat(),"engine":"Tencent Hy-MT2 1.8B Q4_K_M llama-cpp-python CPU glossary v18","runtime":llama_cpp.__version__,"scope":args.scope,"expected":len(dataset),"model_sha256":digest,"threads":args.threads,"load_ms":load_ms,"generation":{"temperature":0,"repeat_penalty":1.05,"max_tokens":512,"n_ctx":1024},"rows":records}
        temp=args.output.with_suffix(".tmp");temp.write_text(json.dumps(payload,ensure_ascii=False,indent=2),encoding="utf8");temp.replace(args.output)
    for c in dataset:
        # Tencent single-shot user prompt; never include the reference.
        lang="韩语" if c["target"]=="ko" else "简体中文"
        content=c.pop("prompt")
        prompt="<｜hy_begin▁of▁sentence｜><｜hy_User｜>"+content+"<｜hy_Assistant｜>"
        started=time.perf_counter()
        row={**c,"mode":"hymt-glossary-cpu","status":"error","output":"","review":"unreviewed"}
        try:
            tokens=llm.tokenize(prompt.encode("utf-8"),add_bos=False,special=True)
            out=llm.create_completion(prompt=tokens,max_tokens=512,temperature=0,repeat_penalty=1.05,stop=["<｜hy_place▁holder▁no▁2｜>"],echo=False)
            value=out["choices"][0]["text"].strip()
            if not value: raise ValueError("empty output")
            row.update(status="ok",output=value,finish_reason=out["choices"][0]["finish_reason"])
        except Exception as e: row["error"]=str(e)
        row["ms"]=round((time.perf_counter()-started)*1000,1)
        records.append(row);save()
        print(c["id"],row["status"],row["ms"],row["output"],flush=True)
    llm.close()

if __name__=="__main__":main()
