// Co-registered porous "sponge-like" asphalt PBR + botanical spruce + SF-26 decals (<= 240 lines, zero DOM/UI)
export function createRRTex(THREE) {
  const mk = (w, h, fn, srgb = true, rep = null, aniso = 8) => {
    const c = document.createElement("canvas"); c.width = w; c.height = h;
    fn(c.getContext("2d"), w, h);
    const t = new THREE.CanvasTexture(c); t.anisotropy = aniso;
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); }
    return t;
  };
  const rnd = (s) => () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;

  // Seamless 512x512 co-registered porous open-graded asphalt (albedo + bump + roughness)
  const AW = 512, rA = rnd(4404);
  const cAlb = document.createElement("canvas"), cBmp = document.createElement("canvas"), cRgh = document.createElement("canvas");
  [cAlb, cBmp, cRgh].forEach((c) => { c.width = AW; c.height = AW; });
  const gA = cAlb.getContext("2d"), gB = cBmp.getContext("2d"), gR = cRgh.getContext("2d");
  gA.fillStyle = "#292624"; gA.fillRect(0, 0, AW, AW);
  gB.fillStyle = "#8a8a8a"; gB.fillRect(0, 0, AW, AW);
  gR.fillStyle = "#d4d4d4"; gR.fillRect(0, 0, AW, AW);

  const stamp = (g, x, y, rx, ry, rot, fill) => {
    for (const ox of [-AW, 0, AW]) for (const oy of [-AW, 0, AW]) {
      const px = x + ox, py = y + oy;
      if (px < -14 || px > AW + 14 || py < -14 || py > AW + 14) continue;
      g.save(); g.translate(px, py); g.rotate(rot); g.fillStyle = fill;
      g.beginPath(); g.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2); g.fill(); g.restore();
    }
  };
  // Subtle aggregate tonal patches for organic tarmac wear
  for (let i = 0; i < 65; i++) {
    const x = rA() * AW, y = rA() * AW, rad = 28 + rA() * 58, v = 30 + Math.floor(rA() * 20);
    const rg = gA.createRadialGradient(x, y, 2, x, y, rad);
    rg.addColorStop(0, `rgba(${v + 4},${v + 1},${v - 2},0.28)`); rg.addColorStop(1, "rgba(0,0,0,0)");
    gA.fillStyle = rg; gA.fillRect(0, 0, AW, AW);
  }
  // Raised mineral aggregate stones (quartz, basalt, granite chips)
  for (let i = 0; i < 11500; i++) {
    const x = rA() * AW, y = rA() * AW, rx = 1.1 + rA() * 2.9, ry = rx * (0.55 + rA() * 0.55), rot = rA() * Math.PI;
    const warm = rA() > 0.45 ? 5 : 0, l = 48 + Math.floor(rA() * 58);
    stamp(gA, x, y, rx, ry, rot, `rgb(${l + warm},${l + Math.floor(warm * 0.4)},${l - 3})`);
    const b = 152 + Math.floor(rA() * 98); stamp(gB, x, y, rx, ry, rot, `rgb(${b},${b},${b})`);
    const rr = 148 + Math.floor(rA() * 72); stamp(gR, x, y, rx, ry, rot, `rgb(${rr},${rr},${rr})`);
  }
  // Deep "sponge-like" air-void pores & recessed pits between stones (key realism!)
  for (let i = 0; i < 6800; i++) {
    const x = rA() * AW, y = rA() * AW, big = rA() > 0.88;
    const rx = big ? 2.4 + rA() * 2.6 : 0.9 + rA() * 1.9, ry = rx * (0.62 + rA() * 0.48), rot = rA() * Math.PI;
    const v = 4 + Math.floor(rA() * 14);
    stamp(gA, x, y, rx, ry, rot, `rgb(${v},${v},${v + 1})`);
    const b = 4 + Math.floor(rA() * 34); stamp(gB, x, y, rx * 1.05, ry * 1.05, rot, `rgb(${b},${b},${b})`);
    stamp(gR, x, y, rx, ry, rot, "rgb(252,252,252)");
  }
  // Subtle micro-rim highlight on bottom-right edge of large pits for crisp raking sun catch
  for (let i = 0; i < 1600; i++) {
    const x = rA() * AW, y = rA() * AW, rad = 1.2 + rA() * 2.2;
    stamp(gA, x + 1, y + 1, rad, rad * 0.6, rA() * Math.PI, "rgba(138,128,118,0.28)");
  }
  const wrapTex = (c, srgb) => {
    const t = new THREE.CanvasTexture(c); t.anisotropy = 8;
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(8, 620);
    return t;
  };
  const asphalt = wrapTex(cAlb, true), asphaltBump = wrapTex(cBmp, false), asphaltRough = wrapTex(cRgh, false);

  // Separate transparent racing-line & crisp white edge-boundary overlay (prevents line stretching)
  const roadMarks = mk(512, 256, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    const gl = g.createLinearGradient(0, 0, w, 0);
    gl.addColorStop(0.0, "rgba(10,9,8,0.34)"); gl.addColorStop(0.16, "rgba(0,0,0,0)");
    gl.addColorStop(0.32, "rgba(8,7,7,0.44)"); gl.addColorStop(0.42, "rgba(0,0,0,0)");
    gl.addColorStop(0.50, "rgba(6,6,6,0.48)"); gl.addColorStop(0.68, "rgba(8,7,7,0.42)");
    gl.addColorStop(0.84, "rgba(0,0,0,0)"); gl.addColorStop(1.0, "rgba(10,9,8,0.34)");
    g.fillStyle = gl; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 120; i++) {
      g.fillStyle = "rgba(8,8,10,0.08)"; g.fillRect(140 + Math.random() * 232, Math.random() * h, 2 + Math.random() * 5, 18 + Math.random() * 60);
    }
    g.fillStyle = "rgba(244,240,232,0.92)"; g.fillRect(14, 0, 10, h); g.fillRect(w - 24, 0, 10, h);
  }, true, [1, 160]);

  const grass = mk(256, 256, (g, w, h) => {
    const rr = rnd(91); g.fillStyle = "#24341e"; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 6500; i++) {
      const v = rr(), c = v > 0.7 ? "#3a4c28" : v > 0.35 ? "#28391f" : "#182414";
      g.fillStyle = c; g.fillRect(rr() * w, rr() * h, 2 + rr() * 2, 2 + rr() * 3);
    }
  }, true, [12, 260]);

  const curb = mk(128, 256, (g, w, h) => {
    ["#d81822", "#f4f2ee", "#f2ba10", "#f4f2ee"].forEach((c, i) => { g.fillStyle = c; g.fillRect(0, i * 64, w, 64); });
    for (let i = 0; i < 420; i++) { g.fillStyle = "rgba(18,16,15,0.18)"; g.fillRect(Math.random() * w, Math.random() * h, 3, 2); }
    g.fillStyle = "rgba(0,0,0,0.28)"; for (let y = 0; y < h; y += 16) g.fillRect(0, y, w, 2);
  }, true, [1, 190]);

  const carbon = mk(128, 128, (g, w, h) => {
    g.fillStyle = "#101216"; g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 8) for (let x = 0; x < w; x += 8) {
      const alt = (((x / 8) + (y / 8)) % 4) < 2;
      g.fillStyle = alt ? "#2c313a" : "#15181e"; g.fillRect(x, y, 7, 7);
      if (alt) { g.fillStyle = "rgba(255,255,255,0.06)"; g.fillRect(x, y, 7, 2); }
    }
  }, true, [10, 10]);

  const tireTread = mk(512, 256, (g, w, h) => {
    const rt = rnd(77); g.fillStyle = "#1e2024"; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 6500; i++) {
      const v = 22 + Math.floor(rt() * 34);
      g.fillStyle = `rgb(${v},${v},${v + 2})`; g.fillRect(rt() * w, rt() * h, 2 + rt() * 4, 2 + rt() * 3);
    }
    for (let i = 0; i < 180; i++) { g.fillStyle = "rgba(8,9,11,0.28)"; g.fillRect(0, rt() * h, w, 1); }
  }, true, [3, 1]);

  const sidewall = mk(512, 512, (g, w, h) => {
    const cx = 256, cy = 256; g.clearRect(0, 0, w, h);
    g.strokeStyle = "#14161a"; g.lineWidth = 108; g.beginPath(); g.arc(cx, cy, 192, 0, Math.PI * 2); g.stroke();
    // Signature 2026 Project 212 pure crisp WHITE Pirelli P ZERO + subtle barcode ticks
    g.strokeStyle = "#f2f5f8"; g.lineWidth = 5;
    [[-0.95, -0.45], [0.45, 0.95], [2.18, 2.68], [-2.68, -2.18]].forEach(([a0, a1]) => { g.beginPath(); g.arc(cx, cy, 206, a0, a1); g.stroke(); });
    g.fillStyle = "#f6f8fa"; g.font = "900 32px sans-serif"; g.textAlign = "center";
    g.fillText("PIRELLI", cx, cy - 172); g.fillText("P ZERO", cx, cy + 196);
    g.fillStyle = "#d8c458"; g.fillRect(cx + 186, cy - 16, 12, 32);
    g.fillStyle = "rgba(255,255,255,0.68)"; g.font = "700 12px monospace";
    g.fillText("FIA 305/720-18", cx, cy - 144);
  }, true);

  const brakeDisc = mk(256, 256, (g) => {
    const rg = g.createRadialGradient(128, 128, 36, 128, 128, 124);
    rg.addColorStop(0, "#17191e"); rg.addColorStop(0.5, "#3d424b"); rg.addColorStop(1, "#252830");
    g.fillStyle = rg; g.fillRect(0, 0, 256, 256);
    for (let r = 64; r <= 114; r += 10) for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2 + r * 0.045;
      g.fillStyle = "#060709"; g.beginPath(); g.arc(128 + Math.cos(a) * r, 128 + Math.sin(a) * r, 1.9, 0, Math.PI * 2); g.fill();
    }
  }, true);

  // Botanical multi-bough Norway spruce / pine (384x512) with needle strokes & warm sunset rim
  const pineTree = mk(384, 512, (g, w, h) => {
    const rr = rnd(2026); g.clearRect(0, 0, w, h);
    g.fillStyle = "#241912"; g.beginPath();
    g.moveTo(w * 0.488, h * 0.14); g.lineTo(w * 0.512, h * 0.14);
    g.lineTo(w * 0.535, h * 0.99); g.lineTo(w * 0.465, h * 0.99); g.closePath(); g.fill();
    const layers = 26;
    for (let li = 0; li < layers; li++) {
      const p = li / (layers - 1), y = h * (0.045 + p * 0.785);
      const span = (16 + Math.pow(p, 0.88) * w * 0.455) * (0.76 + rr() * 0.34);
      const boughs = 5 + Math.floor(p * 6);
      for (let bi = 0; bi < boughs; bi++) {
        const sgn = bi === 0 ? 0 : (bi % 2 === 0 ? 1 : -1);
        const reach = sgn === 0 ? span * 0.18 : span * (0.48 + rr() * 0.52);
        const tx = w * 0.5 + sgn * reach, ty = y + (sgn === 0 ? 0 : reach * 0.24 + (rr() - 0.35) * 14);
        // Main dark woody twig + drooping needle tufts
        g.strokeStyle = "#162013"; g.lineWidth = 3.2;
        g.beginPath(); g.moveTo(w * 0.5, y - 4); g.quadraticCurveTo(w * 0.5 + sgn * reach * 0.55, y + 6, tx, ty); g.stroke();
        const tufts = 14 + Math.floor(reach * 0.22);
        for (let t = 0; t < tufts; t++) {
          const u = t / tufts, bx = w * 0.5 + sgn * reach * u, by = y + u * (ty - y) + Math.sin(u * Math.PI) * 5;
          const lit = (sgn > 0 ? 0.58 : 0.12) + (1 - p) * 0.28 + rr() * 0.25;
          g.strokeStyle = lit > 0.78 ? "#4e5f34" : lit > 0.56 ? "#2f4324" : lit > 0.34 ? "#1d3019" : "#0e190d";
          g.lineWidth = 2.0 + rr() * 1.4;
          for (let n = 0; n < 4; n++) {
            const ang = (sgn || 1) * (0.2 + rr() * 1.15) + (rr() - 0.5) * 0.9;
            const len = 7 + rr() * 13 * (0.7 + 0.3 * p);
            g.beginPath(); g.moveTo(bx, by); g.lineTo(bx + Math.cos(ang) * len, by + Math.abs(Math.sin(ang)) * len + 2); g.stroke();
          }
        }
      }
    }
  }, true, null, 8);

  const sfSidepod = mk(1024, 384, (g, w) => {
    g.clearRect(0, 0, w, 384);
    g.fillStyle = "#008c45"; g.fillRect(28, 304, w - 56, 12); g.fillStyle = "#f4f5f7"; g.fillRect(28, 316, w - 56, 12); g.fillStyle = "#cd212a"; g.fillRect(28, 328, w - 56, 12);
    g.fillStyle = "#f8d000"; g.beginPath(); g.moveTo(82, 70); g.lineTo(142, 70); g.lineTo(142, 130); g.lineTo(112, 160); g.lineTo(82, 130); g.closePath(); g.fill();
    g.fillStyle = "#fff"; g.font = "900 32px sans-serif"; g.textAlign = "left"; g.fillText("PERONI 0.0%", 174, 108);
    g.fillStyle = "#0064b4"; g.beginPath(); g.arc(880, 104, 42, 0, Math.PI * 2); g.fill();
    g.fillStyle = "#fff"; g.font = "italic 900 44px sans-serif"; g.textAlign = "center"; g.fillText("hp", 880, 120);
    g.font = "italic 900 112px 'Space Grotesk', sans-serif"; g.fillText("CEVA", 512, 224);
    g.fillStyle = "#ff2430"; g.fillRect(256, 258, 512, 10); g.fillStyle = "#f8f9fc"; g.font = "800 28px sans-serif"; g.fillText("LOGISTICS", 512, 290);
  }, true);
  const sfCover = mk(1024, 384, (g, w) => {
    g.clearRect(0, 0, w, 384);
    g.fillStyle = "#0064b4"; g.beginPath(); g.arc(246, 168, 86, 0, Math.PI * 2); g.fill();
    g.fillStyle = "#fff"; g.font = "italic 900 92px sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("hp", 246, 178);
    g.fillStyle = "#d91620"; g.beginPath(); g.arc(492, 168, 34, 0, Math.PI * 2); g.fill();
    g.fillStyle = "#fff"; g.font = "900 30px sans-serif"; g.textAlign = "left"; g.fillText("UniCredit", 542, 178);
    g.strokeStyle = "#16181f"; g.lineWidth = 14; g.font = "italic 900 132px 'Space Grotesk', sans-serif"; g.textAlign = "center";
    g.strokeText("44", 860, 198); g.fillText("44", 860, 198);
  }, true);
  const rwIBM = mk(512, 160, (g, w, h) => {
    g.fillStyle = "#12151a"; g.fillRect(0, 0, w, h);
    g.fillStyle = "#d0c83a"; g.font = "900 68px 'Space Grotesk', sans-serif"; g.textAlign = "center"; g.textBaseline = "middle";
    g.fillText("PROJECT", 184, 82); g.fillStyle = "#f4f6fa"; g.font = "900 60px monospace"; g.fillText("212", 426, 82);
  }, true);
  const shellLogo = mk(256, 256, (g) => {
    g.clearRect(0, 0, 256, 256); g.fillStyle = "#f4f6fa"; g.font = "900 44px 'Space Grotesk', sans-serif";
    g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("P212", 128, 128);
  }, true);
  const sponsor = mk(2048, 128, (g, w, h) => {
    [["#f6c600","#d40511","PIRELLI"],["#0d5c3a","#fff","aramco"],["#f6c600","#d40511","PIRELLI"],["#0c3b2e","#f4c842","ROLEX"],
     ["#0b1f54","#fff","MSC"],["#f6c600","#d40511","PIRELLI"],["#0a2b4c","#fff","CRYPTO.COM"],["#0f5a38","#f6c600","HEINEKEN"]].forEach(([bg, fg, tx], i) => {
      const bw = w / 8; g.fillStyle = bg; g.fillRect(i * bw, 0, bw, h);
      if (tx === "PIRELLI") {
        g.fillStyle = "#d40511"; g.fillRect(i * bw + 18, 22, bw - 36, 12);
        g.fillStyle = "#d40511"; g.font = "900 44px 'Space Grotesk', sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(tx, i * bw + bw / 2, h / 2 + 12);
      } else {
        g.fillStyle = fg; g.font = "900 40px 'Space Grotesk', sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(tx, i * bw + bw / 2, h / 2 + 2);
      }
    });
  }, true, [18, 1]);
  const fenceMesh = mk(256, 256, (g, w, h) => {
    g.clearRect(0, 0, w, h); g.strokeStyle = "rgba(48,54,62,0.58)"; g.lineWidth = 2.0;
    for (let i = -256; i < 512; i += 32) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + 256, 256); g.stroke(); g.beginPath(); g.moveTo(i, 256); g.lineTo(i + 256, 0); g.stroke(); }
    g.fillStyle = "#2d323a"; g.fillRect(0, 0, 14, h); g.fillStyle = "#48505c"; g.fillRect(0, 10, w, 6); g.fillRect(0, h - 14, w, 6);
  }, true, [180, 1]);
  const ao = mk(256, 256, (g) => {
    const gr = g.createRadialGradient(128, 128, 16, 128, 128, 128);
    gr.addColorStop(0, "rgba(8,8,10,0.78)"); gr.addColorStop(0.55, "rgba(8,8,10,0.32)"); gr.addColorStop(1, "rgba(8,8,10,0)");
    g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
  }, true);
  const steerLCD = mk(256, 128, (g) => {
    g.fillStyle = "#070b10"; g.fillRect(0, 0, 256, 128);
    ["#10e880","#10e880","#10e880","#f7c600","#f7c600","#ff2233","#ff2233","#3b82f6"].forEach((c, i) => { g.fillStyle = c; g.fillRect(22 + i * 27, 8, 20, 10); });
    g.fillStyle = "#f8fafc"; g.font = "900 66px monospace"; g.textAlign = "center"; g.fillText("1", 128, 86);
    g.fillStyle = "#10e880"; g.font = "700 16px monospace"; g.textAlign = "left"; g.fillText("ERS", 14, 114);
    g.fillStyle = "#f7c600"; g.textAlign = "right"; g.fillText("RACE", 242, 114);
  }, true);
  const helmTex = mk(512, 256, (g) => {
    g.fillStyle = "#f2d614"; g.fillRect(0, 0, 512, 256); g.fillStyle = "#d60e19"; g.fillRect(0, 148, 512, 34);
    g.fillStyle = "#f4f6fa"; g.fillRect(0, 134, 512, 14); g.fillStyle = "#12161e"; g.fillRect(0, 224, 512, 32);
    g.fillStyle = "#0f1116"; g.font = "900 44px sans-serif"; g.textAlign = "center"; g.fillText("44", 128, 122); g.fillText("44", 384, 122);
  }, true);
  const board = (txt) => mk(256, 192, (g) => {
    g.fillStyle = "#f5f5f7"; g.fillRect(0, 0, 256, 192); g.strokeStyle = "#111"; g.lineWidth = 10; g.strokeRect(5, 5, 246, 182);
    g.fillStyle = "#111"; g.font = "900 96px sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(txt, 128, 102);
  }, true);
  // Seamless painted engine-cover canopy livery (U = wrap around ring from right/0 -> top/0.25 -> left/0.5 -> bottom/0.75, V = Z)
  const sfEngine = mk(512, 512, (g, w, h) => {
    g.fillStyle = "#cdc23e"; g.fillRect(0, 0, w, h);
    // Clean seamless Project 212 yellow canopy + exposed dark carbon lower engine skirt
    g.fillStyle = "#14171c"; g.fillRect(0, h * 0.72, w, h * 0.28);
  }, true);
  return { asphalt, asphaltBump, asphaltRough, roadMarks, grass, curb, carbon, tireTread, sidewall, brakeDisc, sfSidepod, sfCover, sfEngine, rwIBM, shellLogo, sponsor, fenceMesh, pineTree, ao, steerLCD, helmTex, b150: board("150"), b100: board("100"), b50: board("50") };
}
