# 교안 방(lesson/)

AZIT 첫 화면의 검사 코드 창에 여섯 자리 교안 코드를 누르면 열리는 성경교육 교안 서재예요. 우선 **담당자 계정 혼자** 써요.

- 주제와 상황으로 교안을 찾고, 글 속 성구 주소를 누르면 본문이 옆에 열려요. 교안마다 팁, 예시, 메모를 덧붙여요.
- 성구 본문은 `lesson/bible/NN.json`(개역한글판 1961, 한 줄에 `[장, 절, 본문]`, 시편 표제는 절 0)에서만 가져와요. 글자를 고치지 않아요.
- 성구 주소 읽기는 `lesson/refs.js`예요. 고치면 `node tools/lesson-check.mjs`를 돌려요.

## 저장

- 교안은 `lessons/items/{id}` `{ title, topics[], situations[], summary, body, refs, createdAt, updatedAt }`
- 덧붙인 글은 `lessons/notes/{id}` `{ lesson, kind: '팁'|'예시'|'메모', text, createdAt, updatedAt? }`
- `firebase/database.rules.json`을 Firebase 콘솔에 **다시 게시해야** 저장이 돼요. 규칙을 고치면 `node tools/rules-check.mjs`로 확인해요.

## 코드 바꾸기

`assets/js/config.js`의 `LOCKS.lesson`에 `'azit-starmoon:lesson:<여섯 자리>'`, `LOCKS.lessonHead`에 `'azit-starmoon:lesson-head:<앞 네 자리>'`의 SHA-256 값을 넣어요. 앞 네 자리는 검사 코드나 숨은 방 번호와 겹치면 안 돼요.

공개 저장소라서 코드를 보는 사람에게는 이 방이 있다는 게 보여요. 교안 내용은 로그인과 보안 규칙이 지켜요.

## 파일에서 가져오기
목록 위의 '파일에서 가져오기'로 교안 모음을 한 번에 넣는다. 파일은 `{ "lessons": [{ "id", "title", "topics", "situations", "summary", "body", "refs" }] }` 모양의 JSON이다.
같은 id의 교안이 이미 있으면 고친 내용을 지키려고 건너뛴다. 하나라도 모양이 틀리면 아무것도 넣지 않는다. 교안 파일은 공개 저장소에 올리지 않는다.

## 성경 읽기와 찾기
위쪽 '성경'에서 책과 장을 골라 읽고(`#b-43-3-16`은 요한복음 3장 16절), 낱말로 구절을 찾는다(`#s-낱말`). 띄어 쓴 낱말이 모두 들어 있는 절만 나온다. 읽던 곳은 이 기기에만 남는다. 찾을 때 66권을 한 번 내려받고 화면을 닫을 때까지 다시 받지 않는다.
난하주와 단락 표제는 담지 않았다.
