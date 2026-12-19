// 캐릭터 메이킹 가이드: 질문 → 클래스 추천 → 종족 → 특성치 → 장갑 → 재능 → 출신 → 표상 → 특별한 것 → 시트 채우기
const SRD = "https://sites.google.com/view/13age-srd-kr/";
const AB = ["근력", "건강", "민첩성", "지능", "통찰", "매력"];
const ABK = ["str", "con", "dex", "int", "wis", "cha"];
const mod = v => Math.floor((v - 10) / 2);
const mid = (a, b, c) => [a, b, c].sort((x, y) => x - y)[1];
const sg = n => (n >= 0 ? "+" : "") + n;
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

// 클래스 1레벨 기본 수치 (용어는 초여명 공식 번역판 기준). armor: [이름, AC, 공격 불이익]
const CLS = {
  전사: { slug: "투사전사", ab: ["근력", "건강"], hp: 8, pd: 10, md: 10, rec: 9, rd: "d10",
    armor: [["갑옷 없음", 10, 0], ["경장갑", 13, 0], ["중장갑", 15, 0]], shield: [1, 0],
    pitch: "맨 앞에서 적을 붙잡고 버티는 전사. 원기가 많아 오래 버팁니다.",
    talents: ["이어베기", "강타", "명사수", "강철 같은 끈기", "반격", "가로막기 숙달", "만회의 일격", "중전사"],
    powers: "1레벨 능력 3개 (예: 방패 후려치기, 묵직한 일격, 정밀 공격, 방어 태세, 대비)",
    gear: "근접 무기 1~2개, 원거리 무기(선택), 갑옷, 출신에 맞는 장비" },
  야인: { slug: "야만인야인", ab: ["근력", "건강"], hp: 7, pd: 11, md: 10, rec: 8, rd: "d10",
    armor: [["갑옷 없음", 10, 0], ["경장갑", 12, 0], ["중장갑", 13, -2]], shield: [1, 0],
    pitch: "하루 한 번 광분해 d20을 두 개 굴리는 근접 강타자. 규칙이 가장 단순합니다.",
    talents: ["철의 심장", "쌓여가는 분노", "야만인의 칼날", "살육자", "날 막을 수 없다", "돌개바람", "폭력성", "불굴", "천연의 의지력", "조상의 영령들"],
    powers: "따로 고르는 능력 없음. 야만의 분노(광분)를 하루 한 번 씁니다.",
    gear: "근접 무기, 투척 무기, 경장갑, 출신에 맞는 장비" },
  성기사: { slug: "성기사", ab: ["근력", "매력"], hp: 8, pd: 10, md: 12, rec: 8, rd: "d10",
    armor: [["갑옷 없음", 10, 0], ["경장갑", 12, 0], ["중장갑", 16, 0]], shield: [1, 0],
    pitch: "중갑과 방패의 신성한 기사. 응징으로 한 방에 큰 피해를 줍니다.",
    talents: ["보루", "정의의 길", "악한의 길", "사제 훈련", "성기사의 도전", "신성 영역", "안수치료", "강심장", "확고부동"],
    powers: "따로 고르는 능력 없음. 응징(공격 +4, 피해 +1d12)을 씁니다.",
    gear: "근접 무기, 원거리 무기(선택), 갑옷, 방패" },
  도적: { slug: "불한당도적", ab: ["민첩성", "매력"], hp: 6, pd: 12, md: 10, rec: 8, rd: "d8",
    armor: [["갑옷 없음", 11, 0], ["경장갑", 12, 0], ["중장갑", 13, -2]], shield: [1, -2],
    pitch: "동료와 붙은 적의 빈틈에 암습을 꽂는 재주꾼. 기세를 굴리는 재미가 있습니다.",
    talents: ["재주 넘기", "교활", "말재주", "그림자 걸음", "도둑질", "고슴도치", "살인적", "암습 강화", "과감하고 현란하게", "덫 감지"],
    powers: "1레벨 도적 능력 4개 (예: 곡예의 일격, 비도, 치명적 찌르기, 회피의 일격)",
    gear: "날붙이 무기 여러 개, 경장갑, 출신에 맞는 잡동사니" },
  레인저: { slug: "순찰자레인저", ab: ["근력", "민첩성"], hp: 7, pd: 11, md: 10, rec: 8, rd: "d8",
    armor: [["갑옷 없음", 10, 0], ["경장갑", 14, 0], ["중장갑", 15, -2]], shield: [1, -2],
    pitch: "활이나 쌍검으로 두 번 공격하고, 원하면 동물 친구와 다니는 사냥꾼.",
    talents: ["궁술", "성당의 레인저", "동물 친구 (재능 2개 차지)", "추적자", "꼬마 친구", "쌍수 통달", "엘프 여왕의 가호", "이중 근접 공격", "이중 원거리 공격", "사냥감", "최초의 일격", "죽음의 사냥꾼"],
    powers: "따로 고르는 능력 없음. 재능이 곧 전투 방식입니다.",
    gear: "경장갑, 근접 무기 1~2개, 원거리 무기 1~2개" },
  사제: { slug: "성직자사제", ab: ["통찰", "근력"], hp: 7, pd: 11, md: 11, rec: 8, rd: "d8",
    armor: [["갑옷 없음", 10, 0], ["경장갑", 12, 0], ["중장갑", 14, 0]], shield: [1, 0],
    pitch: "신의 힘으로 동료를 치유하고 지키는 사제. 일행에 한 명 있으면 든든합니다.",
    talents: ["보호/연대", "사랑/아름다움", "생명/죽음", "정의/복수", "전쟁/지휘", "지식/전승", "치유", "힘", "태양/반언데드", "속임수/환상"],
    powers: "1레벨 주문 4개 + 보너스 주문 '치유'",
    gear: "근접 무기, 질 좋은 갑옷, 성스러운 표식, 쇠뇌(선택)" },
  음유시인: { slug: "음유시인", ab: ["민첩성", "매력"], hp: 7, pd: 10, md: 11, rec: 8, rd: "d8",
    armor: [["갑옷 없음", 10, 0], ["경장갑", 12, 0], ["중장갑", 13, -2]], shield: [1, -1],
    pitch: "노래와 전투의 외침으로 일행을 북돋우는 만능형. 말솜씨 장면에서 빛납니다.",
    talents: ["학자", "현자", "노래의 달인", "주문의 재주꾼", "송가", "이야기꾼", "전투악사", "주문가수"],
    powers: "1레벨 주문·노래와 전투의 외침 (개수는 GM과 함께 확인)",
    gear: "악기, 근접·원거리 무기, 경장갑" },
  마법사: { slug: "마법사", ab: ["지능", "통찰"], hp: 6, pd: 10, md: 12, rec: 8, rd: "d6",
    armor: [["갑옷 없음", 10, 0], ["경장갑", 10, -2], ["중장갑", 11, -2]], shield: [1, -2],
    pitch: "주문 목록이 가장 풍부한 학자형 시전자. 체력은 약하지만 선택지가 많습니다.",
    talents: ["창성학", "수호학", "고등 마법", "다음절 영창", "마법사의 패밀리어", "소마법 통달"],
    powers: "1레벨 주문 5개 + 소마법(경보, 빛, 마법사의 손 등)",
    gear: "단검, 로브, 마법봉, 의식 재료" },
  주술사: { slug: "요술사주술사", ab: ["매력", "건강"], hp: 6, pd: 11, md: 10, rec: 8, rd: "d6",
    armor: [["갑옷 없음", 10, 0], ["경장갑", 10, 0], ["중장갑", 11, -2]], shield: [1, -2],
    pitch: "혈통에서 터져 나오는 마법. 마력을 모아 두 배 피해를 내는 한 방 시전자.",
    talents: ["도학의 전통", "금속 수호자의 전통", "오색 파괴자의 전통", "지옥의 전통", "언데드 잔재의 전통", "요정의 전통", "피의 결속", "주술사의 패밀리어", "주문격투술"],
    powers: "1레벨 주문 4개",
    gear: "간단한 근접 무기, 마법봉이나 지팡이, 여벌 옷" },
};

const RACE = [
  ["인간", ["아무 특성치"], "선수필승: 행동 순서 판정을 두 번 해서 원하는 결과 사용. 추가 특기 하나.", "인간"],
  ["드워프", ["건강", "통찰"], "고작 그거냐?: 전투마다 한 번, 맞은 즉시 원기 사용. 고조 주사위가 2 미만이면 절반만 회복.", "드워프난쟁이"],
  ["노움", ["민첩성", "지능"], "교란: 전투마다 한 번, 공격으로 적을 어지럽힘. 작은 체구.", "노움놈"],
  ["우드엘프", ["민첩성", "통찰"], "엘프의 우아함: 차례마다 주사위로 추가 행동 기회.", "우드엘프수림요정"],
  ["다크엘프", ["민첩성", "매력"], "잔혹성: 전투마다 한 번, 명중한 적에게 지속 피해.", "다크엘프어둠요정드라우"],
  ["하이엘프", ["지능", "매력"], "고귀한 혈통의 순간이동: 전투마다 한 번 단거리로 순간이동.", "하이엘프고위-요정"],
  ["하플링", ["건강", "민첩성"], "요리조리: 전투마다 한 번, 나를 맞힌 공격을 다시 굴리게 함. 작은 체구.", "하플링반쪽"],
  ["하프오크", ["근력", "민첩성"], "살의: 전투마다 한 번, 근접 공격을 다시 굴림.", "하프오크반오크"],
  ["하프엘프", ["건강", "매력"], "기지: 전투마다 한 번, 자기 d20 순수 눈을 1 낮은 것으로 간주.", "하프엘프반요정"],
  ["용인족", ["근력", "건강"], "입김: 전투마다 한 번, 단거리의 적에게 접전 입김 공격.", "용인족아룡용계통용자손"],
  ["티플링", ["근력", "매력"], "혼돈의 저주: 전투마다 한 번, 적의 판정을 비틀어 버림.", "티플링반귀악마붙이"],
  ["기계인", ["근력", "건강"], "포기하지 않는다: 전투마다 한 번, 쓰러질 위기를 버팀.", "기계인드워프제벼림태생난쟁이벼림"],
  ["아시마르", ["통찰", "매력"], "후광: 전투마다 한 번, 빛나는 후광으로 동료를 도움.", "신성족신성자아시마르"],
];

const ICONS = ["대마도사", "대사제", "그림자 대공", "드워프 왕", "삼두회", "시체왕", "악귀술사", "엘프 여왕", "오크 두령", "큰드루이드", "투장", "황금거룡", "황제"];
const COST = { 8: 0, 9: 1, 10: 2, 11: 3, 12: 4, 13: 5, 14: 6, 15: 8, 16: 10, 17: 13, 18: 16 };

const QS = [
  ["싸움이 벌어지면 어디에 서고 싶나요?", [
    ["맨 앞에서 적을 몸으로 막는다", { 전사: 3, 야인: 3, 성기사: 3 }],
    ["한 발 옆에서 빈틈을 노린다", { 도적: 3, 레인저: 2 }],
    ["멀리서 화살이나 마법을 날린다", { 마법사: 3, 주술사: 3, 레인저: 2 }],
    ["동료 곁에서 돕고 북돋운다", { 사제: 3, 음유시인: 3 }]]],
  ["캐릭터의 힘은 어디서 오나요?", [
    ["강철 같은 몸과 무기 솜씨", { 전사: 2, 야인: 2, 레인저: 1 }],
    ["재빠른 손놀림과 꾀", { 도적: 2, 음유시인: 1, 레인저: 1 }],
    ["책과 연구로 익힌 비술", { 마법사: 3 }],
    ["신앙과 맹세", { 사제: 2, 성기사: 2 }],
    ["타고난 핏줄과 매력", { 주술사: 2, 음유시인: 2 }]]],
  ["규칙은 어느 정도가 좋나요?", [
    ["단순할수록 좋다. 굴리고 때리고!", { 야인: 3, 성기사: 2, 전사: 1 }],
    ["적당히 고를 게 있으면 좋다", { 레인저: 2, 사제: 2, 도적: 1, 전사: 1 }],
    ["선택지가 많을수록 재밌다", { 마법사: 3, 주술사: 2, 음유시인: 2, 도적: 1 }]]],
  ["이야기 속에서 어떤 모습이고 싶나요?", [
    ["약자를 지키는 수호자", { 성기사: 2, 전사: 1, 사제: 1 }],
    ["숲과 길을 떠도는 방랑자", { 레인저: 2, 야인: 1 }],
    ["비밀을 파헤치는 학자", { 마법사: 2, 사제: 1 }],
    ["말로 문을 여는 재주꾼", { 도적: 2, 음유시인: 2 }],
    ["위험한 힘을 품은 이단아", { 주술사: 2, 야인: 1 }]]],
  ["일행이 위기에 빠지면 무엇을 하나요?", [
    ["가장 센 적을 쓰러뜨린다", { 야인: 2, 도적: 1, 주술사: 1 }],
    ["쓰러진 동료를 일으킨다", { 사제: 3, 성기사: 1, 음유시인: 1 }],
    ["판을 뒤집는 기발한 수를 쓴다", { 마법사: 2, 음유시인: 1, 도적: 1 }],
    ["내가 대신 맞아 준다", { 전사: 3, 성기사: 2 }]]],
];

const S = { step: 0, ans: [], cls: null, race: null, raceAb: null, clsAb: null, method: "buy", base: [10, 10, 10, 10, 10, 10], rolls: null, armor: 1, shield: false, talents: [], bgs: [["", 4], ["", 4]], icons: [["", "긍정", 1], ["", "양가", 1], ["", "부정", 1]], uniq: "", name: "" };
const STEPS = ["질문", "클래스", "종족", "특성치", "장갑", "재능", "출신", "표상", "마무리"];
let root;

function scores() {
  const sc = Object.fromEntries(Object.keys(CLS).map(k => [k, 0]));
  S.ans.forEach((a, i) => { if (a != null) Object.entries(QS[i][1][a][1]).forEach(([k, v]) => sc[k] += v) });
  return Object.entries(sc).sort((a, b) => b[1] - a[1]);
}
function finalAbs() {
  const v = [...S.base];
  const add = name => { const i = AB.indexOf(name); if (i >= 0) v[i] += 2 };
  if (S.clsAb) add(S.clsAb); if (S.raceAb) add(S.raceAb);
  return v;
}
function derived() {
  const c = CLS[S.cls]; if (!c) return null;
  const v = finalAbs(), m = v.map(mod);
  const [str, con, dex, int, wis, cha] = m;
  const ar = c.armor[S.armor];
  const ac = ar[1] + (S.shield ? c.shield[0] : 0) + mid(con, dex, wis) + 1;
  return { v, m, hp: (c.hp + con) * 3, ac, pd: c.pd + mid(str, con, dex) + 1, md: c.md + mid(int, wis, cha) + 1, init: dex + 1, rec: c.rec, rd: c.rd, pen: ar[2] + (S.shield ? c.shield[1] : 0) };
}
const spent = () => S.base.reduce((a, x) => a + (COST[x] ?? 99), 0);

function ok() {
  if (S.step === 6) return S.bgs.reduce((a, b) => a + (+b[1] || 0), 0) === 8 && S.bgs.every(b => b[0].trim() && b[1] >= 1 && b[1] <= 5);
  if (S.step === 7) return S.icons.reduce((a, b) => a + (+b[2] || 0), 0) === 3 && S.icons.every(r => r[0]);
  return true;
}
function nav(okNext = true, nextLabel = "다음") {
  return `<div class="gnav"><button class="btn ghost" data-go="-1" ${S.step === 0 ? "disabled" : ""}>이전</button><button class="btn" data-go="1" ${okNext ? "" : "disabled"}>${nextLabel}</button></div>`;
}
function head() {
  return `<ol class="gsteps">${STEPS.map((s, i) => `<li class="${i === S.step ? "on" : i < S.step ? "done" : ""}">${s}</li>`).join("")}</ol>`;
}

function view() {
  const c = CLS[S.cls];
  let h = head();
  if (S.step === 0) {
    h += `<h3>몇 가지만 물어볼게요</h3><p class="soft">정답은 없습니다. 끌리는 쪽을 고르면 어울리는 클래스를 추천해 드립니다.</p>`;
    h += QS.map((q, i) => `<fieldset class="gq"><legend>${i + 1}. ${q[0]}</legend>${q[1].map((o, j) => `<label class="opt"><input type="radio" name="q${i}" value="${j}" ${S.ans[i] === j ? "checked" : ""}> ${o[0]}</label>`).join("")}</fieldset>`).join("");
    h += nav(S.ans.filter(x => x != null).length === QS.length, "추천 보기");
  } else if (S.step === 1) {
    const sc = scores(); const top = sc.slice(0, 3).map(x => x[0]);
    h += `<h3>추천 클래스</h3><p class="soft">답변에 가장 잘 맞는 세 가지입니다. 다른 클래스를 골라도 괜찮습니다.</p>`;
    const card = (k, rec) => { const d = CLS[k]; return `<button class="ccard ${S.cls === k ? "on" : ""} ${rec ? "rec" : ""}" data-cls="${k}"><b>${k}</b>${rec ? '<span class="tag c">추천</span>' : ""}<span>${d.pitch}</span><small>주 특성치 ${d.ab.join(" 또는 ")} · 체력 ${d.hp} · 회복량 ${d.rd}</small></button>` };
    h += `<div class="cgrid">${top.map(k => card(k, true)).join("")}</div><details class="more"><summary>다른 클래스 모두 보기</summary><div class="cgrid">${Object.keys(CLS).filter(k => !top.includes(k)).map(k => card(k, false)).join("")}</div></details>`;
    h += `<p class="soft">이 밖에 「13가지 진리의 길」의 수도사, 드루이드, 지휘관, 사령술사, 혼돈술사, 비술사도 있습니다. 원하면 GM에게 말해 주세요.</p>`;
    if (c) h += `<p>선택: <b>${S.cls}</b> · <a href="${SRD}분류클래스/${c.slug}" target="_blank" rel="noopener">SRD에서 ${S.cls} 전체 보기</a></p>`;
    h += nav(!!S.cls);
  } else if (S.step === 2) {
    h += `<h3>종족 고르기</h3><p class="soft">종족은 특성치 하나에 +2를 주고, 전투마다 한 번 쓰는 종족 능력을 줍니다. 클래스의 +2와는 다른 특성치여야 합니다.</p>`;
    h += `<div class="rlist">${RACE.map((r, i) => `<button class="rcard ${S.race === i ? "on" : ""}" data-race="${i}"><b>${r[0]}</b><small>+2: ${r[1].join(" 또는 ")}</small><span>${r[2]}</span></button>`).join("")}</div>`;
    if (S.race != null) {
      const r = RACE[S.race]; const opts = r[1][0] === "아무 특성치" ? AB : r[1];
      h += `<div class="pickab"><p><b>클래스 보너스 +2</b> (${S.cls})</p>${c.ab.map(a => `<label class="opt in"><input type="radio" name="cab" value="${a}" ${S.clsAb === a ? "checked" : ""}> ${a}</label>`).join("")}
      <p><b>종족 보너스 +2</b> (${r[0]})</p>${opts.map(a => `<label class="opt in"><input type="radio" name="rab" value="${a}" ${S.raceAb === a ? "checked" : ""} ${S.clsAb === a ? "disabled" : ""}> ${a}</label>`).join("")}
      <p class="soft"><a href="${SRD}종족/${r[3]}" target="_blank" rel="noopener">SRD에서 ${r[0]} 자세히 보기</a></p></div>`;
    }
    h += nav(S.race != null && S.clsAb && S.raceAb && S.clsAb !== S.raceAb);
  } else if (S.step === 3) {
    const d = derived();
    h += `<h3>특성치 정하기</h3><p class="soft">여섯 특성치는 8~18 사이로 정하고, 앞에서 고른 +2 보너스 두 개가 더해집니다. 수정치 = (특성치 − 10) ÷ 2, 내림.</p>`;
    h += `<div class="seg"><button data-method="buy" class="${S.method === "buy" ? "on" : ""}">28점 구입</button><button data-method="roll" class="${S.method === "roll" ? "on" : ""}">4d6 굴리기</button></div>`;
    if (S.method === "buy") {
      h += `<p>남은 점수 <b class="big ${28 - spent() < 0 ? "neg" : ""}">${28 - spent()}</b> / 28 <span class="soft">(비용: 8=0, 10=2, 12=4, 14=6, 15=8, 16=10, 17=13, 18=16)</span></p>`;
      h += `<div class="seg"><button data-preset="17,14,13,10,10,8">집중형 예시</button><button data-preset="15,14,13,12,11,10">고른형 예시</button></div>`;
    } else {
      h += `<p><button class="btn" data-roll4="1">4d6 여섯 번 굴리기</button> <span class="soft">각 굴림에서 가장 낮은 주사위를 버립니다.</span></p>`;
      if (S.rolls) h += `<p class="rolls">${S.rolls.map(r => `<span>[${r.d.join(", ")}] → <b>${r.t}</b></span>`).join("")}</p><p class="soft">아래 칸에 이 값들을 원하는 특성치에 하나씩 넣으세요.</p>`;
    }
    h += `<table class="abt"><tr><th>특성치</th><th>기본값</th><th>보너스</th><th>최종</th><th>수정치</th></tr>${AB.map((a, i) => { const bon = (S.clsAb === a ? 2 : 0) + (S.raceAb === a ? 2 : 0); const f = S.base[i] + bon; return `<tr><td>${a}${c.ab.includes(a) ? " ★" : ""}</td><td>${S.method === "buy" ? `<button class="mini" data-ab="${i}" data-d="-1">−</button> <b>${S.base[i]}</b> <button class="mini" data-ab="${i}" data-d="1">+</button>` : `<input type="number" min="3" max="18" data-abin="${i}" value="${S.base[i]}">`}</td><td>${bon ? "+" + bon : ""}</td><td><b>${f}</b></td><td>${sg(mod(f))}</td></tr>` }).join("")}</table>`;
    h += `<p class="soft">★ 는 ${S.cls}의 주 특성치입니다. 보통 가장 높은 값을 여기에 둡니다.</p>`;
    const ok = S.method === "buy" ? spent() <= 28 : !!S.rolls;
    h += nav(ok);
  } else if (S.step === 4) {
    const d = derived();
    h += `<h3>장갑 고르기</h3><p class="soft">${S.cls}이(가) 입을 수 있는 장갑입니다. 공격 페널티가 있으면 모든 공격 판정에 그만큼 빠집니다.</p>`;
    h += `<div class="seg">${c.armor.map((a, i) => `<button data-armor="${i}" class="${S.armor === i ? "on" : ""}">${a[0]} (기초 장갑 ${a[1]}${a[2] ? `, 공격 ${a[2]}` : ""})</button>`).join("")}</div>`;
    h += `<label class="opt in"><input type="checkbox" id="gShield" ${S.shield ? "checked" : ""}> 방패 들기 (장갑 +${c.shield[0]}${c.shield[1] ? `, 공격 ${c.shield[1]}` : ""})</label>`;
    h += statBox(d);
    h += nav(true);
  } else if (S.step === 5) {
    h += `<h3>클래스 재능 3개 고르기</h3><p class="soft">재능은 캐릭터의 전투 개성입니다. 효과는 SRD 페이지에서 볼 수 있고, 헷갈리면 GM이 공식 룰북 기준으로 알려 드립니다.</p>`;
    h += `<div class="tgrid">${c.talents.map(t => `<label class="opt ${S.talents.includes(t) ? "sel" : ""}"><input type="checkbox" data-tal="${esc(t)}" ${S.talents.includes(t) ? "checked" : ""}> ${esc(t)}</label>`).join("")}</div>`;
    h += `<p>고른 재능 <b>${S.talents.length}</b> / 3 · <a href="${SRD}분류클래스/${c.slug}" target="_blank" rel="noopener">SRD에서 재능 효과 보기</a></p>`;
    h += `<p class="soft"><b>능력·주문:</b> ${c.powers}. 능력과 주문은 SRD를 보며 고른 뒤 시트의 메모 칸에 적어 주세요. 헷갈리면 GM이 같이 골라 드립니다.</p>`;
    h += nav(S.talents.length === 3 || (S.cls === "레인저" && S.talents.some(t => t.startsWith("동물 친구")) && S.talents.length === 2));
  } else if (S.step === 6) {
    const tot = S.bgs.reduce((a, b) => a + (+b[1] || 0), 0);
    h += `<h3>출신 만들기 (총 8점)</h3><p class="soft">출신은 캐릭터가 살아온 이력입니다. "왕실 근위대 출신", "뒷골목 소매치기", "호라이즌 마법학원 낙제생"처럼 자유롭게 짓고, 하나에 1~5점을 줍니다. 기능 판정 때 관련 출신 점수가 더해집니다.</p>`;
    h += S.bgs.map((b, i) => `<div class="bgrow"><input type="text" data-bgn="${i}" value="${esc(b[0])}" placeholder="예: 섀도우포트의 밀수꾼" maxlength="40"><input type="number" min="1" max="5" data-bgp="${i}" value="${b[1]}"><button class="mini" data-bgdel="${i}" aria-label="삭제">×</button></div>`).join("");
    h += `<p><button class="btn ghost" data-bgadd="1">출신 추가</button> 합계 <b id="gTot" class="big ${tot !== 8 ? "neg" : ""}">${tot}</b> / 8</p>`;
    h += nav(ok());
  } else if (S.step === 7) {
    const tot = S.icons.reduce((a, b) => a + (+b[2] || 0), 0);
    h += `<h3>표상 관계 (총 3점)</h3><p class="soft">표상은 세상을 움직이는 13명의 거물입니다. 관계 점수만큼 d6을 굴려 6이 나오면 그 표상 덕을 보고, 5가 나오면 덕을 보되 대가가 따릅니다. 긍정·양가·부정 중 관계를 고르고, 한 표상에 최대 3점까지 줍니다.</p>`;
    h += S.icons.map((r, i) => `<div class="bgrow"><select data-icn="${i}"><option value="">표상 선택</option>${ICONS.map(n => `<option ${r[0] === n ? "selected" : ""}>${n}</option>`).join("")}</select><select data-icr="${i}">${["긍정", "양가", "부정"].map(n => `<option ${r[1] === n ? "selected" : ""}>${n}</option>`).join("")}</select><input type="number" min="1" max="3" data-icp="${i}" value="${r[2]}"><button class="mini" data-icdel="${i}" aria-label="삭제">×</button></div>`).join("");
    h += `<p><button class="btn ghost" data-icadd="1">관계 추가</button> 합계 <b id="gTot" class="big ${tot !== 3 ? "neg" : ""}">${tot}</b> / 3</p>`;
    h += nav(ok());
  } else {
    const d = derived();
    h += `<h3>마무리</h3><p class="soft"><b>한 가지 특별한 것</b>은 이 세상에서 오직 내 캐릭터만 가진 특징입니다. 전투 수치는 없고 이야기를 위한 것입니다. 예: "나는 용의 알에서 태어난 유일한 인간이다", "내 그림자는 나와 따로 말을 한다".</p>`;
    h += `<label class="fl">캐릭터 이름<input type="text" id="gName" value="${esc(S.name)}" maxlength="40"></label><label class="fl">한 가지 특별한 것<input type="text" id="gUniq" value="${esc(S.uniq)}" maxlength="140"></label>`;
    h += statBox(d) + `<p class="soft">시작 장비: ${c.gear}. 금화 25gp 또는 1d6×10gp.</p>`;
    h += `<div class="gnav"><button class="btn ghost" data-go="-1">이전</button><button class="btn" id="gFill">내 캐릭터 시트에 채우기</button></div><p id="gMsg" class="soft"></p>`;
  }
  root.querySelector(".gbody").innerHTML = h;
}
function statBox(d) {
  return `<div class="statbox"><div><small>체력</small><b>${d.hp}</b><i>(${CLS[S.cls].hp} + 건강 ${sg(d.m[1])}) × 3</i></div><div><small>장갑(AC)</small><b>${d.ac}</b><i>장갑 + 건강·민첩성·통찰 중간값 + 1</i></div><div><small>신체 방어(신방)</small><b>${d.pd}</b><i>${CLS[S.cls].pd} + 근력·건강·민첩성 중간값 + 1</i></div><div><small>정신 방어(정방)</small><b>${d.md}</b><i>${CLS[S.cls].md} + 지능·통찰·매력 중간값 + 1</i></div><div><small>행동 순서</small><b>${sg(d.init)}</b><i>민첩성 ${sg(d.m[2])} + 1</i></div><div><small>원기</small><b>${d.rec}</b><i>회복량 ${d.rd}</i></div></div>${d.pen ? `<p class="neg">장갑·방패 때문에 공격 굴림 ${d.pen}</p>` : ""}`;
}

function fill() {
  const d = derived(); const c = CLS[S.cls]; const r = RACE[S.race];
  S.name = root.querySelector("#gName").value.trim(); S.uniq = root.querySelector("#gUniq").value.trim();
  const set = (id, v) => { const el = document.getElementById(id); if (el) el.value = v };
  set("f_name", S.name); set("f_race", r[0].split("(")[0]); set("f_cls", S.cls); set("f_lv", 1);
  set("f_hp", `${d.hp}/${d.hp}`); set("f_rec", `${d.rec}/${d.rec} (${d.rd})`); set("f_init", sg(d.init));
  set("f_ac", d.ac); set("f_pd", d.pd); set("f_md", d.md);
  set("f_abil", AB.map((a, i) => `${a[0]}${d.v[i]}`).join(" "));
  set("f_uniq", S.uniq);
  set("f_icons", S.icons.map(x => `${x[0]} ${x[1]} ${x[2]}`).join(", "));
  set("f_bg", S.bgs.map(x => `${x[0].trim()} +${x[1]}`).join(", "));
  set("f_note", `종족 능력: ${r[2]}\n클래스 재능: ${S.talents.join(", ")}\n능력·주문: ${c.powers}\n장갑: ${c.armor[S.armor][0]}${S.shield ? " + 방패" : ""}${d.pen ? ` (공격 ${d.pen})` : ""}\n기본 근접 공격: d20 + ${S.cls === "도적" ? "민첩성" : "근력"} 수정치 + 1(레벨) vs 장갑\n시작 장비: ${c.gear}`);
  const f = document.getElementById("sheet");
  if (f) { f.requestSubmit ? f.requestSubmit() : f.dispatchEvent(new Event("submit", { cancelable: true })) }
  const det = f && f.closest("details"); if (det) det.open = true;
  root.querySelector("#gMsg").textContent = "시트에 채우고 저장했습니다. 창을 닫으면 아래 일행 칸에서 확인할 수 있습니다.";
}

export function openGuide(el) {
  root = el;
  if (!root.dataset.ready) {
    root.dataset.ready = "1";
    root.addEventListener("click", e => {
      const t = e.target.closest("button,input,select"); if (!t) return;
      if (t.dataset.go) { S.step = Math.max(0, Math.min(STEPS.length - 1, S.step + +t.dataset.go)); view(); root.querySelector(".gbody").scrollTop = 0; return }
      if (t.dataset.cls) { if (S.cls !== t.dataset.cls) { S.cls = t.dataset.cls; S.clsAb = null; S.raceAb = null; S.talents = []; S.armor = CLS[S.cls].armor.length - 1; if (CLS[S.cls].armor[S.armor][2]) S.armor = 1 } view(); return }
      if (t.dataset.race) { S.race = +t.dataset.race; S.raceAb = null; view(); return }
      if (t.dataset.method) { S.method = t.dataset.method; if (S.method === "buy") S.base = S.base.map(x => Math.max(8, Math.min(18, x))); view(); return }
      if (t.dataset.preset) { const p = t.dataset.preset.split(",").map(Number); const c = CLS[S.cls]; const order = [...c.ab, "건강", "민첩성", "통찰", "근력", "지능", "매력"].filter((v, i, a) => a.indexOf(v) === i); S.base = [8, 8, 8, 8, 8, 8]; order.forEach((a, i) => S.base[AB.indexOf(a)] = p[i]); view(); return }
      if (t.dataset.roll4) { const R = n => { const a = new Uint32Array(1); crypto.getRandomValues(a); return a[0] % n + 1 }; S.rolls = Array.from({ length: 6 }, () => { const d = [R(6), R(6), R(6), R(6)]; const s = [...d].sort((a, b) => a - b); return { d, t: s[1] + s[2] + s[3] } }); S.base = S.rolls.map(r => r.t); view(); return }
      if (t.dataset.ab) { const i = +t.dataset.ab; S.base[i] = Math.max(8, Math.min(18, S.base[i] + +t.dataset.d)); view(); return }
      if (t.dataset.armor) { S.armor = +t.dataset.armor; view(); return }
      if (t.id === "gShield") { S.shield = t.checked; view(); return }
      if (t.dataset.tal) { const n = t.dataset.tal; S.talents = t.checked ? [...S.talents, n].slice(-3) : S.talents.filter(x => x !== n); view(); return }
      if (t.dataset.bgadd) { S.bgs.push(["", 1]); view(); return }
      if (t.dataset.bgdel) { S.bgs.splice(+t.dataset.bgdel, 1); view(); return }
      if (t.dataset.icadd) { S.icons.push(["", "긍정", 1]); view(); return }
      if (t.dataset.icdel) { S.icons.splice(+t.dataset.icdel, 1); view(); return }
      if (t.id === "gFill") { fill(); return }
      if (t.name && t.name.startsWith("q")) { S.ans[+t.name.slice(1)] = +t.value; view(); return }
      if (t.name === "cab") { S.clsAb = t.value; if (S.raceAb === S.clsAb) S.raceAb = null; view(); return }
      if (t.name === "rab") { S.raceAb = t.value; view(); return }
    });
    const onEdit = e => {
      const t = e.target;
      if (t.dataset.abin) { S.base[+t.dataset.abin] = Math.max(3, Math.min(18, +t.value || 3)); if (e.type === "change") view(); return }
      if (t.dataset.bgn) S.bgs[+t.dataset.bgn][0] = t.value;
      if (t.dataset.bgp) S.bgs[+t.dataset.bgp][1] = Math.max(1, Math.min(5, +t.value || 1));
      if (t.dataset.icn) S.icons[+t.dataset.icn][0] = t.value;
      if (t.dataset.icr) S.icons[+t.dataset.icr][1] = t.value;
      if (t.dataset.icp) S.icons[+t.dataset.icp][2] = Math.max(1, Math.min(3, +t.value || 1));
      if (t.id === "gName") S.name = t.value; if (t.id === "gUniq") S.uniq = t.value;
      const tot = root.querySelector("#gTot");
      if (tot) { const v = S.step === 6 ? S.bgs.reduce((a, b) => a + (+b[1] || 0), 0) : S.icons.reduce((a, b) => a + (+b[2] || 0), 0); tot.textContent = v; tot.classList.toggle("neg", v !== (S.step === 6 ? 8 : 3)) }
      const nx = root.querySelector('[data-go="1"]'); if (nx) nx.disabled = !ok();
    };
    root.addEventListener("input", onEdit); root.addEventListener("change", onEdit);
  }
  view();
}
