// 새 서술 알림: GM 서술이 올라오면 화면 오른쪽 아래에 팝업을 띄우고,
// 다른 창이나 탭을 보고 있으면(허용한 경우) PC 알림도 함께 띄웁니다.
// 이 기기에서만 동작하며 방 데이터는 읽거나 쓰지 않습니다.
export function setupNotify({ goTo }) {
  const KEY = "gm13-noti", STAY = 12000, TITLE = "새 서술이 올라왔습니다";
  const btn = document.getElementById("notiB"), art = document.getElementById("artBox");
  // 휴대폰 브라우저는 페이지에서 바로 띄우는 PC 알림을 지원하지 않음
  const can = "Notification" in window && !/Android|iPhone|iPad/i.test(navigator.userAgent);
  let off = false, timer = 0, sys = null, target = null;
  try { off = localStorage.getItem(KEY) === "0" } catch (_) {}
  const sysOn = () => can && !off && Notification.permission === "granted";
  const watching = () => !document.hidden && document.hasFocus();

  const box = document.createElement("div");
  box.className = "noti"; box.hidden = true;
  box.innerHTML = `<button type="button" class="ng"><b></b><span></span></button><button type="button" class="nx" aria-label="알림 닫기">✕</button><button type="button" class="np">다른 창을 볼 때도 알림 받기</button>`;
  const live = document.createElement("div");
  live.className = "notilive"; live.setAttribute("role", "status");
  document.body.append(live, box);
  const [go, close, ask] = box.children;

  // 탭 제목 표시: PC 알림이 막혀 있어도 다른 탭에서 새 서술이 온 것을 알 수 있게 함
  const title0 = document.title;
  const mark = v => { document.title = v ? "🔴 새 서술! · " + title0 : title0 };
  // 알림을 켠 동안 Web Lock을 쥐고 있어, 브라우저가 뒤에 있는 탭을 재워 알림이 끊기는 일을 줄임
  let unlock = null;
  const keepAwake = on => {
    if (!navigator.locks || on === !!unlock) return;
    if (!on) { unlock(); unlock = null; return }
    const held = new Promise(res => { unlock = res });
    navigator.locks.request("gm13-noti-" + Math.random().toString(36).slice(2), () => held).catch(() => {});
  };

  const hide = () => { clearTimeout(timer); box.hidden = true; if (sys) { sys.close(); sys = null } };
  // 보고 있을 때만 시간을 재서, 자리를 비운 사이에 팝업이 사라지지 않게 함
  const arm = () => { clearTimeout(timer); if (watching()) mark(false); if (!box.hidden && watching()) timer = setTimeout(hide, STAY) };
  const show = (title, text, t) => {
    target = t;
    go.children[0].textContent = title; go.children[1].textContent = text;
    ask.hidden = !(t && can && !off && Notification.permission !== "granted");
    (art.open ? art : document.body).append(box); // 그림 크게 보기 중에도 그 위에 보이게
    box.hidden = true; void box.offsetWidth; box.hidden = false;
    live.textContent = title; arm();
  };
  const open = () => { const t = target; hide(); if (t) goTo(t) };
  const sysShow = (title, body) => {
    try {
      // 같은 tag로 덮어쓰면 윈도우가 조용히 바꿔치기할 수 있어, 매번 새 알림을 띄우고 앞 알림을 지움
      const old = sys, n = sys = new Notification(title, { body, tag: "gm13-" + Date.now() });
      if (old) old.close();
      n.onclick = () => { window.focus(); open(); n.close() };
    } catch (e) { console.error(e) }
  };

  const paint = () => {
    keepAwake(sysOn());
    btn.hidden = !can;
    btn.setAttribute("aria-pressed", sysOn());
    btn.textContent = sysOn() ? "🔔 PC 알림 켜짐" : "🔕 PC 알림 꺼짐";
  };
  const setOff = v => { off = v; try { localStorage.setItem(KEY, v ? "0" : "1") } catch (_) {} paint() };
  const turnOn = async () => {
    setOff(false);
    if (Notification.permission === "default") {
      // 브라우저가 물음 창을 작게 숨겨 띄우는 경우가 있어, 어디를 눌러야 하는지 먼저 알려 줌
      show("알림을 허용해 주세요", "주소창 쪽에 뜬 물음에서 '허용'을 눌러 주세요. 안 보이면 주소창의 종 모양이나 왼쪽 아이콘을 눌러 보세요.");
      await Notification.requestPermission();
    }
    paint();
    if (sysOn()) { show("PC 알림을 켰습니다", "다른 창을 보고 있을 때 새 서술이 오면 알려 드립니다."); sysShow("PC 알림을 켰습니다", "새 서술이 오면 이렇게 알려 드립니다.") }
    else if (Notification.permission === "default") show("아직 허용되지 않았습니다", "위쪽 'PC 알림' 버튼을 다시 누르고 '허용'을 골라 주세요.");
    else show("브라우저가 알림을 막고 있습니다", "주소창 왼쪽 아이콘을 눌러 알림을 '허용'으로 바꿔 주세요.");
  };
  btn.onclick = () => sysOn() ? setOff(true) : turnOn();
  ask.onclick = turnOn;
  go.onclick = open;
  close.onclick = hide;
  box.addEventListener("click", e => e.stopPropagation());
  box.addEventListener("pointerenter", () => clearTimeout(timer));
  box.addEventListener("pointerleave", arm);
  art.addEventListener("close", () => { if (box.parentNode === art) document.body.append(box) });
  addEventListener("focus", arm);
  document.addEventListener("visibilitychange", arm);
  paint();

  return t => {
    const away = !watching();
    show(TITLE, "누르면 서술로 이동합니다.", t);
    if (away) mark(true);
    if (away && sysOn()) sysShow(TITLE, "누르면 게임 테이블로 돌아갑니다.");
  };
}
