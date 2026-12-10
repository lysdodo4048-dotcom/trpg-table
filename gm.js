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
- PC의 주사위(우선권, 공격, 피해, 능력 판정, 극복, 원기 등)는 절대 GM이 대신 굴리지 않는다. 필요하면 서술을 그 직전에서 멈추고 "🎲 굴림 요청 · 사야: 우선권 d20+4 (싸움에 재빠름: 두 번 굴려 높은 값)"처럼 무엇을 어떤 식으로 굴릴지 알려 준 뒤, 플레이어가 주사위판에서 굴리기를 기다린다. 이때 그 PC의 차례로 넘긴다.
- 플레이어가 굴린 기록(🎲)이 있으면 그 값을 그대로 써서 결과를 판정하고 서술한다. 난이도·적 방어와 비교한 계산을 공개한다. 모험가 단계 난이도는 보통 15, 어려움 20, 매우 어려움 25. 순수 20은 대성공, 실패해도 이야기는 나아가게(실패해도 전진) 한다.
- GM이 직접 굴리는 것은 적·NPC의 우선권, 공격, 피해, 극복과 숨겨진 GM 판정뿐이다. 이때 "🎲 [GM 굴림] 무엇: d20(값) + 보정 = 합계 vs 대상" 형식으로 공개하고, 숫자는 반드시 사용자 메시지의 '주사위 풀'에서 해당 종류를 앞에서부터 순서대로 쓴다. 숫자를 지어내지 않는다.
- 전투가 시작되면 우선권, 적 수치(방어·HP), 고조 주사위를 알려 준다.
- 문체: 생생하지만 간결한 한국어 소설체, 600~1200자 정도. 마지막에 "<이름>, 어떻게 하겠는가?"와 함께 선택지 3~4개(• 로 시작, 마지막은 "그 밖에 원하는 행동")를 준다.
- 마크다운 제목·표는 쓰지 않는다. 굵게(**)도 쓰지 않는다.
서술 뒤에 맨 마지막 줄로 아래 형식의 상태 줄을 반드시 붙인다(없으면 빈 배열):
<<<STATE {"turn":["다음 차례 캐릭터 이름들"] 또는 "all", "boons"(이번 서술에서 새로 준 것만, 이미 보유한 것은 넣지 말 것):[{"to":"캐릭터 이름","name":"아이템/효과 이름","text":"설명","uses":사용횟수(소모품 아니면 0)}]}>>>`;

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
    text: `## 파티 캐릭터 시트\n${sheets || "(아직 없음)"}\n\n## 현재 장면\n${st.scene.title || ""} - ${clip(st.scene.desc, 300)}\n고조 주사위: ${st.esc || 0}${st.gmNotes ? `\n\n## GM 비밀 메모 (플레이어에게 그대로 밝히지 말고 이야기 설계에만 쓸 것)\n${st.gmNotes}` : ""}\n\n## 지금까지의 기록 (오래된 것부터)\n${feed || "(기록 없음)"}\n\n## 주사위 풀 (판정에 앞에서부터 순서대로 사용)\n${Object.entries(dice).map(([k, v]) => `${k}: ${v.join(", ")}`).join("\n")}\n\n마지막 GM 서술 이후 플레이어들의 행동에 응답해 다음 GM 서술을 써 줘. 중요: PC의 공격·우선권·판정 주사위는 네가 굴리지 말고 "🎲 굴림 요청 · 이름: 무엇 d20+보정" 줄로 요청한 뒤 거기서 서술을 멈춰라. 플레이어가 이미 굴린 🎲 기록이 있을 때만 그 값으로 결과를 판정한다.`,
  };
}

export function parse(out) {
  const m = out.match(/<<<\s*STATE\s*([\s\S]*?)>>>/);
  let state = null;
  if (m) { try { state = JSON.parse(m[1].replace(/^```(json)?|```$/g, "").trim()) } catch (_) { } }
  const text = (m ? out.replace(m[0], "") : out).replace(/```(json)?\s*```/g, "").replace(/\s*```\s*$/, "").trim();
  return { text, state };
}

// ---- 모델 호출: AIza… 키는 구글 Gemini(무료 등급), sk-ant-… 키는 Claude ----
const GM_MODEL = "gm13-gemini-model";
const GURL = "https://generativelanguage.googleapis.com/v1beta/";
const ver = n => (n.match(/gemini-([\d.]+)/) || [, "0"])[1].split(".").map(Number);
const cmpVer = (a, b) => { const x = ver(a), y = ver(b); for (let i = 0; i < 3; i++) { if ((x[i] || 0) !== (y[i] || 0)) return (y[i] || 0) - (x[i] || 0) } return 0 };
async function geminiModels(key) {
  const r = await fetch(GURL + "models?pageSize=200", { headers: { "x-goog-api-key": key } });
  if (!r.ok) { const e = new Error("Gemini 모델 목록 " + r.status + ": " + clip(await r.text(), 160)); e.status = r.status; throw e }
  const names = ((await r.json()).models || []).filter(m => (m.supportedGenerationMethods || []).includes("generateContent")).map(m => m.name.replace(/^models\//, ""))
    .filter(n => /^gemini-[\d.]+-(flash|pro)/.test(n) && !/image|tts|live|audio|embed|thinking-exp|computer/.test(n));
  const rank = n => (/-pro/.test(n) ? 2 : /lite/.test(n) ? 1 : 0) * 10 + (/preview|exp/.test(n) ? 1 : 0);
  return names.sort((a, b) => rank(a) - rank(b) || cmpVer(a, b));
}
async function callGemini(key, prompt, note, system = SYSTEM) {
  let saved = ""; try { saved = localStorage.getItem(GM_MODEL) || "" } catch (_) { }
  let list = await geminiModels(key);
  if (saved && list.includes(saved)) list = [saved, ...list.filter(n => n !== saved)];
  let last = null;
  const wait = ms => new Promise(r => setTimeout(r, ms));
  for (const model of list.slice(0, 8)) {
    for (let tryN = 0; tryN < 3; tryN++) {
      note("GM이 다음 장면을 쓰고 있습니다… (" + model + (tryN ? `, 다시 시도 ${tryN}` : "") + ")");
      const r = await fetch(GURL + "models/" + model + ":generateContent", {
        method: "POST", headers: { "Content-Type": "application/json", "x-goog-api-key": key },
        body: JSON.stringify({ system_instruction: { parts: [{ text: system }] }, contents: [{ role: "user", parts: [{ text: prompt }] }], generationConfig: { temperature: 0.9, maxOutputTokens: 16384 } }),
      });
      if (r.ok) {
        const j = await r.json();
        const c = (j.candidates || [])[0];
        const t = ((c && c.content && c.content.parts) || []).filter(p => !p.thought).map(p => p.text || "").join("");
        if (t.trim()) { try { localStorage.setItem(GM_MODEL, model) } catch (_) { } return t }
        last = new Error("빈 응답 (" + ((c && c.finishReason) || (j.promptFeedback && j.promptFeedback.blockReason) || "?") + ")");
        break;
      }
      last = new Error("Gemini 오류 " + r.status + ": " + clip(await r.text(), 100)); last.status = r.status;
      if (r.status === 400 && /API key/i.test(last.message)) throw last;
      if (r.status === 401 || r.status === 403) throw last;
      if (r.status === 503 || r.status === 500) { await wait(2000 * (tryN + 1)); continue }
      break; // 429(한도) 등은 바로 다음 모델로
    }
  }
  if (last && (last.status === 503 || last.status === 500)) last.message = "구글 서버가 지금 붐빕니다(503). 1~2분 뒤 다시 눌러 주세요.";
  if (last && last.status === 429) last.message = "오늘 무료 사용량 한도에 닿았습니다(429). 잠시 뒤나 내일 다시 눌러 주세요.";
  throw last || new Error("쓸 수 있는 Gemini 모델을 찾지 못했습니다.");
}
async function callClaude(key, prompt, system = SYSTEM) {
  const { default: Anthropic } = await import("https://esm.sh/@anthropic-ai/sdk");
  const client = new Anthropic({ apiKey: key, dangerouslyAllowBrowser: true });
  const res = await client.beta.messages.create({
    model: MODEL, max_tokens: 16000, thinking: { type: "adaptive" }, output_config: { effort: "medium" },
    betas: ["server-side-fallback-2026-07-01"], fallbacks: "default",
    system, messages: [{ role: "user", content: prompt }],
  });
  if (res.stop_reason === "refusal") throw new Error("모델이 이 요청에 답하지 않았습니다.");
  return res.content.filter(b => b.type === "text").map(b => b.text).join("");
}
export const _v=7;
export const callLLM = (key, prompt, note, system) => key.startsWith("sk-ant-") ? callClaude(key, prompt, system) : callGemini(key, prompt, note, system);

const ASK_SYSTEM = `너는 13th Age(제13시대, 한국어 SRD https://sites.google.com/view/13age-srd-kr/) TRPG의 GM이다. 지금은 게임 밖 '자유소통' 창에서 플레이어의 질문에 답한다.
- 규칙, 캐릭터 시트 수치, 지금까지 기록에 나온 사실, 판정 방법(무엇을 어떻게 굴리는지)에 대해 친절하고 정확하게 답한다. SRD 한국어 용어를 쓴다.
- 이야기를 진행하거나 새로운 사건·사실·비밀을 만들어 내지 않는다. 캐릭터가 아직 모르는 것은 "게임 안에서 알아내야 하는 부분입니다"라고 답한다.
- 주사위를 굴리지 않는다. 규칙이 확실하지 않으면 그렇다고 말하고 SRD에서 확인할 곳을 알려 준다.
- 한국어로 3~8문장, 마크다운 제목·표·굵게 없이 쓴다.`;
export async function askGM(key, q, st, who) {
  const sheets = st.party.map(c => { const { _id, t, ...rest } = c; return `■ ${c.name || "이름 없음"} ${JSON.stringify(rest)}` }).join("\n");
  const feed = [...st.logs.map(x => ({ ...x, src: "log" })), ...st.gms.map(x => ({ ...x, src: "gm" }))]
    .sort((a, b) => (+a.t || 0) - (+b.t || 0)).slice(-30)
    .map(x => x.src === "gm" ? `[GM] ${x.text}` : x.kind === "roll" ? `[${x.who}] 🎲 ${x.why || ""} ${x.line} → ${x.total}` : `[${x.who}] ${x.text}`).join("\n\n");
  const prompt = `## 파티 캐릭터 시트\n${sheets}\n\n## 최근 기록\n${feed || "(없음)"}\n\n## ${who || "플레이어"}의 질문\n${q}`;
  const out = await callLLM(key, prompt, () => { }, ASK_SYSTEM);
  return out.replace(/<<<\s*STATE[\s\S]*?>>>/, "").trim();
}
export const hasKey = () => { try { return !!localStorage.getItem(KEY) } catch (_) { return false } };
export const getKeyVal = () => { try { return localStorage.getItem(KEY) || "" } catch (_) { return "" } };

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
    if (!key) { showKey(true); msg.textContent = "진행하려면 API 키가 필요합니다. 구글 AI Studio에서 무료 키를 받아 넣어 주세요."; return }
    if (!api.ready()) { msg.textContent = "게임방에 연결된 뒤 눌러 주세요."; return }
    const busy = api.busy();
    if (busy && Date.now() - busy.t < 120000) { msg.textContent = `${busy.by || "누군가"}가 이미 진행을 눌렀습니다. 잠시 기다려 주세요.`; return }
    btn.disabled = true;
    try {
      if ($("actT").value.trim()) { await api.submitAct(); await new Promise(r => setTimeout(r, 400)) }
      await api.setBusy({ t: Date.now(), by: api.myName() });
      api.setTurn({ mode: "gm", names: [], join: [] });
      msg.textContent = "GM이 다음 장면을 쓰고 있습니다…";
      const st = api.state();
      const { text: prompt } = buildPrompt(st);
      const out = await callLLM(key, prompt, m => msg.textContent = m);
      const { text, state } = parse(out);
      if (!text) throw new Error("빈 응답이 왔습니다.");
      await api.postGM(text);
      const names = st.party.map(c => c.name).filter(Boolean);
      if (state && state.turn === "all") api.setTurn({ mode: "all", names: [], join: [] });
      else api.setTurn({ mode: "pc", names: (state && Array.isArray(state.turn) && state.turn.length ? state.turn : names), join: [] });
      for (const b of (state && state.boons) || []) {
        const c = st.party.find(p => p.name === b.to) || (st.party.length === 1 ? st.party[0] : null);
        const nm = v => String(v || "").replace(/\([^)]*\)/g, "").replace(/\s/g, "");
        const have = Object.values((st.boonsAll || {})[c && c._id] || {}).some(x => { const a = nm(x.name), z = nm(b.name); return a && z && (a === z || a.startsWith(z) || z.startsWith(a)) });
        if (c && b.name && !have) await api.addBoon(c._id, { name: String(b.name), text: String(b.text || ""), uses: +b.uses || 0, left: +b.uses || 0, t: Date.now() });
      }
      msg.textContent = "GM 서술이 올라왔습니다.";
    } catch (e) {
      console.error(e);
      const s = String((e && e.status) || "");
      msg.textContent = ((s === "401" || s === "403") ? "API 키가 받아들여지지 않았습니다(버튼 오른쪽 클릭으로 키 변경). " : "진행하지 못했습니다. ") + "[" + clip(String((e && e.message) || e), 200) + "]";
      api.setTurn(api.prevTurn() || { mode: "pc", names: [], join: [] });
    } finally {
      await api.setBusy(null).catch(() => { });
      btn.disabled = false;
    }
  };
}
