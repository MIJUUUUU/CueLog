# 공유 API 배포

`index.mjs`는 Appwrite Function(Node.js 22+)이다. 앱에서는 이 함수의 **Domain URL**만 사용한다. 함수의 API 키는 앱이나 `.env`에 넣지 않는다.

## Appwrite 설정

1. 기존 Cuelog 데이터베이스에 `shares` 테이블을 만든다. 현재 테이블 ID는 `6b1f89b0003b42a12398`이다.
2. `deckId` 열은 Varchar(36자, Required), `data` 열은 Mediumtext(Required)로 만든다. `deckId`에 Key 인덱스를 추가한다.
3. 이 테이블은 클라이언트 권한을 주지 않는다. 공유 API 함수만 읽고 쓴다. 행별 보안도 켤 필요가 없다.
4. 같은 DB에 `share_live` 테이블을 추가한다. 현재 테이블 ID는 `6b1f8aeb0029ae3d8636`이다. `pageId` Varchar(36자, Required), `status` Varchar(16자, Required), `revision` Integer(Required) 열을 만든다. **행별 보안은 켜고**, 테이블 권한은 비워 둔다. 함수가 만드는 각 행에만 `Any → Read`가 붙는다. 이 공개 행에는 현재 페이지 ID와 진행 상태만 있고, 공유 링크 ID·발표 내용·사용자 정보는 없다. 링크 ID와 실시간 행 ID는 서로 다른 무작위 값이다.
5. Functions에서 Node.js 22+ 함수를 만들고 Root directory를 `server/share-api`, Entrypoint를 `index.mjs`로 설정한다. Domain URL을 활성화하고 Execute access는 `Any`로 둔다. 함수는 요청의 링크 권한을 확인하고 로그인이 필요한 요청의 Appwrite JWT를 검증한다.
   Git 연결 대신 수동 배포할 경우 이 디렉터리에서 `tar -czf /tmp/cuelog-share-api.tar.gz index.mjs logic.mjs package.json`을 실행하고, Appwrite 함수의 **Create deployment → Manual**에서 파일을 올린다. Entrypoint는 `index.mjs`다.
6. 함수의 Settings → Scopes에서 `rows.read`, `rows.write`, `files.read`만 선택한다. 콘솔이 기존 API 명칭을 쓰면 이에 대응하는 문서 읽기·쓰기 및 파일 읽기 권한을 선택한다.
7. 함수 환경 변수에는 아래 다섯 값을 넣는다. `APPWRITE_FUNCTION_API_ENDPOINT`, `APPWRITE_FUNCTION_PROJECT_ID`, 실행용 임시 API 키는 Appwrite가 제공한다.

   ```text
   CUELOG_DATABASE=6b1bae4e00320b60ea9a
   CUELOG_DECKS_TABLE=6b1bae820019e6ee00a4
   CUELOG_LINKS_TABLE=6b1f89b0003b42a12398
   CUELOG_LIVE_TABLE=6b1f8aeb0029ae3d8636
   CUELOG_PDF_BUCKET=6b1f7f46001161cf328d
   ```
8. 앱 `.env`에서 `EXPO_PUBLIC_BACKEND=appwrite`를 설정한다. `EXPO_PUBLIC_SHARE_API_URL`에 함수 Domain URL, `EXPO_PUBLIC_APPWRITE_LIVE_TABLE`에 `share_live` ID를 넣고 Expo를 재시작한다. 공개 웹 주소를 링크에 고정하거나 네이티브에서 링크를 만들려면 `EXPO_PUBLIC_WEB_URL`에 배포된 웹 주소를 넣는다. 웹에서 이 값이 비어 있으면 현재 접속 주소를 사용한다. `localhost` 링크는 같은 컴퓨터에서만 열린다.

Appwrite 프로젝트의 Web 플랫폼에 실제 웹 배포 도메인을 등록해야 해당 주소에서 API와 Realtime 연결이 허용된다.

Auth 설정에서 JWT가 활성화되어 있어야 수정·연습 링크의 로그인 여부를 확인할 수 있다.

## 권한과 화면

- `보기만` 링크는 로그인 없이 열 수 있다. `발표 자료만`을 선택하면 응답에 대본이 포함되지 않는다.
- `함께 연습`은 로그인 후 공유 화면의 타이머를 사용한다. 이 시간은 개인 연습 기록에 저장되지 않는다.
- `대본 수정`은 로그인 후 공유 화면에서 페이지별 대본을 편집한다. 서버의 발표 갱신 시각과 편집 시작 시점의 값이 다르면 새로고침 안내를 표시한다.
- 발표자가 `실전`에서 페이지를 넘기면 웹의 보기·연습 화면에서 자동으로 따라갈 수 있다. 수신자는 자동 따라가기를 끌 수 있다.
- 공유 응답은 링크 범위에 따라 발표 제목, 페이지, PDF, 대본을 제공한다. 소유자가 링크를 중지하면 서버에서 이후 요청을 거부한다.
- 공유 PDF는 Appwrite Storage에 저장된 파일만 제공한다. 기기에만 남아 있는 PDF는 Appwrite 모드에서 다시 가져온다.

공유 API는 개인 발표 문서와 비공개 PDF를 직접 공개하지 않는다. 공유 요청마다 링크 권한을 확인하고 필요한 필드만 돌려준다.
