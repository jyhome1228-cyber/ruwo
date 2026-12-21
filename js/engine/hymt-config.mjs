import {glossaryHintsV20} from "../../data/ruwo-glossary-v20.mjs?v=20";
import {glossaryHintsV19} from "../../data/ruwo-glossary-v19.mjs?v=19";
import {glossaryHints} from "../../data/ruwo-glossary-v18.mjs?v=18";
// Third-party ONNX conversion of Tencent's Apache-2.0 Hy-MT2 1.8B.
// Experimental WebGPU ONLY; never imported by the public translator.
export const HYMT = Object.freeze({
 id:"drnfns/Hy-MT2-1.8B-ONNX",
 revision:"fef0be2697d444814d572e5d7f04582b3c2b6e85",
 runtime:"https://cdn.jsdelivr.net/npm/@huggingface/transformers@4.3.2",
 device:"webgpu", maxNewTokens:512
});
export function hymtMessages({text,source,target,variant="base"}){
 if(typeof text!=="string"||!text.trim()||Array.from(text).length>200||!["ko","zh-Hans"].includes(source)||!["ko","zh-Hans"].includes(target)||source===target)
  throw new Error("실험용 입력 조건을 확인하세요.");
 const language=target==="ko"?"韩语":"简体中文";
 // Official single translation prompt structure; no reference, system context or post-edit.
 const hints=variant==="context-v20"?glossaryHintsV20({text,source}):variant==="glossary-v19"?glossaryHintsV19({text,source}):variant==="glossary"?glossaryHints({text,source}):[];
 const prefix=hints.length?"参考下面的翻译：\n"+hints.map(h=>h.from+" 翻译成 "+h.to).join("\n")+"\n\n":"";
 const constraint=variant==="context-v20"?"保留原文的否定、条件、义务、时间、数量以及礼貌程度，不增删信息。\n":"";
 return [{role:"user",content:prefix+constraint+"将以下文本翻译成"+language+",注意只需要输出翻译后的结果,不要额外解释:\n\n"+text}];
}
export function hymtOutput(output){
 const value=output?.[0]?.generated_text;
 const result=typeof value==="string"?value:Array.isArray(value)&&value.at(-1)?.role==="assistant"?value.at(-1).content:null;
 if(typeof result!=="string"||!result.trim())throw new Error("빈 번역 결과");
 return result.trim();
}
