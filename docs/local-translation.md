# S11 — 한중 양방향 추론 실험 기반 (부분 완료)
S10 배포 성공 확인. M2M100 후보 유지. OPUS-MT 영어 경유 모델은 기본안 제외. 개발 실행 환경에서 huggingface.co DNS 조회 실패로 모델 다운로드/실제 추론 미검증. 공개 메인 UI 변경 없음.
Worker translate 메시지와 ko/zh 언어 코드 매핑, request ID, 결과/오류 처리, 동시 실행 제한, 취소 및 시간 초과 추가. 200 Unicode 코드 포인트 실험 입력 제한 및 max_new_tokens 512는 임시값으로, 실제 토큰 길이/출력 잘림 검증 후 변경. 간체 보장 미검증. 입력 문장은 worker 메시지로 전달하며 외부 전송 여부는 실제 런타임 네트워크 검증 필요.
Mock 테스트는 모델 성능 증거가 아님. 공개 연결 전 실제 브라우저 모델 로딩, 양방향 추론, 라이선스, 네트워크 확인, 동의 UI 및 결과 복사 검증 필수. 유료 fallback 금지.
실행: node --test tests/*.test.mjs
참고: https://huggingface.co/Xenova/m2m100_418M

## S11 보완 검증 (2026-12-16)
Node v22.16.0: node --test tests/*.test.mjs, 12 pass / 0 fail / 0 skip. 로컬 실행에 사용한 6개 파일의 git blob SHA가 원격 커밋 0cb2945의 SHA와 모두 일치함. 실제 모델 추론이 아닌 mock/state 단위 테스트임. S11 부분 배포 성공 확인. 실행 환경 curl huggingface.co DNS 실패(code 6), GitHub 직접 연결도 DNS 실패; 사용자의 브라우저 또는 GitHub Actions 러너에서의 접근 가능 여부는 별도 확인 필요. 공개 메인 화면은 비활성화 유지. 다음: 별도 실험 페이지에서 명시적 다운로드 동의 후 고정 모델을 검증하거나 네트워크 접근 가능한 검증 환경에서 실제 추론 수행. 사용자 비용/결제 금지. 경량 모델 추가 검토는 아직 미완료.

## S11 실험 페이지
lab/index.html: 메인 메뉴 미연결, 검색 비노출 요청(noindex, 접근 제한 아님). 명시적 동의 후 764MB급 모델 로딩, 파일별 진행률, 취소, 양방향 예문, 실제 worker 결과, 경과 시간, 복사. 개인정보/기밀 입력 금지. 실제 다운로드/브라우저 추론 및 의존 라이선스 최종 검증은 아직 미완료. 공개 메인 화면 변경 없음.

## 비교 검증
사용자 브라우저 M2M100 중국어→한국어 실행 성공 1.21초. 입력: 我是韩国人，你是哪国人？你会说中文吗？ 출력: 한국인인데, 당신은 어떤 나라인 것인가? 마지막 질문 누락 및 부자연스러움으로 사례 불합격. A 전체/B Intl.Segmenter 문장별/C Chrome Translator API 비교 기능 추가. 문장 분리로 의미 보존 보장 불가. Chrome availability, 명시적 다운로드 동의, create, monitor, translate, destroy 연결. 지원 및 실제 품질 미검증. https://developer.chrome.com/docs/ai/translator-api

## 60개 초기 평가 세트
5분야×6문장쌍, 60방향별 입력(독립 원문 30쌍). 사용자 비교 캡처: A 1.25초 마지막 질문 누락, B 2.16초 의미 보존/번역투, C 의미 보존/비교적 자연스러움, 시간 미확인. 단일 사례로 엔진 확정 금지. 일괄 10/60개, A/B/C 선택, 실제 결과·시간·숫자 검토 신호 및 수동 종합 평가, JSON 내보내기. 참조는 정답 문자열 강제가 아니며 의미/자연스러움 자동 판정 없음. 표현 보정은 평가 데이터 확보 후 별도 실험. 실제 일괄 브라우저 실행 미검증.

## 2026-12-18 실제 평가 후 수정
사용자 제공 10입력/30건 중 A/B 10건씩 출력, C 중→한 5건 출력, 한→중 5건 user gesture 오류. C 양방향 각각 직접 클릭으로 세션 생성, 일괄 실행에서 준비된 세션만 재사용. 기본 60개/C만 선택. 메인 홈페이지에 동일 native adapter 기반 검증용 베타 연결(명시적 다운로드 동의, 200자 임시 제한, 결과 복사, 변경 시 이전 응답 무효화). 브라우저 미지원은 안내, 유료 fallback 없음. 실제 수정 후 60건 결과 및 메인 UI 실사용 품질 미검증. 정식 출시 보류. 병음/핵심 표현 미구현.

## Quality v2 offline replay
Node 22.16.0, v1 8/8 tests; actual captured Chrome 60 rows replay revealed particle errors on 2 rows and 1 false warning. v2 fixes particles, short-wait warning and ambiguous repeated/mixed contexts; 12/12 unit tests pass locally. Offline replay 60/60, 8 modified, 52 unchanged, 3 flagged. Not fresh inference or independent linguistic accuracy score. Main and lab already share quality module. Further semantic errors remain; browser integration and independent evaluation pending.

## Quality v3
Added 11 source-gated phrase rules, deadline/dispatch/walking warnings, and conservative multi-sentence/quotation guards. Node 22.16.0: 13 new tests passed; offline replay of 60 captured outputs: v2 8 changed, v3 17 changed, 9 incremental, 6 warning rows. Changes are not a certified quality pass rate. No fresh inference or live main-page test. Existing 60 examples influenced rule selection; independent evaluation remains required.

## Shared pipeline experiment
Main, manual Chrome lab and batch now use translateWithQuality. On warning/question punctuation deficit, 2–4 complete sentences may be retried, with cancellation and source coverage check. Candidate is recorded for review, never auto-replaces displayed output. Single clauses/quotes skipped. Six mock tests authored; fresh browser inference and linguistic review pending. No paid API.

## Independent evaluation and homepage diagnostics
30 new directional inputs across five categories (15 pairs), zero exact source overlap with original 60, not used to tune existing rules. Lab defaults to new 30 and exports actual selected dataset identifier. Homepage ?qa=1 enables opt-in URL diagnostic panel; only this page's in-memory results are kept, max 100, local export/clear, no server or persistent storage. Actual inference and UI interaction remain unverified; no automatic candidate selection without evidence. Two dataset tests authored.

## Quality v4
Source-grounded concept rules and ordered gross/net kg association checks; narrow polite resend rule; ambiguous deposit unchanged. Node 22.16.0: 41/41 quality/context/pipeline/semantic tests passed. Offline replay: initial 60, 18 changed and 6 warning rows; former holdout 30, 5 changed and 3 warning rows. Former holdout now development data; no new inference or live v4 homepage verification. Not general semantic understanding or an accuracy score.
