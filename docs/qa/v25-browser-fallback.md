# v25 — 내장 모델 미지원 대응

사용자 화면에서 Chrome Translator API가 노출되어도 create()가 NotSupportedError로 실패하는 사례를 확인했다. v24의 버튼 활성화만으로는 해결되지 않는다. v25는 기존 M2M100 WASM worker와 모델 로더를 홈에 연결한다. Chrome native를 우선하며 실패한 경우 대체 다운로드 안내와 버튼을 표시한다. API가 아예 없거나 ?engine=local로 연결하면 처음부터 대체 경로를 표시한다. 모델 약 764MB(런타임 등 별도), 사용자 클릭 이후에만 다운로드, 취소 가능. 외부 CDN과 모델 저장소에 접속하여 정적 런타임/모델 파일을 가져오며 기밀 문장 사용은 권장하지 않는다. 유료 API/비공식 번역 프록시를 사용하지 않는다.

검증: Node 220건 통과, 사용자 화면과 같은 NotSupportedError 및 API 미지원 조건에서 대체 worker 선택과 명시적 다운로드 클릭, 가상 worker 양방향 로딩 흐름 테스트. 실제 WASM 브라우저 모델 다운로드와 현재 기기의 추론은 별도 확인 필요. 기존 사용자 실험에서 M2M100의 실제 중한 추론 사례는 docs/local-translation.md에 기록되어 있으나 번역 품질이 Chrome보다 떨어지는 사례도 있었다.
