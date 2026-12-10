// AI GM: '진행' 버튼을 누르면 Claude API로 다음 GM 서술을 만들어 올립니다.
// API 키는 누른 사람 브라우저(localStorage)에만 저장되며 저장소·Firebase에 올라가지 않습니다.
const KEY = "gm13-apikey";
const MODEL = "claude-opus-5-5";

const SYSTEM = `너는 한국어로 13th Age(제13시대) TRPG를 진행하는 GM이다. 규칙은 13th Age 한국어 SRD(https://sites.google.com/view/13age-srd-kr/)를 따른다.
용어: 분류(클래스), 표상(아이콘), 고조 주사위, 일반/이동/짧은 행동, 접전/접전중지(11+), 원기, 분발, 비틀거림, 극복(6+/11+/16+), 죽음 극복, 짧은 휴식/완전 휴식, 한 가지 특별한 것.
진행 원칙:
- GM 비밀 메모가 있으면 그 설계를 따르되, 플레이어가 알아낼 때까지 비밀을 지킨다.
- 직전까지의 GM 서술과 플레이어 기록을 이어받아, 세계·NPC·사건의 일관성을 지킨다. 이미 정한 사실을 뒤집지 않는다.
- 플레이어가 아직 하지 않은 행동·대사·결정을 대신 정하지 않는다.
- 판정이 필요하면 투명하게 공개한다: "🎲 [GM 판정] 무엇: d20 + 능력 보정 + 레벨 + 배경 = 합계 · 난이도 N" 형식. 모험가 단계 난이도는 보통 15, 어려움 20, 매우 어려움 25. 순수 20은 대성공, 실패해도 이야기는 나아가게(실패해도 전진) 한다.
- 주사위 결과는 반드시 사용자 메시지에 주어진 '주사위 풀'에서 해당 종류의 숫자를 앞에서부터 순서대로 쓴다. 숫자를 지어내지 않는다.
- 플레이어가 이미 굴린 기록(🎲)이 있으면 그 값을 그대로 판정에 쓴다.
- 전투가 시작되면 우선권, 적 수치(방어·HP), 고조 주사위를 알려 준다.
- 문체: 생생하지만 간결한 한국어 소설체, 600~1200자 정도. 마지막에 "<이름>, 어떻게 하겠는가?"와 함께 선택지 3~4개(• 로 시작, 마지막은 "그 밖에 원하는 행동")를 준다.
- 마크다운 제목·표는 쓰지 않는다. 굵게(**)도 쓰지 않는다.
서술 뒤에 맨 마지막 줄로 아래 형식의 상태 줄을 반드시 붙인다(없으면 빈 배열):
<<<STATE {"turn":["다음 차례 캐릭터 이름들"] 또는 "all", "boons":[{"to":"캐릭터 이름","name":"아이템/효과 이름","text":"설명","uses":사용횟수(소모품 아니면 0)}]}>>>`;

const rnd = n => 1 + Math.floor((crypto.getRandomValues(new Uint32Array(1))[0] / 2 ** 32) * n);
const pool = () => { const o = {}; for (const [d, k] of [[20, 10], [12, 4], [10, 4], [8, 8], [6, 10], [4, 6]]) o["d" + d] = Array.from({ length: k }, () => rnd(d)); return o };
const clip = (s, n) => (s && s.length > n ? s.slice(0, n) + "…" : s || "");

export function buildPrompt(st) {
  const sheets = st.party.map(c => {
    const { _id, t, ...rest } = c;
    const b = Object.values((st.boonsAll || {})[_id] || {}).map(x => `${x.name}${x.uses ? `(${x.left}/${x.uses})` : ""}: ${x.text}`);
    return `■ ${c.name || "이름 없음"}\n${JSON.stringify(rest)}${b.length ? "\n보유 효과: " + b.join(" / ") : ""}`;
  }).join("\n\n");
  const feed = [...st.logs.map(x => ({ ...x, src: "log" })), ...st.gms.map(x => ({ ...x, src: "gm" }))]
    .sort((a, b) => (+a.t || 0) - (+b.t || 0)).slice(-60)
    .map(x => x.src === "gm" ? `[GM] ${x.text}` : x.kind === "roll" ? `[${x.who}] 🎲 ${x.why ? x.why + " · " : ""}${x.line} → ${x.total}${x.crit ? " (순수 20)" : ""}${x.fumble ? " (순수 1)" : ""}` : `[${x.who}] ${x.text}`)
    .join("\n\n");
  const dice = pool();
  return {
    dice,
    text: `## 파티 캐릭터 시트\n${sheets || "(아직 없음)"}\n\n## 현재 장면\n${st.scene.title || ""} - ${clip(st.scene.desc, 300)}\n고조 주사위: ${st.esc || 0}${st.gmNotes ? `\n\n## GM 비밀 메모 (플레이어에게 그대로 밝히지 말고 이야기 설계에만 쓸 것)\n${st.gmNotes}` : ""}\n\n## 지금까지의 기록 (오래된 것부터)\n${feed || "(기록 없음)"}\n\n## 주사위 풀 (판정에 앞에서부터 순서대로 사용)\n${Object.entries(dice).map(([k, v]) => `${k}: ${v.join(", ")}`).join("\n")}\n\n마지막 GM 서술 이후 플레이어들의 행동에 응답해 다음 GM 서술을 써 줘.`,
  };
}

export function parse(out) {
  const m = out.match(/<<<STATE\s*([\s\S]*?)>>>\s*$/);
  let state = null;
  if (m) { try { state = JSON.parse(m[1]) } catch (_) { } }
  return { text: (m ? out.slice(0, m.index) : out).trim(), state };
}

export function setupGM(api) {
  const $ = id => document.getElementById(id);
  const btn = $("gmGo"), msg = $("actS"), box = $("gmKey");
  const getKey = () => { try { return localStorage.getItem(KEY) || "" } catch (_) { return "" } };
  const showKey = on => { box.hidden = !on; if (on) $("gmKeyI").focus() };
  $("gmKeySave").onclick = () => { const v = $("gmKeyI").value.trim(); if (!v) return; try { localStorage.setItem(KEY, v) } catch (_) { } $("gmKeyI").value = ""; showKey(false); msg.textContent = "키를 이 브라우저에 저장했습니다. 다시 '진행'을 눌러 주세요." };
  $("gmKeyDel").onclick = () => { try { localStorage.removeItem(KEY) } catch (_) { } showKey(false); msg.textContent = "저장된 키를 지웠습니다." };
  $("gmKeyX").onclick = () => showKey(false);
  btn.oncontextmenu = e => { e.preventDefault(); showKey(true) };

  btn.onclick = async () => {
    const key = getKey();
    if (!key) { showKey(true); msg.textContent = "진행하려면 Claude API 키가 필요합니다."; return }
    if (!api.ready()) { msg.textContent = "게임방에 연결된 뒤 눌러 주세요."; return }
    const busy = api.busy();
    if (busy && Date.now() - busy.t < 120000) { msg.textContent = `${busy.by || "누군가"}가 이미 진행을 눌렀습니다. 잠시 기다려 주세요.`; return }
    btn.disabled = true;
    try {
      if ($("actT").value.trim()) await api.submitAct();
      await api.setBusy({ t: Date.now(), by: api.myName() });
      api.setTurn({ mode: "gm", names: [], join: [] });
      msg.textContent = "GM이 다음 장면을 쓰고 있습니다…";
      const { default: Anthropic } = await import("https://esm.sh/@anthropic-ai/sdk");
      const client = new Anthropic({ apiKey: key, dangerouslyAllowBrowser: true });
      const st = api.state();
      const { text: prompt } = buildPrompt(st);
      const res = await client.beta.messages.create({
        model: MODEL,
        max_tokens: 16000,
        thinking: { type: "adaptive" },
        output_config: { effort: "medium" },
        betas: ["server-side-fallback-2026-07-01"],
        fallbacks: "default",
        system: SYSTEM,
        messages: [{ role: "user", content: prompt }],
      });
      if (res.stop_reason === "refusal") throw new Error("모델이 이 요청에 답하지 않았습니다.");
      const out = res.content.filter(b => b.type === "text").map(b => b.text).join("");
      const { text, state } = parse(out);
      if (!text) throw new Error("빈 응답이 왔습니다.");
      await api.postGM(text);
      const names = st.party.map(c => c.name).filter(Boolean);
      if (state && state.turn === "all") api.setTurn({ mode: "all", names: [], join: [] });
      else api.setTurn({ mode: "pc", names: (state && Array.isArray(state.turn) && state.turn.length ? state.turn : names), join: [] });
      for (const b of (state && state.boons) || []) {
        const c = st.party.find(p => p.name === b.to) || (st.party.length === 1 ? st.party[0] : null);
        if (c && b.name) await api.addBoon(c._id, { name: String(b.name), text: String(b.text || ""), uses: +b.uses || 0, left: +b.uses || 0, t: Date.now() });
      }
      msg.textContent = "GM 서술이 올라왔습니다.";
    } catch (e) {
      console.error(e);
      const s = String((e && e.status) || "");
      msg.textContent = s === "401" ? "API 키가 맞지 않습니다. 버튼을 오른쪽 클릭해 키를 다시 넣어 주세요." : "진행하지 못했습니다: " + clip(String((e && e.message) || e), 120);
      api.setTurn(api.prevTurn() || { mode: "pc", names: [], join: [] });
    } finally {
      await api.setBusy(null).catch(() => { });
      btn.disabled = false;
    }
  };
}
