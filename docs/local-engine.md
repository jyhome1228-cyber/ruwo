# S10 — 로컬 모델 로딩 실험 기반
상태: 개발용 모듈 준비. 실제 모델 다운로드/브라우저 추론 미검증. 메인 UI에는 연결하지 않음.
후보: Transformers.js 3.8.1, Xenova/m2m100_418M revision d4c552685ec257fec1d8f6de4aae5a2eec67f150, WASM single thread, Q8. https://huggingface.co/docs/transformers.js/v3.8.1/index
해당 revision의 encoder_model_quantized.onnx 288MB, decoder_model_merged_quantized.onnx 476MB 합계 764MB(표시값), 실제 런타임/토크나이저/캐시 추가. https://huggingface.co/Xenova/m2m100_418M/tree/d4c552685ec257fec1d8f6de4aae5a2eec67f150/onnx
공개 홈페이지에서 자동 다운로드하지 않는다. 모델 원본 MIT, 변환본 및 배포 의존 자산 라이선스 최종 확인, 다운로드 용량 안내 및 동의 UI, 실제 브라우저 테스트 후 연결한다. 외부 CDN/Hub는 정적 파일 제공에만 사용 예정; 외부 코드의 네트워크 동작 검증 전 개인정보 전송 없음의 절대 보장 금지.
model-loader.mjs는 명시적 동의, worker 생성, 진행률 파일별 보고, 중복 실행 방지, 오류/취소/타임아웃, 늦은 메시지 무시 처리. model-worker.js는 모델 로딩만 수행하며 입력 문장 및 번역 요청을 받지 않음. 취소는 worker 종료이며 이미 저장된 캐시 삭제를 보장하지 않음.
테스트: node --test tests/model-loader.test.mjs tests/translation-state.test.mjs. mock worker 테스트는 실제 ONNX 검증이 아님.
S11: 작은 직접 한중 모델 비교, 라이선스·실제 모델 로딩/추론 검증, 사용자 동의 UI 연결. 품질과 기기 성능 부족 시 모델 재선정. 유료 fallback 금지.
