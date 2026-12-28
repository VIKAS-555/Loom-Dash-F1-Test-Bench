// Procedural Web Audio V6 Turbo-Hybrid Synth (zero external MP3s!) — turbo whistle, shift pops, curb rumble, gravel grit, scrub hiss & carbon wall thud
export const AUDIO_TUNING = {
  MASTER_VOL: 0.55, ENGINE_VOL: 0.14, TURBO_VOL: 0.042, CURB_VOL: 0.11,
  SCRUB_VOL: 0.15, GRAVEL_VOL: 0.12, WIND_VOL: 0.11,
};

export function createRRAudio() {
  const AT = AUDIO_TUNING;
  let ctx = null, master = null, enabled = false;
  let o1, o2, o3, turbo, ers, curbOsc, engFilt, engGain, turboGain, ersGain, curbGain, scrubGain, scrubFilt, windGain, lastGear = 1;

  const curve = (amt) => {
    const n = 512, c = new Float32Array(n);
    for (let i = 0; i < n; i++) { const x = (i * 2) / n - 1; c[i] = ((3 + amt) * x * 20 * (Math.PI / 180)) / (Math.PI + amt * Math.abs(x)); }
    return c;
  };
  const noise = (ac) => {
    const buf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate), d = buf.getChannelData(0);
    let b = 0; for (let i = 0; i < d.length; i++) { b = 0.94 * b + (Math.random() * 2 - 1) * 0.24; d[i] = b * 2.1; }
    const s = ac.createBufferSource(); s.buffer = buf; s.loop = true; return s;
  };

  function init() {
    if (ctx) return;
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    ctx = new AC(); master = ctx.createGain(); master.gain.value = 0; master.connect(ctx.destination);
    const shaper = ctx.createWaveShaper(); shaper.curve = curve(28);
    engFilt = ctx.createBiquadFilter(); engFilt.type = "bandpass"; engFilt.Q.value = 2.0; engFilt.frequency.value = 500;
    engGain = ctx.createGain(); engGain.gain.value = AT.ENGINE_VOL;
    o1 = ctx.createOscillator(); o1.type = "sawtooth";
    o2 = ctx.createOscillator(); o2.type = "sawtooth";
    o3 = ctx.createOscillator(); o3.type = "triangle";
    const g1 = ctx.createGain(), g2 = ctx.createGain(), g3 = ctx.createGain();
    g1.gain.value = 0.46; g2.gain.value = 0.26; g3.gain.value = 0.30;
    o1.connect(g1).connect(shaper); o2.connect(g2).connect(shaper); o3.connect(g3).connect(shaper);
    shaper.connect(engFilt).connect(engGain).connect(master);

    turbo = ctx.createOscillator(); turbo.type = "sine"; turbo.frequency.value = 2400;
    turboGain = ctx.createGain(); turboGain.gain.value = 0;
    turbo.connect(turboGain).connect(master);

    ers = ctx.createOscillator(); ers.type = "sine"; ers.frequency.value = 1800;
    ersGain = ctx.createGain(); ersGain.gain.value = 0;
    ers.connect(ersGain).connect(master);

    // Serrated low-freq curb rumble oscillator
    curbOsc = ctx.createOscillator(); curbOsc.type = "square"; curbOsc.frequency.value = 42;
    const curbF = ctx.createBiquadFilter(); curbF.type = "lowpass"; curbF.frequency.value = 160;
    curbGain = ctx.createGain(); curbGain.gain.value = 0;
    curbOsc.connect(curbF).connect(curbGain).connect(master);

    const n1 = noise(ctx);
    scrubFilt = ctx.createBiquadFilter(); scrubFilt.type = "highpass"; scrubFilt.Q.value = 1.4; scrubFilt.frequency.value = 1100;
    scrubGain = ctx.createGain(); scrubGain.gain.value = 0;
    n1.connect(scrubFilt).connect(scrubGain).connect(master);

    const n2 = noise(ctx);
    const wf = ctx.createBiquadFilter(); wf.type = "lowpass"; wf.frequency.value = 380;
    windGain = ctx.createGain(); windGain.gain.value = 0;
    n2.connect(wf).connect(windGain).connect(master);
    o1.start(); o2.start(); o3.start(); turbo.start(); ers.start(); curbOsc.start(); n1.start(); n2.start();
  }

  function shiftCrack(up) {
    if (!ctx || !enabled) return;
    const now = ctx.currentTime;
    engGain.gain.cancelScheduledValues(now);
    engGain.gain.setValueAtTime(up ? 0.022 : 0.24, now);
    engGain.gain.exponentialRampToValueAtTime(AT.ENGINE_VOL, now + (up ? 0.075 : 0.11));
  }

  function impactThud(intensity = 0.5) {
    if (!ctx || !enabled) return;
    const now = ctx.currentTime, amp = Math.min(0.45, 0.14 + intensity * 0.28);
    const th = ctx.createOscillator(), tg = ctx.createGain();
    th.type = "sine"; th.frequency.setValueAtTime(102, now); th.frequency.exponentialRampToValueAtTime(32, now + 0.14);
    tg.gain.setValueAtTime(amp, now); tg.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    th.connect(tg).connect(master); th.start(now); th.stop(now + 0.19);
  }

  function setEnabled(on) {
    init(); if (!ctx) return false;
    if (ctx.state === "suspended") ctx.resume();
    enabled = on; master.gain.setTargetAtTime(on ? AT.MASTER_VOL : 0, ctx.currentTime, 0.08);
    return enabled;
  }

  function update(rpm, gear, thr, brk, ersOn, slip, speedKph, onKerb, surfZone = 0, wallScrape = 0) {
    if (!ctx || !enabled) return;
    const now = ctx.currentTime;
    if (gear !== lastGear) { shiftCrack(gear > lastGear); lastGear = gear; }
    const f0 = Math.max(92, (rpm / 60) * 3.0);
    o1.frequency.setTargetAtTime(f0, now, 0.03);
    o2.frequency.setTargetAtTime(f0 * 1.5, now, 0.03);
    o3.frequency.setTargetAtTime(f0 * 2.0, now, 0.03);
    engFilt.frequency.setTargetAtTime(280 + (rpm / 14000) * 2100 + thr * 420, now, 0.04);
    engGain.gain.setTargetAtTime(0.055 + thr * 0.11 + brk * 0.04, now, 0.05);
    turbo.frequency.setTargetAtTime(1900 + (rpm / 14000) * 4200 + thr * 1200, now, 0.05);
    turboGain.gain.setTargetAtTime(thr * AT.TURBO_VOL * Math.min(1, rpm / 9500), now, 0.06);
    ers.frequency.setTargetAtTime(1500 + (speedKph / 350) * 3200, now, 0.05);
    ersGain.gain.setTargetAtTime(ersOn ? 0.042 : (brk > 0.2 ? 0.022 : 0.006), now, 0.06);
    curbOsc.frequency.setTargetAtTime(36 + (speedKph / 250) * 28, now, 0.03);
    curbGain.gain.setTargetAtTime(onKerb && speedKph > 12 ? AT.CURB_VOL : 0, now, 0.03);
    const grav = surfZone === 4 ? AT.GRAVEL_VOL : (surfZone === 3 ? 0.04 : 0);
    scrubFilt.type = wallScrape > 0.1 ? "bandpass" : (surfZone === 4 ? "lowpass" : "highpass");
    scrubFilt.frequency.setTargetAtTime(wallScrape > 0.1 ? 1450 : (surfZone === 4 ? 320 : 1250 + slip * 400), now, 0.04);
    scrubGain.gain.setTargetAtTime(Math.min(0.24, slip * AT.SCRUB_VOL + grav + wallScrape * 0.12), now, 0.04);
    windGain.gain.setTargetAtTime(Math.min(AT.WIND_VOL, (speedKph / 340) * AT.WIND_VOL), now, 0.08);
  }

  return { setEnabled, update, impactThud, dispose: () => { if (ctx) ctx.close(); } };
}
