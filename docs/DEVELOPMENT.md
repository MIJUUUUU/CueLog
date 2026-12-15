# Cuelog

Expo SDK 55, React Native, TypeScript로 만든 발표 연습 앱·웹 프로젝트.

## 실행

프로젝트 루트에서 Node.js 22 이상과 npm으로 의존성을 설치하고 웹을 실행한다. Pull로 `package-lock.json`이 바뀐 경우에도 `npm ci`로 설치 상태를 맞춘다.

```sh
npm ci
npm run web
```

타입 검사, 전체 자동 테스트, 웹 빌드는 아래 명령을 사용한다. 현재 `npm test`는 `tests/*.test.ts`만 실행하며, 전체 실행에는 공유 API의 `.mjs` 테스트도 포함한다.

```sh
npm run typecheck
node --import tsx --test tests/*.test.ts tests/*.test.mjs
npm run build
```

웹 정적 출력은 `dist/`다. `public/pdf.worker.min.mjs`는 pdfjs-dist 5.4.624와 동일한 버전의 워커다. PDF 라이브러리를 업데이트할 때 이 파일도 같이 갱신한다.

기본 실행은 로컬 모드를 사용한다. Appwrite 계정, 서버 저장, 공유를 검증할 때는 `.env.example`을 `.env`로 복사하고 `EXPO_PUBLIC_BACKEND=appwrite`와 필요한 값을 설정한 다음 Expo를 재시작한다. [백엔드 설정](BACKEND.md) · [공유 API 배포](../server/share-api/README.md)

## iPad / iOS

```sh
npm run ios
```

Xcode와 CocoaPods가 필요하다. PDF 렌더러(`react-native-pdf`, `react-native-blob-util`)가 네이티브 모듈을 사용하므로 **Expo Go 대신 네이티브 개발 빌드**가 필요하다. iOS JavaScript 번들 생성은 검증했으나 Xcode 바이너리 빌드와 실제 iPad 동작은 아직 검증하지 않았다. 앱스토어 배포 전 번들 ID, 서명, 앱 아이콘, 개인정보 안내, 실기기 QA를 확정해야 한다.

## 구현 범위

작업지는 왼쪽 PDF와 오른쪽 대본을 함께 보여 준다. 대본을 완성하면 읽기 화면이 열리고, 다시 수정하거나 연습·실전으로 이동할 수 있다. 초기 화면 개편 과정은 [작업지 변경 기록](WORKSHEET_UPDATE.md)에 남아 있다. PDF 내보내기는 후속 기능이다.

- 발표 생성·편집·삭제, 예제 발표, 제목 검색과 목록 더 보기.
- PDF 불러오기(20MB/100쪽), 페이지별 대본과 문장별 메모. 현재 작성 UI는 전체 목표 시간만 설정하며 페이지별 실제 시간을 기록한다.
- 전체·페이지별 타이머, 일시정지, 재방문 시간 누적, 체크.
- 동일 자료 버전·연습 유형 간 회차 비교.
- `연습`은 타이머와 기록을 제공한다. `실전`은 자료·대본과 페이지 이동을 제공하며, 공유가 연결되어 있으면 발표 상태와 현재 페이지를 서버로 보낸다.
- 로컬 모드는 웹 IndexedDB와 네이티브 AsyncStorage·파일 저장소를 사용한다.
  - 웹은 발표 데이터(`data`)와 PDF 원본(`pdfs`)을 별도 저장소에 둔다. 발표에는 `cuelog-pdf:<id>` 참조만 저장하므로 자동 저장 시 PDF를 다시 쓰지 않는다. 어떤 발표도 참조하지 않는 PDF는 저장할 때 함께 삭제된다.
  - 이전 버전에서 data URL로 저장된 PDF는 처음 불러올 때 자동으로 옮긴다.
- Appwrite 모드는 계정과 발표 데이터를 서버에 저장하고, 새 PDF를 비공개 Storage에 저장한다. 서버에 저장된 PDF는 `appwrite-pdf:<id>`로 참조한다. 기존 로컬 PDF는 Appwrite 모드에서 다시 가져와야 다른 기기나 공유 링크에서 열 수 있다.
- 공유 API는 보기·함께 연습·대본 수정 링크를 제공한다. 웹의 보기·연습 화면은 Appwrite Realtime으로 발표자의 페이지 이동을 따라갈 수 있다.
- 앱이 비활성화되면 자동 일시정지. 웹 새로고침은 진행 중 기록 소실 안내.

한 페이지라도 기록 시간이 1초 미만이면 부분 연습으로 분류한다.

## 공통 구조

- `src/theme.ts`: 앱·웹 공통 색상과 크기 기준. 버튼 높이는 48px.
- `src/components/ui.tsx`: Button, Field, Dialog, Icon.
- `src/core/model.ts`: 발표·페이지·회차 데이터.
- `src/core/timer.ts`: 플랫폼 독립 타이머.
- `src/platform/storage(.web).ts`: 기기별 영속 저장.
- `src/platform/pdf(.web).tsx`: 기기별 PDF 선택·표시.
- `src/backend/`는 로컬 및 Appwrite 모드의 계정·발표·PDF 저장과 공유 연결을 담당한다.
- `src/core/sharing.ts`는 공유 권한·공개 범위·실시간 상태의 타입을 정의한다.
- `src/screens/SharedScreen.tsx`와 `server/share-api/`는 공유 화면과 Appwrite Function을 구현한다.

PDF를 교체하면 같은 번호의 페이지에 대본과 메모를 유지한다. 새 PDF보다 뒤에 남는 대본은 대본 전용 페이지로 보관한다.

## 검증 기록 (2026-12-15)

- Node.js 22에서 전체 자동 테스트 28개 통과. 공유 API는 모의 Appwrite 응답으로 검증했다.
- 임시 작업본에 `npm ci`로 의존성을 설치한 뒤 타입 검사와 웹 export를 통과했다.
- Chrome에서 모의 Appwrite 서버로 실전 공유를 확인했다. 키보드로 공유 창을 열고 링크를 만든 뒤, 현재 페이지 동기화 실패를 재시도하고 링크를 복사했다. 공유 창을 닫은 뒤에도 같은 발표 페이지가 유지됐다. 실제 배포 서버와 두 기기 간 연결은 별도 검증이 필요하다.

## 검증 결과 (2026-12-02)

- 최신 문장 도구 개선본: TypeScript, 자동 테스트 9개, 웹 export 통과.
- 아래 iOS export 결과는 작업지 개편 버전 기준이며, 이후 문장 도구 개선본의 네이티브 번들/실기기 확인은 남아 있다.

- TypeScript 검사 통과.
- 타이머 일시정지·페이지 재방문·체크 시각 테스트 통과.
- 비교 대상 버전·부분/전체 필터 테스트 통과.
- Expo 웹 export와 iOS JavaScript export 통과.
- 로컬 index.html과 PDF 워커 HTTP 200 확인.
- 브라우저 제어 호스트 연결 실패로 실제 화면·반응형·PDF 업로드의 브라우저 E2E는 미검증.
- iPad 실기기 및 Xcode 바이너리 빌드는 미검증.
- npm audit: 6건(중간 3, 높음 3). Expo 개발 도구의 zod/minimatch/glob 의존성 경로에서 보고됨. 정적 웹 배포에는 개발 CLI가 실행되지 않음. 무리한 메이저 버전 강제 교체는 하지 않았으며, 공개 배포·CI 확대 전에 호환되는 상위 SDK/패치로 재검토할 것.

## 다음 단계

배포 환경에서 카카오·Google 로그인, 다른 브라우저에서 발표와 PDF 복원, 공유 링크별 접근, 실전 페이지 따라가기와 링크 중지를 확인한다. iPad 실기기에서는 PDF 선택·배치와 대본의 문장 선택을 검증한다.

## 검증 기록 (2026-12-11)

- 현재 코드의 TypeScript 검사와 웹 export 통과.
- `node --import tsx --test tests/*.test.ts`로 자동 테스트 14개 통과. 기본 `npm test`는 이 실행 환경의 IPC 소켓 권한 오류로 시작하지 못해 동일한 테스트 파일을 Node 테스트 러너로 실행했다.
- 현재 코드의 iOS JavaScript export 통과. Xcode 바이너리 빌드와 iPad 실행을 검증했다는 뜻은 아니다.
- 웹 빌드의 `index.html`과 `pdf.worker.min.mjs`가 로컬 HTTP 서버에서 모두 200 응답을 반환했다.
- 브라우저 제어 연결 실패로 PDF 선택·렌더링, 대본 자동 저장·새로고침 복원, 문장 드래그·메모, 반응형 배치를 실제 화면에서 검증하지 못했다. iOS 시뮬레이터 서비스도 이 환경에서 연결되지 않았다.
- 다음 검증은 실제 브라우저에서 발표 생성 → PDF 가져오기 → 대본 수정 → 완성 → 문장 표시·메모 → 연습 → 새로고침 후 복원까지 한 흐름으로 수행하고, 이어서 iPad 실기기에서 같은 흐름과 화면 회전을 확인한다.
