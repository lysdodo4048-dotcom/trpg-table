// 캐릭터 메이킹 가이드: 질문 → 분류 추천 → 종족 → 능력치 → 장갑 → 재능 → 배경 → 표상 → 특별한 것 → 시트 채우기
const SRD = "https://sites.google.com/view/13age-srd-kr/";
const AB = ["근력", "건강", "재주", "지능", "통찰", "매력"];
const ABK = ["str", "con", "dex", "int", "wis", "cha"];
const mod = v => Math.floor((v - 10) / 2);
const mid = (a, b, c) => [a, b, c].sort((x, y) => x - y)[1];
const sg = n => (n >= 0 ? "+" : "") + n;
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

// 분류 1레벨 기본 수치 (13시대 SRD 레벨 진전표 기준). armor: [이름, AC, 공격 불이익]
const CLS = {
  투사: { slug: "투사전사", ab: ["근력", "건강"], hp: 8, pd: 10, md: 10, rec: 9, rd: "d10",
    armor: [["갑옷 없음", 10, 0], ["경갑", 13, 0], ["중갑", 15, 0]], shield: [1, 0],
    pitch: "맨 앞에서 적을 붙잡고 버티는 전사. 원기가 많아 오래 버팁니다.",
    talents: ["가르기", "강공", "명사수", "무쇠마냥", "반격", "숙련된 가로막기", "응수 타격", "중갑 전사"],
    powers: "1레벨 책략 3개 (예: 방패 강타, 육중한 타격, 정밀 공격, 방어적 싸움, 버텨라)",
    gear: "근접 무기 1~2개, 원거리 무기(선택), 갑옷, 배경에 맞는 장비" },
  야만인: { slug: "야만인야인", ab: ["근력", "건강"], hp: 7, pd: 11, md: 10, rec: 8, rd: "d10",
    armor: [["갑옷 없음", 10, 0], ["경갑", 12, 0], ["중갑", 13, -2]], shield: [1, 0],
    pitch: "하루 한 번 격노해 d20을 두 개 굴리는 근접 강타자. 규칙이 가장 단순합니다.",
    talents: ["강심장", "광분 축적", "야만의 가르기", "참살자", "파죽지세", "회오리바람"],
    powers: "따로 고르는 기술 없음. 야만인의 격노를 하루 한 번 씁니다.",
    gear: "근접 무기, 투척 무기, 경갑, 배경에 맞는 장비" },
  성기사: { slug: "성기사", ab: ["근력", "매력"], hp: 8, pd: 10, md: 12, rec: 8, rd: "d10",
    armor: [["갑옷 없음", 10, 0], ["경갑", 12, 0], ["중갑", 16, 0]], shield: [1, 0],
    pitch: "중갑과 방패의 신성한 기사. 악에 대한 징벌로 한 방에 큰 피해를 줍니다.",
    talents: ["보루", "보편적 덕행 추구의 앞길", "사악하며 비열한 악당의 길", "성직자 훈련", "성기사의 도전", "신성한 일격", "안수", "용감", "준엄"],
    powers: "따로 고르는 기술 없음. 악에 대한 징벌(+1d12 피해)을 씁니다.",
    gear: "근접 무기, 원거리 무기(선택), 갑옷, 방패" },
  불한당: { slug: "불한당도적", ab: ["재주", "매력"], hp: 6, pd: 12, md: 10, rec: 8, rd: "d8",
    armor: [["갑옷 없음", 11, 0], ["경갑", 12, 0], ["중갑", 13, -2]], shield: [1, -2],
    pitch: "아군과 붙은 적의 빈틈에 암습 공격을 꽂는 재주꾼. 기세를 굴리는 재미가 있습니다.",
    talents: ["공중제비", "교활", "구슬리는 말", "그림자 보행", "도둑질", "독의 달인", "살의", "암습 공격 향상", "풍운아"],
    powers: "1레벨 불한당 능력 4개 (예: 공중제비 일격, 날아가는 칼날, 치명적 찌르기, 회피의 일격)",
    gear: "날붙이 무기 여러 개, 경갑, 배경에 맞는 잡동사니" },
  순찰자: { slug: "순찰자레인저", ab: ["근력", "재주"], hp: 7, pd: 11, md: 10, rec: 8, rd: "d8",
    armor: [["갑옷 없음", 10, 0], ["경갑", 14, 0], ["중갑", 15, -2]], shield: [1, -2],
    pitch: "활이나 쌍검으로 두 번 공격하고, 원하면 동물 동료와 다니는 사냥꾼.",
    talents: ["궁술", "녹색 도적의 비밀", "대성당을 나선 순찰자", "동물 동료 (재능 2개 차지)", "수색꾼", "순찰자의 애완동물", "쌍수 통달", "페이 여왕의 마법부여", "이중 근접 공격", "이중 원거리 공격", "주적", "최초의 일격", "치사적 사냥꾼"],
    powers: "따로 고르는 기술 없음. 재능이 곧 전투 방식입니다.",
    gear: "경갑, 근접 무기 1~2개, 원거리 무기 1~2개" },
  성직자: { slug: "성직자사제", ab: ["통찰", "근력"], hp: 7, pd: 11, md: 11, rec: 8, rd: "d8",
    armor: [["갑옷 없음", 10, 0], ["경갑", 12, 0], ["중갑", 14, 0]], shield: [1, 0],
    pitch: "신의 힘으로 동료를 치유하고 지키는 사제. 일행에 한 명 있으면 든든합니다.",
    talents: ["보호/연대", "사랑/미", "삶/죽음", "정의/복수", "전쟁/통솔", "지식/구전", "치유", "힘", "태양/산송장 대항", "협잡/환상"],
    powers: "1레벨 주문 4개 + 보너스 주문 '치유'",
    gear: "근접 무기, 질 좋은 갑옷, 성스러운 표식, 쇠뇌(선택)" },
  음유시인: { slug: "음유시인", ab: ["재주", "매력"], hp: 7, pd: 10, md: 11, rec: 8, rd: "d8",
    armor: [["갑옷 없음", 10, 0], ["경갑", 12, 0], ["중갑", 13, -2]], shield: [1, -1],
    pitch: "노래와 전투 함성으로 일행을 북돋우는 만능형. 말솜씨 장면에서 빛납니다.",
    talents: ["구전통달자", "전설감정사", "노래의 달인", "만능 주문꾼", "송가", "이야기꾼", "전투 악사", "주문노래꾼", "셋을 위한 음유시인"],
    powers: "1레벨 주문·노래와 전투 함성 (개수는 GM과 SRD 진전표로 확인)",
    gear: "악기, 근접·원거리 무기, 경갑" },
  마법사: { slug: "마법사", ab: ["지능", "통찰"], hp: 6, pd: 10, md: 12, rec: 8, rd: "d6",
    armor: [["갑옷 없음", 10, 0], ["경갑", 10, -2], ["중갑", 11, -2]], shield: [1, -2],
    pitch: "주문 목록이 가장 풍부한 학자형 시전자. 체력은 약하지만 선택지가 많습니다.",
    talents: ["강령작렬", "강신학", "고위 신비", "다중음절 영창", "마법사의 사역마", "소마법 통달", "필연 조작"],
    powers: "1레벨 주문 5개 + 소마법(경보, 빛, 마도사의 손 등)",
    gear: "단검, 법복, 마법봉, 예식 구성 요소" },
  요술사: { slug: "요술사주술사", ab: ["매력", "건강"], hp: 6, pd: 11, md: 10, rec: 8, rd: "d6",
    armor: [["갑옷 없음", 10, 0], ["경갑", 10, 0], ["중갑", 11, -2]], shield: [1, -2],
    pitch: "혈통에서 터져 나오는 마법. 마력을 모아 두 배 피해를 내는 한 방 시전자.",
    talents: ["강령작렬", "금속 보호자의 유산", "녹색의 유산", "불지옥의 유산", "산송장 잔재의 유산", "색채 파괴자의 유산", "신비의 유산", "요술사의 사역마", "주문 주먹", "페이의 유산", "피의 연결", "야생 마법 모으기"],
    powers: "1레벨 주문 4개",
    gear: "간단한 근접 무기, 마법봉이나 지팡이, 여벌 옷" },
};

const RACE = [
  ["인간", ["아무 능력치"], "싸움에 재빠름: 우선권을 두 번 굴려 높은 값 사용. 추가 특기 하나.", "인간"],
  ["드워프(난쟁이)", ["건강", "통찰"], "고작 그거냐?: 전투당 한 번, 맞은 뒤 원기로 회복.", "드워프난쟁이"],
  ["노움(놈)", ["재주", "지능"], "혼란 주기: 전투당 한 번, 공격으로 적을 어지럽힘. 작은 체구.", "노움놈"],
  ["우드엘프(수림 요정)", ["재주", "통찰"], "엘프의 기품: 턴마다 주사위로 추가 행동 기회.", "우드엘프수림요정"],
  ["다크엘프(어둠요정,드라우)", ["재주", "매력"], "잔혹: 전투당 한 번, 명중한 적에게 지속 피해.", "다크엘프어둠요정드라우"],
  ["하이엘프(고위 요정)", ["지능", "매력"], "고귀한 혈통 순간이동: 전투당 한 번 근처로 순간이동.", "하이엘프고위-요정"],
  ["하플링(반쪽)", ["건강", "재주"], "회피: 전투당 한 번, 나를 맞힌 공격을 다시 굴리게 함. 작은 체구.", "하플링반쪽"],
  ["하프오크(반오크)", ["근력", "재주"], "치명적: 전투당 한 번, 근접 공격을 다시 굴림.", "하프오크반오크"],
  ["하프엘프(반요정)", ["건강", "매력"], "놀라움: 전투당 한 번, 자기 d20을 1 낮춰 다른 효과 발동.", "하프엘프반요정"],
  ["용인족/아룡", ["근력", "건강"], "숨결 무기: 전투당 한 번 근처 적들에게 숨결 공격.", "용인족아룡용계통용자손"],
  ["티플링/반귀", ["근력", "매력"], "혼돈의 저주: 전투당 한 번, 적의 굴림을 비틀어 버림.", "티플링반귀악마붙이"],
  ["기계인/드워프제", ["근력", "건강"], "절대 포기 안 해: 전투당 한 번, 쓰러질 위기를 버팀.", "기계인드워프제벼림태생난쟁이벼림"],
  ["신성족(아시마르)", ["통찰", "매력"], "후광: 전투당 한 번, 빛나는 후광으로 아군을 도움.", "신성족신성자아시마르"],
];

const ICONS = ["대마법사", "십자군", "악마술사", "드워프 왕", "엘프 여왕", "황제", "위대한 황금 비룡", "대드루이드", "리치 왕", "오크 군주", "여사제", "그림자 왕자", "셋"];
const COST = { 8: 0, 9: 1, 10: 2, 11: 3, 12: 4, 13: 5, 14: 6, 15: 8, 16: 10, 17: 13, 18: 16 };

const QS = [
  ["싸움이 벌어지면 어디에 서고 싶나요?", [
    ["맨 앞에서 적을 몸으로 막는다", { 투사: 3, 야만인: 3, 성기사: 3 }],
    ["한 발 옆에서 빈틈을 노린다", { 불한당: 3, 순찰자: 2 }],
    ["멀리서 화살이나 마법을 날린다", { 마법사: 3, 요술사: 3, 순찰자: 2 }],
    ["동료 곁에서 돕고 북돋운다", { 성직자: 3, 음유시인: 3 }]]],
  ["캐릭터의 힘은 어디서 오나요?", [
    ["강철 같은 몸과 무기 솜씨", { 투사: 2, 야만인: 2, 순찰자: 1 }],
    ["재빠른 손놀림과 꾀", { 불한당: 2, 음유시인: 1, 순찰자: 1 }],
    ["책과 연구로 익힌 비술", { 마법사: 3 }],
    ["신앙과 맹세", { 성직자: 2, 성기사: 2 }],
    ["타고난 핏줄과 매력", { 요술사: 2, 음유시인: 2 }]]],
  ["규칙은 어느 정도가 좋나요?", [
    ["단순할수록 좋다. 굴리고 때리고!", { 야만인: 3, 성기사: 2, 투사: 1 }],
    ["적당히 고를 게 있으면 좋다", { 순찰자: 2, 성직자: 2, 불한당: 1, 투사: 1 }],
    ["선택지가 많을수록 재밌다", { 마법사: 3, 요술사: 2, 음유시인: 2, 불한당: 1 }]]],
  ["이야기 속에서 어떤 모습이고 싶나요?", [
    ["약자를 지키는 수호자", { 성기사: 2, 투사: 1, 성직자: 1 }],
    ["숲과 길을 떠도는 방랑자", { 순찰자: 2, 야만인: 1 }],
    ["비밀을 파헤치는 학자", { 마법사: 2, 성직자: 1 }],
    ["말로 문을 여는 재주꾼", { 불한당: 2, 음유시인: 2 }],
    ["위험한 힘을 품은 이단아", { 요술사: 2, 야만인: 1 }]]],
  ["일행이 위기에 빠지면 무엇을 하나요?", [
    ["가장 센 적을 쓰러뜨린다", { 야만인: 2, 불한당: 1, 요술사: 1 }],
    ["쓰러진 동료를 일으킨다", { 성직자: 3, 성기사: 1, 음유시인: 1 }],
    ["판을 뒤집는 기발한 수를 쓴다", { 마법사: 2, 음유시인: 1, 불한당: 1 }],
    ["내가 대신 맞아 준다", { 투사: 3, 성기사: 2 }]]],
];

const S = { step: 0, ans: [], cls: null, race: null, raceAb: null, clsAb: null, method: "buy", base: [10, 10, 10, 10, 10, 10], rolls: null, armor: 1, shield: false, talents: [], bgs: [["", 4], ["", 4]], icons: [["", "긍정", 1], ["", "양가", 1], ["", "부정", 1]], uniq: "", name: "" };
const STEPS = ["질문", "분류", "종족", "능력치", "장갑", "재능", "배경", "표상", "마무리"];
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
    h += `<h3>몇 가지만 물어볼게요</h3><p class="soft">정답은 없습니다. 끌리는 쪽을 고르면 어울리는 분류(클래스)를 추천해 드립니다.</p>`;
    h += QS.map((q, i) => `<fieldset class="gq"><legend>${i + 1}. ${q[0]}</legend>${q[1].map((o, j) => `<label class="opt"><input type="radio" name="q${i}" value="${j}" ${S.ans[i] === j ? "checked" : ""}> ${o[0]}</label>`).join("")}</fieldset>`).join("");
    h += nav(S.ans.filter(x => x != null).length === QS.length, "추천 보기");
  } else if (S.step === 1) {
    const sc = scores(); const top = sc.slice(0, 3).map(x => x[0]);
    h += `<h3>추천 분류</h3><p class="soft">답변에 가장 잘 맞는 세 가지입니다. 다른 분류를 골라도 괜찮습니다.</p>`;
    const card = (k, rec) => { const d = CLS[k]; return `<button class="ccard ${S.cls === k ? "on" : ""} ${rec ? "rec" : ""}" data-cls="${k}"><b>${k}</b>${rec ? '<span class="tag c">추천</span>' : ""}<span>${d.pitch}</span><small>주 능력치 ${d.ab.join(" 또는 ")} · 체력 ${d.hp} · 회복 ${d.rd}</small></button>` };
    h += `<div class="cgrid">${top.map(k => card(k, true)).join("")}</div><details class="more"><summary>다른 분류 모두 보기</summary><div class="cgrid">${Object.keys(CLS).filter(k => !top.includes(k)).map(k => card(k, false)).join("")}</div></details>`;
    h += `<p class="soft">이 밖에 수도사, 드루이드, 사령관 등도 SRD에 있습니다. 원하면 GM에게 말해 주세요.</p>`;
    if (c) h += `<p>선택: <b>${S.cls}</b> · <a href="${SRD}분류클래스/${c.slug}" target="_blank" rel="noopener">SRD에서 ${S.cls} 전체 보기</a></p>`;
    h += nav(!!S.cls);
  } else if (S.step === 2) {
    h += `<h3>종족 고르기</h3><p class="soft">종족은 능력치 하나에 +2를 주고, 전투당 한 번 쓰는 종족 능력을 줍니다. 분류의 +2와는 다른 능력치여야 합니다.</p>`;
    h += `<div class="rlist">${RACE.map((r, i) => `<button class="rcard ${S.race === i ? "on" : ""}" data-race="${i}"><b>${r[0]}</b><small>+2: ${r[1].join(" 또는 ")}</small><span>${r[2]}</span></button>`).join("")}</div>`;
    if (S.race != null) {
      const r = RACE[S.race]; const opts = r[1][0] === "아무 능력치" ? AB : r[1];
      h += `<div class="pickab"><p><b>분류 보너스 +2</b> (${S.cls})</p>${c.ab.map(a => `<label class="opt in"><input type="radio" name="cab" value="${a}" ${S.clsAb === a ? "checked" : ""}> ${a}</label>`).join("")}
      <p><b>종족 보너스 +2</b> (${r[0]})</p>${opts.map(a => `<label class="opt in"><input type="radio" name="rab" value="${a}" ${S.raceAb === a ? "checked" : ""} ${S.clsAb === a ? "disabled" : ""}> ${a}</label>`).join("")}
      <p class="soft"><a href="${SRD}종족/${r[3]}" target="_blank" rel="noopener">SRD에서 ${r[0]} 자세히 보기</a></p></div>`;
    }
    h += nav(S.race != null && S.clsAb && S.raceAb && S.clsAb !== S.raceAb);
  } else if (S.step === 3) {
    const d = derived();
    h += `<h3>능력치 정하기</h3><p class="soft">여섯 능력치는 8~18 사이로 정하고, 앞에서 고른 +2 보너스 두 개가 더해집니다. 보정치 = (능력치 − 10) ÷ 2, 내림.</p>`;
    h += `<div class="seg"><button data-method="buy" class="${S.method === "buy" ? "on" : ""}">28점 구입</button><button data-method="roll" class="${S.method === "roll" ? "on" : ""}">4d6 굴리기</button></div>`;
    if (S.method === "buy") {
      h += `<p>남은 점수 <b class="big ${28 - spent() < 0 ? "neg" : ""}">${28 - spent()}</b> / 28 <span class="soft">(비용: 8=0, 10=2, 12=4, 14=6, 15=8, 16=10, 17=13, 18=16)</span></p>`;
      h += `<div class="seg"><button data-preset="17,14,13,10,10,8">집중형 예시</button><button data-preset="15,14,13,12,11,10">고른형 예시</button></div>`;
    } else {
      h += `<p><button class="btn" data-roll4="1">4d6 여섯 번 굴리기</button> <span class="soft">각 굴림에서 가장 낮은 주사위를 버립니다.</span></p>`;
      if (S.rolls) h += `<p class="rolls">${S.rolls.map(r => `<span>[${r.d.join(", ")}] → <b>${r.t}</b></span>`).join("")}</p><p class="soft">아래 칸에 이 값들을 원하는 능력치에 하나씩 넣으세요.</p>`;
    }
    h += `<table class="abt"><tr><th>능력치</th><th>기본값</th><th>보너스</th><th>최종</th><th>보정치</th></tr>${AB.map((a, i) => { const bon = (S.clsAb === a ? 2 : 0) + (S.raceAb === a ? 2 : 0); const f = S.base[i] + bon; return `<tr><td>${a}${c.ab.includes(a) ? " ★" : ""}</td><td>${S.method === "buy" ? `<button class="mini" data-ab="${i}" data-d="-1">−</button> <b>${S.base[i]}</b> <button class="mini" data-ab="${i}" data-d="1">+</button>` : `<input type="number" min="3" max="18" data-abin="${i}" value="${S.base[i]}">`}</td><td>${bon ? "+" + bon : ""}</td><td><b>${f}</b></td><td>${sg(mod(f))}</td></tr>` }).join("")}</table>`;
    h += `<p class="soft">★ 는 ${S.cls}의 주 능력치입니다. 보통 가장 높은 값을 여기에 둡니다.</p>`;
    const ok = S.method === "buy" ? spent() <= 28 : !!S.rolls;
    h += nav(ok);
  } else if (S.step === 4) {
    const d = derived();
    h += `<h3>장갑 고르기</h3><p class="soft">${S.cls}이(가) 입을 수 있는 장갑입니다. 공격 불이익이 있으면 모든 공격 굴림에 그만큼 빠집니다.</p>`;
    h += `<div class="seg">${c.armor.map((a, i) => `<button data-armor="${i}" class="${S.armor === i ? "on" : ""}">${a[0]} (기본 장갑 수준 ${a[1]}${a[2] ? `, 공격 ${a[2]}` : ""})</button>`).join("")}</div>`;
    h += `<label class="opt in"><input type="checkbox" id="gShield" ${S.shield ? "checked" : ""}> 방패 들기 (장갑 수준 +${c.shield[0]}${c.shield[1] ? `, 공격 ${c.shield[1]}` : ""})</label>`;
    h += statBox(d);
    h += nav(true);
  } else if (S.step === 5) {
    h += `<h3>분류 재능 3개 고르기</h3><p class="soft">재능은 캐릭터의 전투 개성입니다. 효과는 SRD 페이지에 자세히 나와 있습니다.</p>`;
    h += `<div class="tgrid">${c.talents.map(t => `<label class="opt ${S.talents.includes(t) ? "sel" : ""}"><input type="checkbox" data-tal="${esc(t)}" ${S.talents.includes(t) ? "checked" : ""}> ${esc(t)}</label>`).join("")}</div>`;
    h += `<p>고른 재능 <b>${S.talents.length}</b> / 3 · <a href="${SRD}분류클래스/${c.slug}" target="_blank" rel="noopener">SRD에서 재능 효과 보기</a></p>`;
    h += `<p class="soft"><b>기술·주문:</b> ${c.powers}. 기술과 주문은 SRD를 보며 고른 뒤 시트의 메모 칸에 적어 주세요. 헷갈리면 GM이 같이 골라 드립니다.</p>`;
    h += nav(S.talents.length === 3 || (S.cls === "순찰자" && S.talents.some(t => t.startsWith("동물 동료")) && S.talents.length === 2));
  } else if (S.step === 6) {
    const tot = S.bgs.reduce((a, b) => a + (+b[1] || 0), 0);
    h += `<h3>배경 만들기 (총 8점)</h3><p class="soft">배경은 캐릭터가 살아온 이력입니다. "왕실 근위대 출신", "뒷골목 소매치기", "대마법사 학원 낙제생"처럼 자유롭게 짓고, 하나에 1~5점을 줍니다. 기능 시험 때 관련 배경 점수가 더해집니다.</p>`;
    h += S.bgs.map((b, i) => `<div class="bgrow"><input type="text" data-bgn="${i}" value="${esc(b[0])}" placeholder="예: 그림자 항구의 밀수꾼" maxlength="40"><input type="number" min="1" max="5" data-bgp="${i}" value="${b[1]}"><button class="mini" data-bgdel="${i}" aria-label="삭제">×</button></div>`).join("");
    h += `<p><button class="btn ghost" data-bgadd="1">배경 추가</button> 합계 <b id="gTot" class="big ${tot !== 8 ? "neg" : ""}">${tot}</b> / 8</p>`;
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
  return `<div class="statbox"><div><small>체력</small><b>${d.hp}</b><i>(${CLS[S.cls].hp} + 건강 ${sg(d.m[1])}) × 3</i></div><div><small>장갑 수준(AC)</small><b>${d.ac}</b><i>장갑 + 건강·재주·통찰 중간값 + 1</i></div><div><small>신체 방어(PD)</small><b>${d.pd}</b><i>${CLS[S.cls].pd} + 근력·건강·재주 중간값 + 1</i></div><div><small>정신 방어(MD)</small><b>${d.md}</b><i>${CLS[S.cls].md} + 지능·통찰·매력 중간값 + 1</i></div><div><small>우선권</small><b>${sg(d.init)}</b><i>재주 ${sg(d.m[2])} + 1</i></div><div><small>원기</small><b>${d.rec}</b><i>회복 주사위 ${d.rd}</i></div></div>${d.pen ? `<p class="neg">장갑·방패 때문에 공격 굴림 ${d.pen}</p>` : ""}`;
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
  set("f_note", `종족 능력: ${r[2]}\n분류 재능: ${S.talents.join(", ")}\n기술·주문: ${c.powers}\n장갑: ${c.armor[S.armor][0]}${S.shield ? " + 방패" : ""}${d.pen ? ` (공격 ${d.pen})` : ""}\n기본 근접 공격: d20 + ${S.cls === "불한당" ? "재주" : "근력"} 보정치 + 1(레벨) vs AC\n시작 장비: ${c.gear}`);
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
      if (t.dataset.preset) { const p = t.dataset.preset.split(",").map(Number); const c = CLS[S.cls]; const order = [...c.ab, "건강", "재주", "통찰", "근력", "지능", "매력"].filter((v, i, a) => a.indexOf(v) === i); S.base = [8, 8, 8, 8, 8, 8]; order.forEach((a, i) => S.base[AB.indexOf(a)] = p[i]); view(); return }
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
