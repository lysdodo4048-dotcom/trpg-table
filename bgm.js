// 배경 음악: 중세 판타지풍 실시간 합성 음악(Web Audio). 저작권 걱정이 없습니다.
// 류트(뜯는 현), 리코더, 허디거디 지속음, 프레임 드럼, 전쟁 북, 뿔나팔을 합성해 씁니다.
// GM이 state/bgm {mood, esc} 를 바꾸면 모든 플레이어 화면에서 분위기가 바뀝니다.
// mood: peace(마을·여관) | road(여행) | tension(밤·수상함) | battle(전투, esc=고조 0~6) | victory(승리) | sorrow(슬픔)
const MODES = {
  dorian: [0, 2, 3, 5, 7, 9, 10], mixo: [0, 2, 4, 5, 7, 9, 10], aeolian: [0, 2, 3, 5, 7, 8, 10],
  phryg: [0, 1, 3, 5, 7, 8, 10], ionian: [0, 2, 4, 5, 7, 9, 11],
};
const CFG = {
  peace:   { mode: "mixo",    root: 55, bpm: 92,  meter: 6 },  // 여관의 6/8 춤곡
  road:    { mode: "dorian",  root: 57, bpm: 100, meter: 6 },  // 길 떠나는 도리안
  tension: { mode: "phryg",   root: 50, bpm: 60,  meter: 8 },
  battle:  { mode: "aeolian", root: 45, bpm: 104, meter: 8 },
  victory: { mode: "ionian",  root: 55, bpm: 112, meter: 8 },
  sorrow:  { mode: "aeolian", root: 52, bpm: 58,  meter: 6 },
};
// 선율 동기(음계 도수). 반복하되 매번 조금씩 변주합니다.
const TUNES = {
  peace:   [[0, 2, 4, 5, 4, 2], [4, 5, 7, 5, 4, 2], [3, 2, 1, 2, 0, -1], [0, 2, 4, 2, 0, 0]],
  road:    [[0, 0, 2, 3, 2, 0], [4, 3, 2, 3, 4, 5], [4, 2, 0, 1, 2, 3], [2, 1, -1, 0, 0, 0]],
  sorrow:  [[4, 3, 2, 3, 1, 0], [2, 3, 4, 2, 1, -1], [0, 1, 2, 1, 0, -1], [-2, -1, 0, 0, 0, 0]],
  victory: [[0, 2, 4, 7, 4, 7, 9, 7], [5, 4, 2, 4, 5, 7, 4, 2], [0, 2, 4, 7, 9, 7, 4, 5], [4, 2, 1, 2, 0, 0, 0, 0]],
  battle:  [[0, 0, 3, 2, 0, -2, -1, 0], [4, 4, 3, 2, 3, 4, 2, 0], [0, 0, 3, 4, 5, 4, 3, 2], [1, 0, -1, -2, -3, -2, 0, 0]],
};
const hz = m => 440 * Math.pow(2, (m - 69) / 12);

export function createBGM() {
  let ctx = null, master = null, verb = null, timer = null, step = 0, next = 0;
  let mood = "peace", esc = 0, on = false, vol = 0.5, droneNodes = [];
  const pluckCache = new Map();

  function init() {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain(); master.gain.value = 0;
    const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 3;
    master.connect(comp).connect(ctx.destination);
    verb = ctx.createConvolver(); // 돌로 된 홀 같은 잔향
    const len = ctx.sampleRate * 3.2, buf = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let c = 0; c < 2; c++) { const d = buf.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.6) * (i < 400 ? i / 400 : 1) }
    verb.buffer = buf;
    const wet = ctx.createGain(); wet.gain.value = 0.32; verb.connect(wet).connect(master);
  }
  function route(g, wet, pan = 0) {
    let n = g; if (pan && ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = pan; g.connect(p); n = p }
    n.connect(master); if (wet) { const s = ctx.createGain(); s.gain.value = wet; n.connect(s); s.connect(verb) }
  }
  // 류트/하프: 카플러스-스트롱 뜯는 현 (버퍼를 미리 계산)
  function pluckBuf(f) {
    const key = Math.round(f * 10); if (pluckCache.has(key)) return pluckCache.get(key);
    const sr = ctx.sampleRate, n = Math.floor(sr * 2.4), N = Math.max(2, Math.round(sr / f));
    const b = ctx.createBuffer(1, n, sr), d = b.getChannelData(0), ring = new Float32Array(N);
    for (let i = 0; i < N; i++) ring[i] = Math.random() * 2 - 1;
    let p = 0, prev = 0;
    for (let i = 0; i < n; i++) { const cur = ring[p]; const nx = 0.996 * 0.5 * (cur + prev); prev = cur; ring[p] = nx; d[i] = cur; p = (p + 1) % N }
    pluckCache.set(key, b); return b;
  }
  function lute(f, t, gain = 0.18, pan = -0.2, wet = 0.35) {
    const s = ctx.createBufferSource(); s.buffer = pluckBuf(f);
    const bp = ctx.createBiquadFilter(); bp.type = "lowpass"; bp.frequency.value = 3200;
    const g = ctx.createGain(); g.gain.value = gain; s.connect(bp).connect(g); route(g, wet, pan); s.start(t);
  }
  // 리코더/플루트: 사인 + 약한 3배음 + 비브라토 + 숨소리
  function recorder(f, t, dur, gain = 0.07, pan = 0.2) {
    const o = ctx.createOscillator(), o2 = ctx.createOscillator(), g = ctx.createGain(), g2 = ctx.createGain();
    o.type = "sine"; o.frequency.value = f; o2.type = "sine"; o2.frequency.value = f * 3; g2.gain.value = 0.12;
    const lfo = ctx.createOscillator(), lg = ctx.createGain(); lfo.frequency.value = 5.2; lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(f * 0.006, t + Math.min(0.5, dur));
    lfo.connect(lg); lg.connect(o.frequency); lg.connect(o2.frequency);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gain, t + 0.05); g.gain.setValueAtTime(gain * 0.9, t + dur * 0.8); g.gain.linearRampToValueAtTime(0, t + dur + 0.08);
    o.connect(g); o2.connect(g2).connect(g); route(g, 0.45, pan);
    breath(t, 0.06, gain * 0.5);
    [o, o2, lfo].forEach(x => { x.start(t); x.stop(t + dur + 0.2) });
  }
  // 뿔나팔/관: 톱니파 + 필터 열림
  function horn(f, t, dur, gain = 0.06) { // 부드러운 금관: 사인 몸통 + 걸러낸 톱니 + 비브라토
    const o = ctx.createOscillator(), o2 = ctx.createOscillator(), body = ctx.createOscillator();
    const lp = ctx.createBiquadFilter(), g = ctx.createGain(), gb = ctx.createGain(), gs = ctx.createGain();
    o.type = "sawtooth"; o2.type = "sawtooth"; body.type = "sine";
    [o, o2, body].forEach(x => x.frequency.value = f); o2.detune.value = 9; o.detune.value = -5;
    const lfo = ctx.createOscillator(), lg = ctx.createGain(); lfo.frequency.value = 4.6; lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(f * 0.008, t + 0.4);
    lfo.connect(lg); [o, o2, body].forEach(x => lg.connect(x.frequency));
    lp.type = "lowpass"; lp.Q.value = 0.6; lp.frequency.setValueAtTime(350, t); lp.frequency.linearRampToValueAtTime(1100, t + 0.18); lp.frequency.linearRampToValueAtTime(800, t + dur);
    gs.gain.value = 0.45; gb.gain.value = 0.8;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gain, t + 0.12); g.gain.setValueAtTime(gain * 0.85, t + dur); g.gain.linearRampToValueAtTime(0, t + dur + 0.35);
    o.connect(lp); o2.connect(lp); lp.connect(gs).connect(g); body.connect(gb).connect(g); route(g, 0.6, 0.1);
    [o, o2, body, lfo].forEach(x => { x.start(t); x.stop(t + dur + 0.45) });
  }
  function noiseBuf(dur) { const n = Math.max(1, Math.floor(ctx.sampleRate * dur)), b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; return b }
  function breath(t, dur, gain) {
    const s = ctx.createBufferSource(); s.buffer = noiseBuf(dur); const f = ctx.createBiquadFilter(); f.type = "bandpass"; f.frequency.value = 2500; f.Q.value = 1;
    const g = ctx.createGain(); g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f).connect(g); route(g, 0.2); s.start(t);
  }
  // 프레임 드럼(탬버/보드란)과 전쟁 북
  function drum(t, { pitch = 110, gain = 0.4, decay = 0.35, slap = 0.15, wet = 0.15 } = {}) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.frequency.setValueAtTime(pitch * 1.6, t); o.frequency.exponentialRampToValueAtTime(pitch, t + 0.05);
    g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.001, t + decay);
    o.connect(g); route(g, wet); o.start(t); o.stop(t + decay + 0.05);
    if (slap) { const s = ctx.createBufferSource(); s.buffer = noiseBuf(0.08); const f = ctx.createBiquadFilter(); f.type = "bandpass"; f.frequency.value = 1200; const sg = ctx.createGain(); sg.gain.setValueAtTime(slap, t); sg.gain.exponentialRampToValueAtTime(0.001, t + 0.07); s.connect(f).connect(sg); route(sg, wet); s.start(t) }
  }
  function jingle(t, gain = 0.03) { // 탬버린 방울
    const s = ctx.createBufferSource(); s.buffer = noiseBuf(0.12); const f = ctx.createBiquadFilter(); f.type = "highpass"; f.frequency.value = 7000;
    const g = ctx.createGain(); g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.12); s.connect(f).connect(g); route(g, 0.1, 0.3); s.start(t);
  }
  // 허디거디/백파이프풍 지속음: 근음 + 5도, 띠통과 필터로 콧소리
  function startDrone() {
    stopDrone();
    const c = CFG[mood], t = ctx.currentTime;
    const amt = { peace: 0.022, road: 0.026, tension: 0.04, battle: 0.03, victory: 0.022, sorrow: 0.02 }[mood];
    [[c.root - 12, 0], [c.root - 5, 4], ...(mood === "tension" ? [[c.root - 11, -3]] : [])].forEach(([m, det]) => {
      const o = ctx.createOscillator(), bp = ctx.createBiquadFilter(), g = ctx.createGain();
      o.type = "sawtooth"; o.frequency.value = hz(m); o.detune.value = det;
      bp.type = "lowpass"; bp.frequency.value = mood === "tension" ? 380 : 650; bp.Q.value = 0.5;
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(amt, t + 2.5);
      o.connect(bp).connect(g); route(g, 0.5); o.start(t);
      droneNodes.push({ o, g });
    });
  }
  function stopDrone() {
    if (!ctx) return; const t = ctx.currentTime;
    droneNodes.forEach(({ o, g }) => { g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(g.gain.value, t); g.gain.linearRampToValueAtTime(0, t + 0.8); o.stop(t + 1) });
    droneNodes = [];
  }
  const deg = (d, oct = 0) => { const c = CFG[mood], sc = MODES[c.mode], i = ((d % 7) + 7) % 7; return hz(c.root + 12 * (oct + Math.floor(d / 7)) + sc[i]) };
  const vary = d => Math.random() < 0.15 ? d + (Math.random() < 0.5 ? 1 : -1) : d;

  function bpm() { return CFG[mood].bpm + (mood === "battle" ? esc * 8 : 0) }
  function schedule() {
    const c = CFG[mood], spb = 60 / bpm() / 2; // 8분음표 단위
    while (next < ctx.currentTime + 0.3) {
      const t = next, s = step, M = c.meter * 2, bar = Math.floor(s / M), b = s % M; // 한 마디 = 6/8이면 6개, 4/4면 8개의 8분음표... M은 16분 단위 아님
      const pos = s % c.meter, barN = Math.floor(s / c.meter);
      const tune = TUNES[mood];
      if (mood === "peace" || mood === "road") {
        // 류트 반주: 6/8 아르페지오 (근음-5도-8도-3도-5도-3도)
        const chord = [0, 4, 7, 2, 4, 2][pos] + ([0, 3, 4, 0][barN % 4] === 0 ? 0 : [0, 3, 4, 0][barN % 4]);
        lute(deg(chord, -1), t, 0.13);
        if (pos === 0) drum(t, { pitch: 90, gain: 0.25, decay: 0.4, slap: 0.05 });
        if (pos === 3) drum(t, { pitch: 140, gain: 0.12, decay: 0.2, slap: 0.12 });
        if (mood === "peace" && (pos === 2 || pos === 5)) jingle(t);
        // 선율: 리코더가 동기를 연주, 4마디마다 한 번 쉼
        if (barN % 8 < 7 && (pos % 1 === 0)) {
          const ph = tune[barN % 4], n = ph[pos];
          if (n != null && (pos % 2 === 0 || mood === "peace")) recorder(deg(vary(n), mood === "road" ? 0 : 1), t, spb * (mood === "peace" ? 0.95 : 1.9), 0.06);
        }
      } else if (mood === "sorrow") {
        if (pos === 0 || pos === 3) lute(deg([0, 4, 3, 2][barN % 4] + (pos ? 4 : 0), -1), t, 0.12, -0.3, 0.6);
        if (pos === 0 || pos === 3) { const n = tune[barN % 4][pos]; recorder(deg(n, 1), t, spb * 2.8, 0.055, 0.25) }
      } else if (mood === "tension") {
        if (pos === 0 && Math.random() < 0.6) lute(deg(Math.random() < 0.5 ? 1 : 0, -1), t, 0.12, -0.4, 0.7);
        if (pos === 4 && barN % 2 === 1) recorder(deg(Math.random() < 0.5 ? 1 : 4, 1), t, spb * 5, 0.035, 0.4);
        if (pos === 0 && barN % 4 === 2) drum(t, { pitch: 55, gain: 0.35, decay: 1.2, slap: 0, wet: 0.5 });
        if (Math.random() < 0.03) breath(t, 1.2, 0.012);
      } else if (mood === "victory") {
        if (pos % 2 === 0) lute(deg([0, 4, 7, 4][pos / 2], -1), t, 0.12);
        if (pos === 0 || pos === 4) drum(t, { pitch: 80, gain: 0.35, decay: 0.4 });
        if (pos === 2 || pos === 6) drum(t, { pitch: 150, gain: 0.15, decay: 0.15, slap: 0.15 });
        const n = tune[barN % 4][pos]; if (pos % 2 === 0) horn(deg(n + 7, 0), t, spb * 1.6, 0.08);
        if (pos % 2 === 1) jingle(t, 0.025);
      } else if (mood === "battle") {
        // 전쟁 북: 고조가 오를수록 패턴이 촘촘해짐
        if (pos === 0 || pos === 4) drum(t, { pitch: 60, gain: 0.55, decay: 0.6, slap: 0.1, wet: 0.25 });
        if (pos === 6 || (esc >= 2 && pos === 7)) drum(t, { pitch: 70, gain: 0.4, decay: 0.4, slap: 0.1 });
        if (esc >= 1 && (pos === 2 || pos === 6)) drum(t, { pitch: 180, gain: 0.18, decay: 0.12, slap: 0.2 });
        if (esc >= 3 && pos % 2 === 1) drum(t, { pitch: 220, gain: 0.08, decay: 0.08, slap: 0.12 });
        // 류트를 빠르게 긁는 오스티나토
        lute(deg([0, 0, 3, 0, 4, 3, 2, 1][pos] - 7, 0), t, 0.1 + esc * 0.01, -0.3, 0.15);
        // 리코더 선율(고조 2+), 뿔나팔(고조 4+), 화음 강타(고조 6)
        const n = tune[barN % 4][pos];
        if (esc >= 2 && pos % 2 === 0) recorder(deg(n, 1), t, spb * 1.8, 0.045 + esc * 0.003);
        // 뿔나팔 신호: 고조 4+ 매 마디, 고조 5+ 응답 나팔
        if (esc >= 4 && pos === 0) horn(deg(tune[barN % 4][0] + 7, 0), t, spb * 3, 0.1);
        if (esc >= 5 && pos === 4) horn(deg(tune[barN % 4][4] + 7, 0), t, spb * 2.5, 0.08);
        // 고조 6: 두 마디마다 나팔 화음 팡파르
        if (esc >= 6 && pos === 0 && barN % 2 === 0) [7, 9, 11].forEach(d => horn(deg(d, 0), t, spb * 6, 0.06));
      }
      step++; next += spb;
    }
  }
  function fade(to, sec = 1.5) {
    if (!ctx) return; const g = master.gain, t = ctx.currentTime;
    g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(to, t + sec);
  }
  return {
    async start() {
      if (!ctx) init();
      if (ctx.state === "suspended") await ctx.resume();
      on = true; next = ctx.currentTime + 0.1; step = 0; startDrone();
      clearInterval(timer); timer = setInterval(schedule, 60);
      fade(vol * 0.9, 2);
    },
    stop() { on = false; fade(0, 0.8); setTimeout(() => { if (!on) { clearInterval(timer); stopDrone() } }, 900) },
    set(m, e) {
      const nm = CFG[m] ? m : "peace", ne = Math.max(0, Math.min(6, +e || 0));
      if (nm === mood && ne === esc) return;
      const change = nm !== mood; mood = nm; esc = ne;
      if (on && change && ctx) { fade(0.05, 0.6); setTimeout(() => { step = 0; next = ctx.currentTime + 0.05; startDrone(); fade(vol * 0.9, 1.6) }, 650) }
    },
    volume(v) { vol = v; if (on) fade(vol * 0.9, 0.2) },
    get on() { return on }, get mood() { return mood }, get esc() { return esc },
  };
}
export const MOOD_NAME = { peace: "평온", road: "여정", tension: "긴장", battle: "전투", victory: "승리", sorrow: "슬픔" };
