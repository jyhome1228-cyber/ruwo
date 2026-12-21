# S09 개정 — 비용 0원 우선 엔진 선정 (2026-12-16)
상태: 무료 운영 조건 승인. 로컬 모델 우선 검증안; 모델 실행·품질·기기 성능 미검증.
이 문서가 기존 유료 API 추천안을 대체한다. 과거 비교는 Git 기록에서 확인 가능.

## 필수 조건
개발 및 고정 운영비 0원, 번역 요청당 외부 API 비용 0원, 결제수단 등록 없음, 과금 가능 엔드포인트 및 유료 fallback 없음. GitHub Pages 유지. 외부 모델 파일 다운로드는 인터넷 및 사용자 기기 자원을 소비하며 공급자 가용성에 의존한다. 별도 유료 서버/계정 생성 금지.

## 후보
- M2M100 418M: 원본 MIT, ko/zh 직접 다국어 번역 지원. Xenova ONNX 변환본 + Transformers.js를 우선 실험. 변환본 및 모든 의존 자산의 라이선스/버전 확인 전 배포 금지. https://huggingface.co/facebook/m2m100_418M ; https://huggingface.co/Xenova/m2m100_418M ; https://huggingface.co/Xenova/m2m100_418M/tree/main/onnx
- NLLB-200 distilled 600M: CC-BY-NC-4.0, 연구·비상업 비교 후보로만 검토. 실제 서비스 채택 전 모델 카드의 용도 제한 확인. https://huggingface.co/facebook/nllb-200-distilled-600M
- OPUS-MT: 더 작은 직접 한중 양방향 ONNX 모델의 가용성 및 라이선스 추가 검토. 영어 경유 번역은 의미 손실 위험으로 기본안 아님.
- Google Cloud NMT 무료 크레딧은 과금 가능성이 있어 제외. OpenAI 등 유료 API 및 비공식 번역 사이트 호출/스크래핑 제외. https://cloud.google.com/products/translate/pricing

## 브라우저 기반 구성
HTML/CSS/Vanilla JS 유지. Transformers.js (Apache-2.0) + ONNX Runtime, Web Worker로 추론을 분리하는 설계 후보. WASM CPU를 기본 호환 후보로, WebGPU는 기기별 검증 후 선택. 모델은 최초 번역 시 동의 후 다운로드, 진행률과 실패/재시도 안내, 캐시 재사용 가능 여부 확인. 모델·라이브러리 버전 고정, 출처 및 라이선스 기록. 사용자 문장은 외부 추론 API에 전송하지 않음; 다운로드 요청 자체의 네트워크 메타데이터는 외부 서버에 전달될 수 있음. https://huggingface.co/docs/transformers.js/en/index
모델 로드 실패, 메모리 부족, 느린 기기, 지원하지 않는 브라우저는 명시적 오류 처리. 유료 엔진 자동 전환 금지. 실제 동작 확인 전 번역 버튼 활성화 금지.

## 부가 기능
- pinyin-pro (MIT): 병음 생성 후보. 전체 번역문은 간체 한자 기본, 병음 선택 표시. 다음자, 성조, 분절 검증. https://github.com/zh-lx/pinyin-pro
- opencc-js (MIT AND Apache-2.0): 필요할 때 간체 표기 정규화 후보. 고유명사, 의미 변경 여부 검증. https://github.com/nk2028/opencc-js
- 핵심 표현: 검증된 자체 중한 단어/구절 데이터와 최장 일치 기반 추출부터 시작. 문맥상 뜻이 확실하지 않으면 일반 사전 뜻으로 표시하거나 생략. Kaikki/Wiktionary는 한국어 뜻의 범위와 개별 출처·라이선스 검토 후 사용 가능; 중국어-영어 사전을 한국어 사전으로 간주하지 않음. https://kaikki.org/kowiktionary/
- 상황별 번역/말투/대체 표현은 M2M100의 일반 번역 기능만으로 보장 불가. 검증된 규칙/데이터 또는 별도 무료 모델 검토 전까지 미구현/미확정.

## 검증 및 진행
S10: 모델 다운로드 크기(선택한 encoder/decoder 및 tokenizer 전체), 로컬 실행 가능성, 라이선스, 모듈/worker 경로, 취소/오류, 외부 텍스트 전송 여부 검증. S11: 양방향 실제 추론, 60개 초기 평가(각 방향 일상/고객응대/업무메신저/비즈니스/무역 각 6개), 의미/자연스러움/수치/고유명사/누락 평가. 속도·최초 로딩·메모리·모바일 비교. S13 확대 평가. 실측 전 품질 우위/지원 기기/다운로드 용량 보장 금지.
무료 후보가 품질·성능 기준에 미달하면 범위 축소 또는 대안 재검토. 유료 서비스 가입 및 연결은 별도 명시적 승인 전 금지.
