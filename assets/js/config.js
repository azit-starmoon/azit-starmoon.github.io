// AZIT : Star&Moon — 사이트 설정
// FIREBASE 값을 null로 바꾸면, 로그인과 저장이 이 기기 안에서만 동작하는 체험 모드가 된다.

export const SITE = {
  name: 'AZIT : Star&Moon',
  shortName: 'AZIT',
  tagline: '마음의 지도를 그려 보는 작은 검사실',
};

export const FIREBASE = {
  apiKey: 'AIzaSyBWIV1WQRooKiCzJrUgoqOeWSPU6B49FsA',
  authDomain: 'azit-starmoon.firebaseapp.com',
  databaseURL: 'https://azit-starmoon-default-rtdb.asia-southeast1.firebasedatabase.app',
  projectId: 'azit-starmoon',
  storageBucket: 'azit-starmoon.firebasestorage.app',
  messagingSenderId: '39192132137',
  appId: '1:39192132137:web:b08cb699b667e639f4fa38',
};

export const FIREBASE_SDK = 'https://www.gstatic.com/firebasejs/10.12.0/';

// 계정 단계: 담당자 > 관리자 > 상담사.
// 담당자는 이 구글 계정 하나예요. 화면에서 담당자 기능(관리자 지정, 다른 계정 결과 공유·지우기, 생년월일 넣기, CSV, 문항 분석)을 여는 데 써요.
// 보안 규칙(firebase/database.rules.json)에도 같은 주소가 있어요. 바꿀 때는 둘 다 바꾸고 규칙을 다시 게시해요(tools/rules-check.mjs가 둘이 같은지 봐요).
export const OWNER_EMAIL = 'petter350329@gmail.com';

// 화면 잠금 번호. 번호 그대로가 아니라 'azit-starmoon:<종류>:<번호>'의 SHA-256 값만 둔다.
// test: 검사 목록을 열 때, result: 검사 결과와 관리 화면을 열 때. 바꾸는 법은 README의 '화면 잠금'에 있어요.
export const LOCKS = {
  test: 'a5e9a9b13a9f13abeff52c0b11f921f4f01b7704445db01bc1ca0109cb5088b9',
  result: '2e47771646bdd028ce2e07a14ca12109fbf366873fcf2e8133be925a22f1a996',
  // 검사 코드 창에서 이 번호를 누르면 검사 목록 대신 숨은 방(night/)이 열린다. 'azit-starmoon:hidden:<번호>'의 SHA-256.
  hidden: 'b8ef5de5957a0d6b934032032eb625b247411f7e02dcd9ecd0f59cd2127ac12e',
  // 검사 코드 창에서 여섯 자리 교안 코드를 누르면 교안 방(lesson/)이 열린다. 'azit-starmoon:lesson:<여섯 자리>'의 SHA-256.
  lesson: 'e79aa3c1b71af8806fe3c4b968dc41a51bba689b2a0beba703ba995ffea41aee',
  // 앞 네 자리('azit-starmoon:lesson-head:<네 자리>')가 맞을 때만 두 자리를 더 받는다. 다른 네 자리 번호는 예전처럼 바로 확인한다.
  lessonHead: '8fa82c49c35be00e1166746d2639f6912980f86e9a71be0bb02760c2ba12d611',
};
