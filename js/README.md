# JavaScript
common/site-shell.js는 공통 HTML 조각 로드 및 사이트 상대 URL 해석을 담당한다. 페이지별 인터랙션 및 번역 엔진 어댑터는 별도로 관리한다. 외부 라이브러리는 필요성 검토 후 적용한다.

pages/translator.js: 메인 UI 이벤트 및 렌더링. pages/translation-state.mjs: DOM과 독립된 순수 상태 처리. 번역 엔진은 추후 별도 모듈로 분리.
