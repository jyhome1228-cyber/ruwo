// Conservative recommendation, not a quality score. Never executes or auto-adopts another model.
export function engineAdvice(results){
 const ok=results.filter(r=>r.status==="ok"&&typeof r.output==="string"&&r.output.trim());
 const native=ok.find(r=>r.mode==="chrome");
 const others=ok.filter(r=>r.mode!=="chrome");
 if(!native)return {mode:null,reason:ok.length?"기존 엔진 결과 없음 · 실험 후보는 직접 검토":"번역 결과 없음"};
 if(!native.warnings?.length)return {mode:"chrome",reason:"기존 엔진 유지 권장 · 감지된 경고 없음(의미 정확도 보장 아님)"};
 const candidate=others.find(r=>Array.isArray(r.warnings)&&!r.warnings.length);
 if(candidate)return {mode:null,reason:"실험 후보에 감지된 경고가 적습니다. 원문과 비교 후 수동 선택"};
 return {mode:null,reason:"기존 엔진 경고 있음 · 원문 검토 및 수정 권장"};
}
