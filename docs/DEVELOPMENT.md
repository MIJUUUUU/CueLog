# Cuelog

Expo SDK 55 + React Native + TypeScript 기반 발표 연습 앱/웹 첫 버전.

## 실행

프로젝트 루트(`cuelog/`)에서 Node 22 이상, npm 환경으로 실행한다:

```sh
npm ci
npm run web
npm run typecheck
npm test
npm run build
```

웹 정적 출력은 `dist/`다. `public/pdf.worker.min.mjs`는 pdfjs-dist 5.4.624와 동일한 버전의 워커다. PDF 라이브러리를 업데이트할 때 이 파일도 같이 갱신한다.

## iPad / iOS

```sh
npm run ios
```

Xcode와 CocoaPods가 필요하다. PDF 렌더러(`react-native-pdf`, `react-native-blob-util`)가 네이티브 모듈을 사용하므로 **Expo Go 대신 네이티브 개발 빌드**가 필요하다. iOS JavaScript 번들 생성은 검증했으나 Xcode 바이너리 빌드와 실제 iPad 동작은 아직 검증하지 않았다. 앱스토어 배포 전 번들 ID, 서명, 앱 아이콘, 개인정보 안내, 실기기 QA를 확정해야 한다.

## 구현 범위

현재 UI는 [작업지 중심 개편](WORKSHEET_UPDATE.md)을 반영했다. 왼쪽 PDF / 오른쪽 대본 → 완성(읽기 전용) → 수정 또는 연습 흐름이며, 문장 선택 형광펜·메모와 실전 연습 시간 저장을 추가했다. PDF 내보내기는 후속 기능이다.

- 발표 생성·편집·삭제와 예제 발표.
- PDF 불러오기(20MB/100쪽), 페이지별 대본과 문장별 메모. 현재 작성 UI는 전체 목표 시간만 설정하며 페이지별 실제 시간을 기록한다.
- 전체·페이지별 타이머, 일시정지, 재방문 시간 누적, 체크.
- 동일 자료 버전·연습 유형 간 회차 비교.
- 실전 연습: 체크 작성 숨김, 대본·기존 문장 메모는 읽기 전용. 대본만 보기·글자 크기·타이머 설정.
- 웹 IndexedDB / 네이티브 AsyncStorage 및 파일 저장.
  - 웹은 발표 데이터(`data`)와 PDF 원본(`pdfs`)을 별도 저장소에 둔다. 발표에는 `cuelog-pdf:<id>` 참조만 저장하므로 자동 저장 시 PDF를 다시 쓰지 않는다. 어떤 발표도 참조하지 않는 PDF는 저장할 때 함께 삭제된다.
  - 이전 버전에서 data URL로 저장된 PDF는 처음 불러올 때 자동으로 옮긴다.
- 앱이 비활성화되면 자동 일시정지. 웹 새로고침은 진행 중 기록 소실 안내.

1초 이상 기록되지 않은 페이지가 있으면 부분 연습으로 분류한다. 이 기준은 실제 말하기 완료를 판별하는 것이 아니라 기록 분류 기준이다.

## 공통 구조

- `src/theme.ts`: 앱·웹 공통 색상과 크기 기준. 버튼 높이는 48px.
- `src/components/ui.tsx`: Button, Field, Dialog, Icon.
- `src/core/model.ts`: 발표·페이지·회차 데이터.
- `src/core/timer.ts`: 플랫폼 독립 타이머.
- `src/platform/storage(.web).ts`: 기기별 영속 저장.
- `src/platform/pdf(.web).tsx`: 기기별 PDF 선택·표시.
- `src/core/sharing.ts`: 이후 서버 연동 시 지킬 권한 계약. 실제 공유 기능은 아직 없다.

현재 데이터는 기기/브라우저에만 저장되며 서버와 동기화되지 않는다. 브라우저 데이터를 삭제하면 로컬 데이터가 지워진다. 웹과 앱 간 이동·백업은 아직 지원하지 않는다. PDF 교체 시 기존 대본과 메모 초기화를 먼저 안내한다. 네이티브 PDF 원본 정리는 후속 과제다.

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

실기기 UI 검증 → 저장/복구·PDF 사용성 보완 → 로그인·서버 저장 → 팀원용/청중용 링크 → 실시간 페이지 동기화 순으로 진행한다. 서버는 청중 요청에 대본이나 개인 메모를 반환하지 않아야 한다. 개발 중인 공유 기능을 작동하는 버튼처럼 노출하지 않는다.
