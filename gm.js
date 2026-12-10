// '진행 ▶' 버튼: Claude GM을 부릅니다. state/gmreq 에 요청을 남기면,
// 게임 중 이 방을 지켜보는 Claude GM이 기록을 읽고 서술을 올립니다.
// state/gmwatch {t} 는 GM이 지켜보는 중임을 알리는 신호(몇 분마다 갱신)입니다.
export function setupGM(api) {
  const $ = id => document.getElementById(id);
  const btn = $("gmGo"), msg = $("actS"), dot = $("gmDot");
  const ALIVE = 60 * 1000, WRITING = 10 * 60 * 1000;
  const paint = () => {
    const w = api.watch(), req = api.req();
    const age = w ? Date.now() - (+w.t || 0) : Infinity;
    const writing = w && w.state === "writing" && age < WRITING;
    const on = writing || (w && w.state !== "off" && age < ALIVE);
    dot.className = "gmdot " + (on ? "on" : "off");
    dot.textContent = writing ? "GM 서술 쓰는 중" : on ? "GM 지켜보는 중" : "GM 자리 비움";
    dot.title = on ? "진행을 누르면 Claude GM이 바로 서술합니다." : "GM이 지금 이 방을 보고 있지 않습니다. 진행 요청은 남아 있다가 GM이 돌아오면 처리됩니다.";
    btn.classList.toggle("wait", !!(req && !req.done));
    btn.textContent = req && !req.done ? "GM 부름 ⏳" : "진행 ▶";
  };
  setInterval(paint, 5000);
  api.onChange(paint);
  btn.onclick = async () => {
    if (!api.ready()) { msg.textContent = "게임방에 연결된 뒤 눌러 주세요."; return }
    btn.disabled = true;
    try {
      if ($("actT").value.trim()) await api.submitAct();
      await api.setReq({ t: Date.now(), by: api.myName(), done: false });
      api.setTurn({ mode: "gm", names: [], join: [] });
      const w = api.watch();
      msg.textContent = dot.classList.contains("on") ? "GM을 불렀습니다. 곧 서술이 올라옵니다." : "GM을 불렀습니다. GM이 지금 자리를 비워서, 돌아오면 이어서 서술합니다.";
    } catch (e) { msg.textContent = "부르지 못했습니다. 연결을 확인하세요." }
    finally { btn.disabled = false; paint() }
  };
}
