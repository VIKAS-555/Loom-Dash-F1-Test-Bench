// High-contrast Motorsport PBR Material Lab: crisp diagonal twill carbon, satin-gloss graphite bodywork + sharp gold/white livery stripes, smooth slick rubber, sharp 1024px curved PIRELLI P ZERO sidewalls & contact AO (<= 220 lines)
export function createCarPBR(THREE) {
  const rnd = (s) => () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
  const finish = (c, srgb, rep, aniso = 8) => {
    const t = new THREE.CanvasTexture(c); t.anisotropy = aniso;
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); }
    return t;
  };
  const mkPair = (w, h, fn, rep) => {
    const cA = document.createElement("canvas"), cB = document.createElement("canvas"), cR = document.createElement("canvas");
    [cA, cB, cR].forEach((c) => { c.width = w; c.height = h; });
    fn(cA.getContext("2d"), cB.getContext("2d"), cR.getContext("2d"), w, h);
    return { map: finish(cA, true, rep), bumpMap: finish(cB, false, rep), roughnessMap: finish(cR, false, rep) };
  };

  // 1) Crisp 2x2 Diagonal Twill Carbon Fiber (floor edges, diffuser, front wing, rear wing endplates)
  const twill = mkPair(256, 256, (a, b, r, w, h) => {
    a.fillStyle = "#0b0d11"; a.fillRect(0, 0, w, h);
    b.fillStyle = "#525252"; b.fillRect(0, 0, w, h);
    r.fillStyle = "#6c6c6c"; r.fillRect(0, 0, w, h);
    const s = 8;
    for (let y = 0; y < h; y += s) for (let x = 0; x < w; x += s) {
      const ph = ((x / s) + (y / s)) % 4, hi = ph < 2;
      const gr = a.createLinearGradient(x, y, hi ? x + s : x, hi ? y : y + s);
      if (hi) { gr.addColorStop(0, "#151920"); gr.addColorStop(0.5, "#3b424f"); gr.addColorStop(1, "#161a22"); }
      else { gr.addColorStop(0, "#0a0c10"); gr.addColorStop(0.5, "#1f242d"); gr.addColorStop(1, "#0c0e13"); }
      a.fillStyle = gr; a.fillRect(x, y, s - 0.5, s - 0.5);
      b.fillStyle = hi ? "#dcdcdc" : "#5a5a5a"; b.fillRect(x + 0.5, y + 0.5, s - 1, s - 1);
      r.fillStyle = hi ? "#303030" : "#8a8a8a"; r.fillRect(x, y, s, s);
    }
  }, [10, 10]);

  // 2) Subtle Fine Diagonal Carbon Weave for lower sidepods & wing endplates (no loud big checkerboard!)
  const spread = mkPair(256, 256, (a, b, r, w, h) => {
    a.fillStyle = "#0c0e12"; a.fillRect(0, 0, w, h);
    b.fillStyle = "#565656"; b.fillRect(0, 0, w, h);
    r.fillStyle = "#606060"; r.fillRect(0, 0, w, h);
    const s = 16;
    for (let y = 0; y < h; y += s) for (let x = 0; x < w; x += s) {
      const hi = (((x / s) + (y / s)) % 4) < 2;
      const gr = a.createLinearGradient(x, y, hi ? x + s : x, hi ? y : y + s);
      if (hi) { gr.addColorStop(0, "#14181f"); gr.addColorStop(0.5, "#2f3642"); gr.addColorStop(1, "#14181f"); }
      else { gr.addColorStop(0, "#090b0e"); gr.addColorStop(0.5, "#1a1f27"); gr.addColorStop(1, "#090b0e"); }
      a.fillStyle = gr; a.fillRect(x, y, s - 0.5, s - 0.5);
      b.fillStyle = hi ? "#c8c8c8" : "#525252"; b.fillRect(x + 1, y + 1, s - 2, s - 2);
      r.fillStyle = hi ? "#2e2e2e" : "#828282"; r.fillRect(x, y, s, s);
    }
  }, [7, 4]);

  // 3) Smooth Satin-Matte Racing Slick Rubber (subtle rubber sheen & circumferential scrub lines — ZERO blocky noise!)
  const tire = mkPair(512, 256, (a, b, r, w, h) => {
    const rr = rnd(212);
    const gr = a.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, "#17191d"); gr.addColorStop(0.18, "#22252b"); gr.addColorStop(0.5, "#1f2228");
    gr.addColorStop(0.82, "#22252b"); gr.addColorStop(1, "#17191d");
    a.fillStyle = gr; a.fillRect(0, 0, w, h);
    b.fillStyle = "#808080"; b.fillRect(0, 0, w, h);
    r.fillStyle = "#a8a8a8"; r.fillRect(0, 0, w, h);
    // Subtle circumferential tire wear bands & satin sheen across crown
    for (let i = 0; i < 160; i++) {
      const y = rr() * h, al = 0.04 + rr() * 0.07;
      a.fillStyle = rr() > 0.45 ? `rgba(54,58,66,${al})` : `rgba(12,13,16,${al})`;
      a.fillRect(0, y, w, 1 + rr() * 3.5);
      r.fillStyle = rr() > 0.5 ? "rgba(130,130,130,0.22)" : "rgba(195,195,195,0.20)";
      r.fillRect(0, y, w, 1 + rr() * 3);
    }
    // Delicate ultra-fine micro grain (never coarse speckles)
    for (let i = 0; i < 3600; i++) {
      const x = rr() * w, y = rr() * h, v = 24 + Math.floor(rr() * 18);
      a.fillStyle = `rgba(${v},${v},${v + 2},0.16)`; a.fillRect(x, y, 1.5, 1);
      b.fillStyle = rr() > 0.5 ? "rgba(148,148,148,0.18)" : "rgba(112,112,112,0.18)"; b.fillRect(x, y, 1.5, 1);
    }
    // Crisp subtle mold seam lines
    [52, 128, 204].forEach((y) => {
      a.fillStyle = "rgba(8,9,11,0.38)"; a.fillRect(0, y, w, 1.5);
      b.fillStyle = "#4a4a4a"; b.fillRect(0, y, w, 1.5);
    });
  }, [2, 1]);

  // 4) High-Contrast Motorsport Clearcoat Bodywork (deep obsidian-graphite carbon + sharp electric-gold & white panel accents)
  const paint = mkPair(512, 512, (a, b, r, w, h) => {
    a.fillStyle = "#161b24"; a.fillRect(0, 0, w, h);
    b.fillStyle = "#808080"; b.fillRect(0, 0, w, h);
    r.fillStyle = "#2b2b2b"; r.fillRect(0, 0, w, h);
    // Subtle deep metallic weave undertone beneath clearcoat
    const s = 8;
    for (let y = 0; y < h; y += s) for (let x = 0; x < w; x += s) {
      const hi = (((x / s) + (y / s)) % 4) < 2;
      a.fillStyle = hi ? "rgba(44,52,66,0.38)" : "rgba(10,13,18,0.34)"; a.fillRect(x, y, s - 0.5, s - 0.5);
      b.fillStyle = hi ? "#949494" : "#707070"; b.fillRect(x, y, s - 0.5, s - 0.5);
    }
    // Crisp sharp motorsport panel seams (zero muddy noise!)
    a.strokeStyle = "rgba(4,5,8,0.85)"; a.lineWidth = 2; b.strokeStyle = "#242424"; b.lineWidth = 2.4;
    [128, 256, 384].forEach((p) => {
      a.beginPath(); a.moveTo(0, p); a.lineTo(w, p); a.stroke();
      b.beginPath(); b.moveTo(0, p); b.lineTo(w, p); b.stroke();
    });
  }, [3, 3]);

  // 5) Sharp 1024px Curved PIRELLI P ZERO Sidewall (clean arc-rotated text — NEVER clipped, NEVER blurry!)
  const swA = document.createElement("canvas"), swB = document.createElement("canvas");
  swA.width = swB.width = 1024; swA.height = swB.height = 1024;
  const gS = swA.getContext("2d"), gSB = swB.getContext("2d");
  const cx = 512, cy = 512, rTxt = 394;
  gS.clearRect(0, 0, 1024, 1024); gSB.fillStyle = "#6c6c6c"; gSB.fillRect(0, 0, 1024, 1024);
  // Subtle dark rubber sidewall backing ring
  gS.strokeStyle = "#181a1f"; gS.lineWidth = 216; gS.beginPath(); gS.arc(cx, cy, 386, 0, Math.PI * 2); gS.stroke();
  // Crisp hard-compound white twin-arc sidewall stripes (leaving clean gaps for lettering)
  const drawArc = (c, rad, lw, col, a0, a1) => {
    c.strokeStyle = col; c.lineWidth = lw; c.lineCap = "round";
    c.beginPath(); c.arc(cx, cy, rad, a0, a1); c.stroke();
  };
  [[-0.86, -0.22], [0.22, 0.86], [2.28, 2.92], [-2.92, -2.28]].forEach(([a0, a1]) => {
    drawArc(gS, 424, 14, "#f4f6fa", a0, a1);
    drawArc(gSB, 424, 14, "#dcdcdc", a0, a1);
  });
  // Arc-curved letter renderer (readable upright along BOTH top and bottom arcs!)
  const drawArcText = (c, text, radius, centerAng, stepAng, bottom, col, font) => {
    c.save(); c.fillStyle = col; c.font = font; c.textAlign = "center"; c.textBaseline = "middle";
    const total = (text.length - 1) * stepAng;
    for (let i = 0; i < text.length; i++) {
      const a = bottom ? centerAng + total * 0.5 - i * stepAng : centerAng - total * 0.5 + i * stepAng;
      c.save();
      c.translate(cx + Math.cos(a) * radius, cy + Math.sin(a) * radius);
      c.rotate(bottom ? a - Math.PI / 2 : a + Math.PI / 2);
      c.fillText(text[i], 0, 0);
      c.restore();
    }
    c.restore();
  };
  const fBig = "900 72px 'Space Grotesk', sans-serif";
  drawArcText(gS, "PIRELLI", rTxt, -Math.PI / 2, 0.145, false, "#f8fafc", fBig);
  drawArcText(gSB, "PIRELLI", rTxt, -Math.PI / 2, 0.145, false, "#ffffff", fBig);
  drawArcText(gS, "P ZERO", rTxt, Math.PI / 2, 0.145, true, "#f8fafc", fBig);
  drawArcText(gSB, "P ZERO", rTxt, Math.PI / 2, 0.145, true, "#ffffff", fBig);
  // Subtle yellow Pirelli bracket bars beside top/bottom markings
  drawArc(gS, 386, 8, "#facc15", -0.05, 0.05);
  drawArc(gS, 386, 8, "#facc15", Math.PI - 0.05, Math.PI + 0.05);
  const swTex = { map: finish(swA, true, null, 8), bumpMap: finish(swB, false, null, 8) };

  // 6) Crisp Body Decal Stickers (`PROJECT 212` bright gold/white flank + red `E` fire badge)
  const decalFlank = finish(Object.assign(document.createElement("canvas"), { width: 512, height: 128 }), true, null, 8);
  const dfG = decalFlank.image.getContext("2d"); dfG.clearRect(0, 0, 512, 128);
  dfG.fillStyle = "#f4f6fa"; dfG.font = "900 62px 'Space Grotesk', sans-serif"; dfG.textAlign = "right"; dfG.textBaseline = "middle";
  dfG.fillText("PROJECT", 336, 66);
  dfG.fillStyle = "#facc15"; dfG.textAlign = "left"; dfG.fillText("212", 348, 66);
  decalFlank.needsUpdate = true;

  const decalE = finish(Object.assign(document.createElement("canvas"), { width: 128, height: 128 }), true, null, 4);
  const deG = decalE.image.getContext("2d"); deG.clearRect(0, 0, 128, 128);
  deG.strokeStyle = "#dc2626"; deG.lineWidth = 10; deG.fillStyle = "#f4f6fa";
  deG.beginPath(); deG.arc(64, 64, 48, 0, Math.PI * 2); deG.fill(); deG.stroke();
  deG.fillStyle = "#dc2626"; deG.font = "900 64px sans-serif"; deG.textAlign = "center"; deG.textBaseline = "middle";
  deG.fillText("E", 64, 68); decalE.needsUpdate = true;

  // 7) Deep Grounding Ambient Occlusion Contact Shadows (centered underbody floor + individual tire patches)
  const floorAO = finish(Object.assign(document.createElement("canvas"), { width: 256, height: 512 }), true, null, 4);
  const fG = floorAO.image.getContext("2d"); fG.clearRect(0, 0, 256, 512);
  fG.save(); fG.translate(128, 256); fG.scale(0.54, 1.0);
  const fg = fG.createRadialGradient(0, 0, 24, 0, 0, 236);
  fg.addColorStop(0, "rgba(4,5,8,0.94)"); fg.addColorStop(0.58, "rgba(4,5,8,0.74)"); fg.addColorStop(0.84, "rgba(4,5,8,0.22)"); fg.addColorStop(1, "rgba(4,5,8,0)");
  fG.fillStyle = fg; fG.fillRect(-240, -256, 480, 512); fG.restore();
  floorAO.needsUpdate = true;

  const tireAO = finish(Object.assign(document.createElement("canvas"), { width: 128, height: 192 }), true, null, 4);
  const tG = tireAO.image.getContext("2d"); tG.clearRect(0, 0, 128, 192);
  tG.save(); tG.translate(64, 96); tG.scale(0.76, 1.12);
  const tg = tG.createRadialGradient(0, 0, 10, 0, 0, 82);
  tg.addColorStop(0, "rgba(2,3,5,0.96)"); tg.addColorStop(0.54, "rgba(2,3,5,0.80)"); tg.addColorStop(0.84, "rgba(2,3,5,0.24)"); tg.addColorStop(1, "rgba(2,3,5,0)");
  tG.fillStyle = tg; tG.fillRect(-90, -90, 180, 180); tG.restore();
  tireAO.needsUpdate = true;

  return { twill, spread, tire, paint, swTex, decalFlank, decalE, floorAO, tireAO };
}
