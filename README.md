# 13시대 GM 테이블

친구들과 함께 쓰는 TRPG 진행 페이지입니다. GM 서술, 행동, 주사위, 캐릭터 시트, 장면 지도가 실시간으로 공유됩니다.

- 게임방 주소: `https://<계정>.github.io/<저장소>/#<게임방ID>` (게임방 ID는 20자 이상 무작위 문자열)
- 데이터: Firebase Realtime Database `rooms/<게임방ID>/` 아래 `log`, `gm`, `state`, `chars`, `map`
- 설정: `config.js`에 Firebase 웹 앱 설정값, 보안 규칙은 `database.rules.json`
- 구매한 지도 이미지는 이 저장소에 넣지 않습니다. 게임방 데이터(`map/empire`)로만 올립니다.
