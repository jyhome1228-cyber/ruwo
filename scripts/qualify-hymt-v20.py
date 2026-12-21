#!/usr/bin/env python3
"""Paired, local CPU evaluation using pinned GGUF; no reference sentences in prompts.
The default sample is two known v19 regression cases and six unused v17 holdout cases.
Full 280-case scope is intentionally opt-in and may take hours."""
import argparse, hashlib, json, pathlib, subprocess, time
from datetime import datetime, timezone
MODEL_SHA256="dc5f44fcf1fa496ee7ad725982c0c8c553a4de00259b53af84c4b89fb0c06699"
ROOT=pathlib.Path(__file__).resolve().parent.parent
def main():
 p=argparse.ArgumentParser()
 p.add_argument("--model",type=pathlib.Path,required=True)
 p.add_argument("--output",type=pathlib.Path,required=True)
 p.add_argument("--scope",choices=["context8","practical","fresh","all"],default="context8")
 p.add_argument("--threads",type=int,default=6)
 a=p.parse_args()
 with a.model.open("rb") as f: digest=hashlib.file_digest(f,"sha256").hexdigest()
 if digest!=MODEL_SHA256: raise SystemExit("Unexpected model hash")
 cases=json.loads(subprocess.check_output(["node","--input-type=module","-e",r'''
 import {PRACTICAL_CASES} from './data/practical-cases.mjs';
 import {HOLDOUT_V17} from './data/holdout-v17.mjs';
 import {hymtMessages} from './js/engine/hymt-config.mjs';
 import {glossaryHintsV20} from './data/ruwo-glossary-v20.mjs';
 const scope=process.argv[1];
 const ids=["V17-01-02-K","V17-04-02-Z","V17-01-03-Z","V17-02-03-K","V17-04-03-K","V17-06-03-Z","V17-08-03-K","V17-10-03-Z"];
 const sample=ids.map(id=>HOLDOUT_V17.find(c=>c.id===id));
 const cases=scope==="all"?[...PRACTICAL_CASES,...HOLDOUT_V17]:scope==="practical"?PRACTICAL_CASES:scope==="fresh"?HOLDOUT_V17:sample;
 console.log(JSON.stringify(cases.map(c=>({...c,hints:glossaryHintsV20(c),basePrompt:hymtMessages({...c,variant:"glossary-v19"})[0].content,hintPrompt:hymtMessages({...c,variant:"context-v20"})[0].content}))));
 ''',a.scope],cwd=ROOT,text=True))
 from llama_cpp import Llama
 import llama_cpp
 t=time.perf_counter()
 llm=Llama(model_path=str(a.model),n_ctx=1024,n_threads=max(1,a.threads),n_gpu_layers=0,verbose=False,seed=17)
 load_ms=round((time.perf_counter()-t)*1000,1);rows=[]
 expected=len(cases)*2
 def save():
  d={"createdAt":datetime.now(timezone.utc).isoformat(),"engine":"Tencent Hy-MT2 1.8B Q4_K_M CPU v20","runtime":llama_cpp.__version__,"scope":a.scope,"expected":expected,"model_sha256":digest,"threads":a.threads,"load_ms":load_ms,"generation":{"temperature":0,"repeat_penalty":1.05,"max_tokens":512,"n_ctx":1024},"rows":rows}
  a.output.parent.mkdir(parents=True,exist_ok=True);tmp=a.output.with_suffix(".tmp");tmp.write_text(json.dumps(d,ensure_ascii=False,indent=2),encoding="utf8");tmp.replace(a.output)
 for i,c in enumerate(cases):
  base,hint=c.pop("basePrompt"),c.pop("hintPrompt")
  # Alternate order to reduce systematic cache/order effects; reset context before each independent inference.
  for mode,content in ([("glossary-v19",base),("context-v20",hint)] if i%2==0 else [("context-v20",hint),("glossary-v19",base)]):
   row={**c,"mode":mode,"status":"error","output":"","review":"unreviewed"};llm.reset();start=time.perf_counter()
   try:
    prompt="<｜hy_begin▁of▁sentence｜><｜hy_User｜>"+content+"<｜hy_Assistant｜>"
    tokens=llm.tokenize(prompt.encode("utf-8"),add_bos=False,special=True)
    out=llm.create_completion(prompt=tokens,max_tokens=512,temperature=0,repeat_penalty=1.05,stop=["<｜hy_place▁holder▁no▁2｜>"],echo=False)
    value=out["choices"][0]["text"].strip()
    if not value or out["choices"][0]["finish_reason"]=="length":raise ValueError("empty or truncated output")
    row.update(status="ok",output=value,finish_reason=out["choices"][0]["finish_reason"])
   except Exception as e:row["error"]=str(e)
   row["ms"]=round((time.perf_counter()-start)*1000,1);rows.append(row);save();print(c["id"],mode,row["status"],row["ms"],row["output"],flush=True)
 llm.close()
if __name__=="__main__":main()
