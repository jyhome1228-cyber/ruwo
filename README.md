# RUWO · 루워

Korean–Chinese AI translation platform. Be yourself in any language.

어떤 언어로도 나답게.

## 개발 상태
v29: 검수 회화 표현 70개, 선택 가능한 말투, 세션 내 반복 번역 캐시, 모델 다운로드 경로·병렬화 최적화. [검수 기록](docs/qa/2026-12-21-v29-speed-conversation.md).

v27: RUWO 자체 CPU WASM 번역(Bergamot 2.1 모델, 영어 경유), 외부 번역 API·브라우저 내장 기능 제거. 방향별 약 111MB 다운로드. [실제 추론 검수 기록](docs/qa/2026-12-21-v27-bergamot.md).

v20: 실무 용어 210개, 부정·조건·의무·시간·완료·요청 말투 경고, 문맥 지정 Hy-MT2 실험 비교. [v20 검수 기록](docs/qa/2026-12-21-v20-engine-review.md).

v19: 실무 용어 112개(실험 후보), 불가능한 재번역 호출 사전 차단, 전체 280문장 실행 옵션과 선택 기반 검증실, 결재/결제 의미 경고. [v19 검수 기록](docs/qa/2026-12-21-v19-engine-review.md).

v18: 실무 용어 14개 및 수량·단위 연결 검토, 제한적 제품 개수 보정, Hy-MT2 용어 지정 비교 후보. 기존 UI·무료 방식 유지. [v18 검수 기록](docs/qa/2026-12-21-v18-engine-review.md).

v17 실험: 새 합성 홀드아웃 200문장, Hy-MT2 1.8B 웹 실험(명시 동의 후 WebGPU 다운로드), 공식 GGUF CPU 검증 스크립트. 공개 엔진과 원본 디자인 유지. [별도 비교 검증실](https://jyhome1228-cyber.github.io/ruwo/lab/hymt/) · [v17 검수 기록](docs/qa/2026-12-21-v17-engine-review.md).

v16 1차: 원본 디자인과 Chrome 무료 번역 유지. 실무 고위험 의미 경고 추가, 검증실에 자동 미채택 문맥 명확화 후보 G 추가. 기존 공개 v15.1에서 동일 80개 문장 두 모드 160회 실제 실행 성공. 의미 정확도는 개선 검증 중이며 새 기반 모델을 공개 엔진으로 교체하지 않음. [2026-12-21 검수 기록](docs/qa/2026-12-21-engine-review.md).

## 기술 및 구조
HTML, CSS, Vanilla JavaScript 기반 MPA. 빌드 도구 없음. 공개 UI는 로컬 WASM 엔진을 실행하며 고정된 모델 자산만 최초 다운로드한다.

- index.html: 메인 진입점
- assets/: 승인된 브랜드 자산
- css/: 공통 및 페이지별 스타일
- js/: 공통 및 기능별 스크립트, 번역 엔진 어댑터
- components/: 공통 HTML 조각 (정적 대체 마크업과 동기화)
- js/common/site-shell.js: 공통 조각 로더 및 사이트 기준 URL 처리
- data/: 언어 설정 및 테스트 데이터
- tests/: 검증 자료
- docs/: 브랜드 및 개발 기준

## 실행
프로젝트 상위 폴더에서 `python3 -m http.server 8000` 실행 후 `http://localhost:8000/ruwo/` 접속 (폴더명이 ruwo인 경우).
개발 저장소 GitHub Pages 예정 주소: https://jyhome1228-cyber.github.io/ruwo/
배포 설정 및 실제 접속 검증은 별도 진행.

## 로컬 상태 테스트
Node.js 환경에서 `node --test tests/translation-state.test.mjs` 실행. 사이트 자체에는 Node.js 런타임이 필요하지 않음.

## 개발 원칙
- 하위 경로 /ruwo/를 고려하여 상대 경로 및 모듈 기준 URL 사용.
- 확정된 브랜드 자산 유지. 미확정 메뉴, 디자인 및 기능 임의 추가 금지.
- API 선정 및 연동 전 실제 번역 제공을 주장하지 않음.
- 공개 저장소에 API 키, 인증 정보, 개인정보를 포함하지 않음.
- 번역 품질은 의미 보존, 정확성, 자연스러움, 문맥, 말투, 용어, 숫자·단위·고유명사, 추가·누락 기준으로 검증.
- 단계별 변경 범위, 커밋, 검증 결과 및 제한 사항 기록.
