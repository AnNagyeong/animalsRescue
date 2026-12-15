# animalsRescue | 품으로

전국 구조동물 공고를 검색하고 보호소 위치를 확인한 뒤 관심 동물과 개인 메모를 계정별로 저장하는 웹앱입니다.

- **공공데이터** ④ [농림축산검역본부 국가동물보호정보시스템 구조동물 조회 서비스](https://www.data.go.kr/data/15098931/openapi.do)
- **기술** HTML, CSS, Vanilla JavaScript, Firebase Authentication, Cloud Firestore, Kakao Maps, Node.js, GitHub Actions
- **GitHub Pages 배포 예정 주소** [품으로](https://annagyeong.github.io/animalsRescue/)

## 주요 기능

- 이름과 이메일, 비밀번호로 가입하고 로그인하면 표시 이름을 확인할 수 있습니다.
- 종류, 지역, 품종, 보호소, 공고 기간으로 검색하고 마감 임박순으로 정렬합니다. 공고 종료 후에도 보호 중일 수 있습니다.
- 종류, 나이, 체중, 지역 중 선택한 조건의 일치율로 추천합니다. 출생 연도 차이로 나이를 추정하며 입양 적합도를 뜻하지 않습니다.
- 지도에서 보호소를 선택하면 해당 주소의 동물을 표시합니다. 상세 주소를 찾지 못한 위치는 인근으로 표시합니다. 방문 전 보호소에 문의하세요.
- 내 주변을 누르면 위치 권한을 요청하고 직선거리순으로 보호소를 정렬합니다. 현재 좌표는 메모리에서만 사용합니다.
- 찜과 개인 메모는 본인 계정에 저장됩니다. 찜을 해제하면 메모도 삭제됩니다.
- 종류, 성별, 지역별 통계는 현재 검색 결과에 한정됩니다.

## 로컬 실행

Node.js 22 이상에서 node preview.mjs를 실행하고 [로컬 웹앱](http://localhost:3000/)을 엽니다. Windows에서는 start.cmd를 사용할 수 있습니다.

기본 데이터는 animals.js에 저장된 공고 300건입니다. 갱신 시각은 화면에 표시됩니다. 환경 변수 DATA_KEY에 공공데이터 인증키를 설정한 뒤 node refresh.mjs를 실행하면 공고 중 최대 200건과 공고 종료 후 보호 중 최대 100건을 다시 수집합니다.

카카오 지도는 실행 전 환경 변수 KAKAO_JAVASCRIPT_KEY에 JavaScript 키를 설정하고 카카오 개발자 콘솔에 로컬 및 배포 도메인을 등록하세요. 키가 없으면 보호소 목록과 상세 주소 검색 지도를 사용합니다. JavaScript 키는 실행 시 브라우저에 노출되므로 허용 도메인을 제한하세요. REST API 키는 사용하지 않습니다.

## 배포

1. Settings → Pages → Source에서 GitHub Actions를 선택합니다.
2. Settings → Secrets and variables → Actions의 Secrets에 DATA_KEY와 KAKAO_JAVASCRIPT_KEY를 등록합니다. DATA_KEY가 없으면 저장된 공고를 사용합니다.
3. Actions → Publish → Run workflow로 배포합니다. 자동 배포를 원하면 Actions의 Variables에 PAGES_ENABLED를 true로 등록합니다. main에 푸시하거나 6시간 간격으로 실행됩니다.
4. Firebase Authentication에서 이메일/비밀번호를 활성화하고 배포 호스트를 승인된 도메인에 추가합니다. 기본 Firestore에 firestore.rules가 적용되어 있는지 확인합니다. config.js는 animals-e0f93의 공개 웹 앱 설정입니다.
