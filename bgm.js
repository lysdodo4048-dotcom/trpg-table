// 배경 음악: 저작권 걱정 없는 실시간 합성 음악(Web Audio).
// GM이 state/bgm {mood, esc} 를 바꾸면 모든 플레이어 화면에서 분위기가 바뀝니다.
// mood: peace(마을·휴식) | road(여행·탐험) | tension(긴장·밤·수상함) | battle(전투, esc=고조 주사위 0~6) | victory(승리) | sorrow(슬픔)
const SCALES = {
  peace: [0, 2, 4, 7, 9],          // 장조 5음
  road: [0, 2, 4, 5, 7, 9, 11],    // 장조
  tension: [0, 1, 3, 5, 7, 8, 10], // 프리지안
  battle: [0, 2, 3, 5, 7, 8, 10],  // 자연단음
  victory: [0, 2, 4, 5, 7, 9, 11],
  sorrow: [0, 2, 3, 5, 7, 8, 10],
};
const ROOT = { peace: 57, road: 55, tension: 50, battle: 45, victory: 60, sorrow: 52 }; // MIDI
const hz = m => 440 * Math.pow(2, (m - 69) / 12);

export function createBGM() {
  let ctx = null, master = null, verb = null, timer = null, step = 0, next = 0;
  let mood = "peace", esc = 0, on = false, vol = 0.5;
  const nodes = new Set();

  function init() {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain(); master.gain.value = 0;
    const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -18; comp.ratio.value = 4;
    master.connect(comp).connect(ctx.destination);
    // 간단한 잔향(노이즈 임펄스)
    verb = ctx.createConvolver();
    const len = ctx.sampleRate * 2.6, buf = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let c = 0; c < 2; c++) { const d = buf.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3) }
    verb.buffer = buf;
    const wet = ctx.createGain(); wet.gain.value = 0.35; verb.connect(wet).connect(master);
  }
  const out = (g, wet = 0.5) => { g.connect(master); if (wet) { const s = ctx.createGain(); s.gain.value = wet; g.connect(s); s.connect(verb) } };

  function tone(f, t, dur, { type = "sine", gain = 0.12, attack = 0.02, release = 0.3, wet = 0.5, detune = 0, filter = 0 } = {}) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.value = f; o.detune.value = detune;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gain, t + attack);
    g.gain.setTargetAtTime(0, t + dur, release / 4);
    let src = o;
    if (filter) { const lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = filter; o.connect(lp); src = lp }
    src.connect(g); out(g, wet);
    o.start(t); o.stop(t + dur + release + 0.1);
  }
  function noise(t, dur, { gain = 0.1, hp = 6000, lp = 0, wet = 0.1 } = {}) {
    const len = Math.max(1, Math.floor(ctx.sampleRate * dur)), b = ctx.createBuffer(1, len, ctx.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const s = ctx.createBufferSource(); s.buffer = b;
    const f = ctx.createBiquadFilter(); f.type = lp ? "lowpass" : "highpass"; f.frequency.value = lp || hp;
    const g = ctx.createGain(); g.gain.value = gain;
    s.connect(f).connect(g); out(g, wet); s.start(t);
  }
  function kick(t, gain = 0.5) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.frequency.setValueAtTime(120, t); o.frequency.exponentialRampToValueAtTime(40, t + 0.18);
    g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.35);
    o.connect(g); out(g, 0.05); o.start(t); o.stop(t + 0.4);
  }
  function drone(t, len) { // 바닥에 까는 지속음
    const r = ROOT[mood];
    const amt = { peace: 0.05, road: 0.045, tension: 0.07, battle: 0.06, victory: 0.05, sorrow: 0.05 }[mood];
    tone(hz(r - 12), t, len, { type: "sawtooth", gain: amt, attack: 1.2, release: 2, filter: mood === "tension" ? 260 : 420, wet: 0.6 });
    tone(hz(r - 5), t, len, { type: "triangle", gain: amt * 0.8, attack: 1.5, release: 2, wet: 0.7, detune: 6 });
    if (mood !== "tension") tone(hz(r + 4 - (SCALES[mood][2] === 3 ? 1 : 0)), t, len, { type: "sine", gain: amt * 0.6, attack: 2, release: 2, wet: 0.8 });
  }
  const pick = (arr, i) => arr[((i % arr.length) + arr.length) % arr.length];
  const note = (deg, oct = 0) => { const sc = SCALES[mood], r = ROOT[mood]; return hz(r + 12 * (oct + Math.floor(deg / sc.length)) + pick(sc, deg)) };

  function bpm() {
    return { peace: 64, road: 84, tension: 58, battle: 96 + esc * 10, victory: 100, sorrow: 56 }[mood];
  }
  function schedule() {
    const spb = 60 / bpm() / 2; // 8분음표
    while (next < ctx.currentTime + 0.25) {
      const t = next, s = step, bar = Math.floor(s / 16), beat = s % 16;
      if (beat === 0 && bar % 2 === 0) drone(t, spb * 32);
      if (mood === "peace" || mood === "victory") {
        if (beat % 4 === 0 || (beat % 2 === 0 && Math.random() < 0.3)) tone(note(Math.floor(Math.random() * 7) + (mood === "victory" ? 2 : 0), 1), t, spb * 2, { type: "triangle", gain: 0.07, attack: 0.005, release: 1.2, wet: 0.7 });
        if (mood === "victory" && beat % 4 === 0) kick(t, 0.25);
      } else if (mood === "road") {
        if (beat % 2 === 0) tone(note([0, 2, 4, 2, 5, 4, 2, 1][(beat / 2) | 0] + (bar % 4 === 3 ? -1 : 0), 0), t, spb * 1.6, { type: "triangle", gain: 0.06, attack: 0.01, release: 0.6, wet: 0.5 });
        if (beat === 0 || beat === 8) noise(t, 0.08, { gain: 0.04, lp: 900, wet: 0.2 });
      } else if (mood === "tension") {
        if (beat === 0 && Math.random() < 0.7) tone(note(Math.random() < 0.5 ? 1 : 5, 1), t, spb * 6, { type: "sine", gain: 0.05, attack: 0.6, release: 2.5, wet: 0.9 });
        if (beat === 8 && bar % 2 === 1) noise(t, 1.6, { gain: 0.025, hp: 1500, wet: 0.6 });
        if (beat === 12 && Math.random() < 0.4) kick(t, 0.22);
      } else if (mood === "sorrow") {
        if (beat % 4 === 0) tone(note([4, 3, 2, 1, 0, 1, 2, -1][((bar * 4 + beat / 4) | 0) % 8], 1), t, spb * 3.6, { type: "sine", gain: 0.07, attack: 0.3, release: 1.5, wet: 0.8 });
      } else if (mood === "battle") {
        // 북: 기본 박 + 고조 주사위가 오를수록 층이 쌓임
        if (beat % 4 === 0) kick(t, 0.5);
        if (esc >= 1 && beat % 8 === 6) kick(t, 0.35);
        if (beat % 8 === 4) noise(t, 0.18, { gain: 0.12 + esc * 0.01, hp: 1800, wet: 0.25 });
        if (esc >= 2 && beat % 2 === 1) noise(t, 0.04, { gain: 0.03, hp: 8000, wet: 0.05 });
        // 베이스 오스티나토
        const bass = [0, 0, 3, 0, 5, 4, 3, 1];
        if (beat % 2 === 0) tone(note(bass[(beat / 2) | 0] - 7, -1), t, spb * 1.4, { type: "sawtooth", gain: 0.06, attack: 0.005, release: 0.2, filter: 500 + esc * 120, wet: 0.1 });
        // 아르페지오(고조 3+)
        if (esc >= 3) tone(note([0, 2, 4, 7, 4, 2][s % 6], 1), t, spb * 0.8, { type: "square", gain: 0.025 + esc * 0.003, attack: 0.003, release: 0.15, filter: 2400, wet: 0.3 });
        // 선율(고조 4+)
        if (esc >= 4 && beat % 4 === 0) tone(note([4, 5, 4, 2, 4, 7, 6, 4][(bar % 2) * 4 + beat / 4], 1), t, spb * 3.5, { type: "sawtooth", gain: 0.04, attack: 0.04, release: 0.4, filter: 1800, wet: 0.5, detune: 4 });
        // 절정(고조 6): 금관 같은 화음 강타
        if (esc >= 6 && beat === 0) [0, 2, 4].forEach(d => tone(note(d, 0), t, spb * 6, { type: "sawtooth", gain: 0.035, attack: 0.02, release: 0.8, filter: 2200, wet: 0.5 }));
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
      on = true; next = ctx.currentTime + 0.1; step = 0;
      clearInterval(timer); timer = setInterval(schedule, 60);
      fade(vol * 0.9, 2);
    },
    stop() { on = false; fade(0, 0.8); setTimeout(() => { if (!on) clearInterval(timer) }, 900) },
    set(m, e) {
      const nm = SCALES[m] ? m : "peace", ne = Math.max(0, Math.min(6, +e || 0));
      if (nm === mood && ne === esc) return;
      const change = nm !== mood; mood = nm; esc = ne;
      if (on && change && ctx) { fade(0.05, 0.6); setTimeout(() => { step = 0; next = ctx.currentTime + 0.05; fade(vol * 0.9, 1.6) }, 650) }
    },
    volume(v) { vol = v; if (on) fade(vol * 0.9, 0.2) },
    get on() { return on }, get mood() { return mood }, get esc() { return esc },
  };
}
export const MOOD_NAME = { peace: "평온", road: "여정", tension: "긴장", battle: "전투", victory: "승리", sorrow: "슬픔" };
