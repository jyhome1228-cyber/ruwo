# RUWO v17 — Hy-MT2 독립 검증 (2026-12-21 KST)

## 변경 범위
- 공개 번역기, 디자인, Chrome 내장 무료 엔진 유지. 모델 자동 교체 없음.
- 별도 검증실 `lab/hymt/`에서 Chrome과 Hy-MT2 ONNX 번역을 짝 비교하고, 10/80/200문장 일괄 수행, 실측 지연시간, 의미 수동 판정, JSON 내보내기 지원.
- 기존 80개와 원문이 겹치지 않는 신규 합성 한중 200문장(10개 영역, 양방향 각 100개). 참조 번역은 평가용으로만 사용하며 추론 프롬프트에는 포함하지 않음.
- 새 모델은 WebGPU 어댑터 확인 및 명시적 다운로드 동의 후에만 로딩. 장치 내 연산을 목표로 설계하되 실제 브라우저 모델 다운로드/추론/네트워크 검증은 아직 수행하지 않음. 별도 과금 번역 API·서버·키 없음. 기기 메모리, 용량, CDN 가용성 및 브라우저 지원에 제약.

## 모델 고정 및 재현
- Tencent [공식 GGUF](https://huggingface.co/tencent/Hy-MT2-1.8B-GGUF), Q4_K_M, revision `6c541cd9ceb0f6ae60efb2c29fb597a498203db1`, Apache-2.0. 실제 파일 크기 1,133,080,448 B, SHA-256 `dc5f44fcf1fa496ee7ad725982c0c8c553a4de00259b53af84c4b89fb0c06699` 일치 확인. 바이너리 미커밋.
- 웹 실험용 [제3자 ONNX 변환](https://huggingface.co/drnfns/Hy-MT2-1.8B-ONNX), revision `fef0be2697d444814d572e5d7f04582b3c2b6e85`, Transformers.js 4.3.2, WebGPU q4f16 또는 q4 (약 1.07~1.25GB 모델 다운로드). CPU GGUF 결과는 이 ONNX 모델의 실측 결과가 아님.
- 로컬 실행: `pip install llama-cpp-python==0.3.38` 후 `python3 scripts/qualify-hymt.py --model /path/to/model.gguf --scope smoke --output /tmp/hymt-smoke.json --threads 6`. 공식 프롬프트의 결정적 생성(temperature 0), 모델 준비와 추론 시간을 분리. `--scope practical`은 기존 80개, `fresh`는 신규 200개.
- 회귀 테스트: `node --test tests/*.test.mjs`, 총 168건 통과. 실제 모델 품질 판정과는 별개.

