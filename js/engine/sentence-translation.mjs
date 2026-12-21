// Sentence segmentation retains every non-whitespace source character.
export function splitSentences(text, locale, Segmenter=globalThis.Intl?.Segmenter){
 if(typeof text!=="string")throw new TypeError("text");
 if(Segmenter){return [...new Segmenter(locale,{granularity:"sentence"}).segment(text)].map(x=>x.segment).filter(x=>x.trim());}
 return (text.match(/[^。！？!?\n]*[。！？!?]+[”’」』）)]*|[^。！？!?\n]+|\n+/gu)||[]).filter(x=>x.trim());
}
export async function translateSegments({text,source,target,translate,isCurrent=()=>true}){
 const chunks=splitSentences(text,source), results=[];
 for(const chunk of chunks){if(!isCurrent())throw new Error("취소됨");const result=await translate({text:chunk,source,target});if(!isCurrent())throw new Error("취소됨");if(typeof result!=="string"||!result.trim())throw new Error("빈 번역 결과");results.push(result);}
 return {text:results.join(" "),count:chunks.length};
}
