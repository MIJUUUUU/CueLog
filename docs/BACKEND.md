# 서버 연결 구조

앱은 서버를 직접 부르지 않고 `src/backend`의 연결 창구만 사용한다. 서버를 바꿀 때는 연결 부품 하나만 새로 만들고 `.env`의 `EXPO_PUBLIC_BACKEND`를 바꾼다. 화면과 훅은 고치지 않는다.

```
화면 · 훅 (useAuth, useDeckStore, pdf)
        │
        ▼
src/backend/types.ts   ← auth · decks · files · share 인터페이스
        │
        ├─ local.ts     로컬 모드: 이 기기에 저장
        ├─ appwrite.ts  개발용 Appwrite: 계정·발표 JSON·PDF 저장 및 공유
        └─ (출시 전)    내 명의 서버로 이전
```

| 창구    | 하는 일                                                 |
| ------- | ------------------------------------------------------- |
| `auth`  | 계정 조회·가입·로그인·로그아웃·프로필 수정              |
| `decks` | 사용자별 발표 불러오기·저장                              |
| `files` | PDF 저장과 불러오기 (`deck.pdf`에는 참조값만 저장)      |
| `share` | 권한별 공유 링크, 대본 수정, 발표 페이지 동기화         |

## 옮기기 쉽게 지키는 규칙

- 발표·페이지·기록의 ID는 앱이 만든다(`uid()`). 서버가 만든 ID에 의존하지 않는다.
- 데이터는 `src/core`의 타입 그대로의 단순한 JSON으로 저장한다. 서버 전용 기능에 데이터 모양을 맞추지 않는다.
- 서버 주소·프로젝트 ID는 `.env`에 둔다(`.env.example` 참고). 비밀 키는 앱에 넣지 않는다.
- 폼에 보여줄 오류는 `BackendError`로 던진다. 그 외 오류는 "서버에 연결하지 못했어요"로 처리된다.

## PDF 저장 방침

Appwrite 모드에서 새로 가져온 PDF는 Appwrite Storage에 비공개 파일로 저장한다. 발표 JSON에는 `appwrite-pdf:<파일 ID>` 참조만 저장한다. **기존에 가져온 PDF**는 기기에만 있으므로 원래 브라우저에서 PDF를 다시 가져와야 다른 기기에서 볼 수 있다. 로컬 모드의 PDF는 계속 기기에 저장한다.

서버 저장은 개발 단계다. 새 계정 생성과 프로필 설정까지 확인했지만, 새 브라우저에서 같은 발표를 불러오는 전체 흐름은 서버의 가입 요청 제한(429)으로 재검증하지 못했다. 실사용 데이터의 기기 간 동기화가 완료된 것으로 취급하지 않는다.

### Appwrite 개발 서버 준비

`.env.example`을 `.env`로 복사하고 `EXPO_PUBLIC_BACKEND=appwrite`로 설정한다. `EXPO_PUBLIC_APPWRITE_ENDPOINT`에는 Appwrite API 주소를, `EXPO_PUBLIC_APPWRITE_PROJECT`에는 프로젝트 ID를 넣는다. 아래 설정은 모두 해당 프로젝트에서 진행한다. API 키는 함수 실행 환경에서 관리한다.

1. 데이터베이스와 그 안의 테이블을 만든다. Appwrite 화면에 보이는 이름과 실제 ID는 다를 수 있다. 데이터베이스 ID를 `.env`의 `EXPO_PUBLIC_APPWRITE_DATABASE`에, 테이블 ID를 `EXPO_PUBLIC_APPWRITE_COLLECTION`에 적는다. 기존 API에서는 테이블을 컬렉션이라고 부른다.
2. 테이블의 **행별 보안**을 켠다. 테이블에는 로그인한 사용자에게 **Create만** 허용한다. Read·Update·Delete를 모든 사용자에게 주면 다른 사람의 발표가 노출될 수 있다. 앱은 각 행 생성 시 소유자에게만 Read·Update·Delete를 부여한다.
3. `data` 열을 **Mediumtext**로 만든다. 발표의 대본과 기록을 JSON으로 담으므로 16,383자로 제한되는 Text는 피한다. 새 빈 테이블이면 Required를 켜고, Array와 기본값은 사용하지 않는다. 소유자 구분은 `userId` 열이 아니라 행별 권한으로 처리한다.
4. 같은 프로젝트의 Storage에 PDF용 버킷을 만들고, 화면에 표시된 **실제 버킷 ID**를 `.env`의 `EXPO_PUBLIC_APPWRITE_PDF_BUCKET`에 적는다. 이름 `cuelog-pdfs`와 실제 ID는 다를 수 있다. **File security**를 켜고, 버킷 권한은 로그인한 사용자에게 **Create만** 허용한다. Read·Update·Delete를 버킷 전체에 허용하지 않는다. 앱이 업로드 시 소유자에게만 파일 권한을 부여한다. PDF 확장자를 허용하고 최대 파일 크기는 20MB 이상으로 설정한다.
5. Expo 서버를 재시작한 뒤 발표·대본·메모·PDF를 저장한다. 새로고침하고 다른 브라우저에서 같은 계정으로 로그인해 모두 복원되는지 확인한다. PDF 업로드가 실패하면 발표 데이터는 기존 상태로 남는다.

### 웹 소셜 로그인

Appwrite 프로젝트에서 Google·카카오 OAuth 공급자를 활성화하고, 개발 주소와 배포 도메인을 Web 플랫폼에 등록한다. 공급자 자격 증명은 Appwrite 콘솔에서 관리한다. 공유 링크에서 소셜 로그인을 시작하면 로그인 완료 후 같은 링크로 돌아온다. Apple 로그인과 네이티브 소셜 로그인은 준비 중이다.

## 서버 이전 순서(출시 전)

1. 새 서버용 부품(`src/backend/<서버>.ts`) 작성 후 `backends`에 등록
2. `.env`의 `EXPO_PUBLIC_BACKEND`와 주소 변경
3. 개발 중 데이터는 테스트용이므로 옮기지 않고 새로 시작한다(비밀번호는 서버 간에 옮길 수 없다)

## 공유 기능

공유 링크는 `server/share-api`의 Appwrite Function이 발급하고 검사한다. 함수는 링크 권한에 맞는 발표 필드와 Appwrite Storage에 저장된 PDF를 제공한다. 별도 `shares`·`share_live` 테이블과 함수 배포가 필요하다. 웹의 공유 화면은 `share_live` 행의 Realtime 이벤트를 받으면 발표를 다시 불러온다.

링크를 만들려면 Appwrite 모드에서 `EXPO_PUBLIC_SHARE_API_URL`과 `EXPO_PUBLIC_APPWRITE_LIVE_TABLE`을 모두 설정한다. 네이티브 앱에서는 `EXPO_PUBLIC_WEB_URL`도 필요하다. 실전 화면에서 링크를 만들면 기존 실시간 API로 현재 페이지를 전송한다. [공유 API 배포 안내](../server/share-api/README.md)
