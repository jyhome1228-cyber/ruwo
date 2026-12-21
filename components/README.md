# Components
header.html 및 footer.html은 공통 HTML 조각이다. js/common/site-shell.js가 모듈 기준 사이트 루트로 경로를 해석하고 로드한다. 각 페이지의 정적 대체 마크업도 유지하여 JS 비활성화 또는 로드 실패 시 사용 가능하도록 한다. 조각 변경 시 대체 마크업도 동기화한다. Navigation은 확정된 메뉴 및 실제 목적지가 생긴 뒤 추가한다.
