// Compact authentic F1 butterfly carbon steering wheel — matte twill, Alcantara grips, sculpted 9-and-3 gloves, recessed dials & 1:1 OLED
import { attachWheelGloves } from "./rr-gloves.js";
export function createSteeringWheel(THREE, T) {
  const g = new THREE.Group();
  g.position.set(0, 0.432, 0.720);
  g.rotation.x = 0.20;
  g.scale.setScalar(0.84); // authentic compact F1 wheel proportions

  const mkTex = (w, h, fn) => {
    const c = document.createElement("canvas"); c.width = w; c.height = h;
    fn(c.getContext("2d"), w, h);
    const t = new THREE.CanvasTexture(c); t.anisotropy = 4; t.colorSpace = THREE.SRGBColorSpace;
    return t;
  };

  // High-frequency matte 2x2 carbon-twill faceplate with subtle crisp silkscreen labels
  const faceTex = mkTex(512, 320, (c, w, h) => {
    c.fillStyle = "#12151a"; c.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 6) for (let x = 0; x < w; x += 6) {
      c.fillStyle = (((x / 6) + (y / 6)) % 4) < 2 ? "#21262e" : "#111419"; c.fillRect(x, y, 5, 5);
    }
    c.fillStyle = "rgba(220,226,236,0.58)"; c.font = "700 10px monospace"; c.textAlign = "center";
    c.fillText("STATUS LEDS", w / 2, 26);
    c.fillText("DIFF", 182, 266); c.fillText("STRAT", 256, 266); c.fillText("BBAL", 330, 266);
    c.fillStyle = "rgba(240,244,248,0.40)"; c.font = "700 9px monospace";
    c.fillText("SL7", 122, 168); c.fillText("SL8", 390, 168);
  });

  // High-roughness matte dark Alcantara / micro-suede grip texture with subtle stitching
  const suedeTex = mkTex(128, 128, (c, w, h) => {
    c.fillStyle = "#15171b"; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 2400; i++) {
      const v = 16 + Math.floor(Math.random() * 16);
      c.fillStyle = `rgb(${v},${v},${v + 2})`; c.fillRect(Math.random() * w, Math.random() * h, 2, 2);
    }
    c.strokeStyle = "rgba(180,185,195,0.22)"; c.setLineDash([4, 4]); c.lineWidth = 1.5;
    c.beginPath(); c.moveTo(w * 0.5, 0); c.lineTo(w * 0.5, h); c.stroke();
  });

  const carbonMat = new THREE.MeshPhysicalMaterial({ map: T.carbon, roughness: 0.30, metalness: 0.32, clearcoat: 0.65, clearcoatRoughness: 0.22, envMapIntensity: 1.5 });
  const faceMat = new THREE.MeshPhysicalMaterial({ map: faceTex, roughness: 0.34, metalness: 0.20, clearcoat: 0.52, clearcoatRoughness: 0.26, envMapIntensity: 1.35 });
  const suedeMat = new THREE.MeshStandardMaterial({ map: suedeTex, roughness: 0.96, metalness: 0.0 });
  const metal = new THREE.MeshStandardMaterial({ color: 0x262b34, metalness: 0.92, roughness: 0.26, envMapIntensity: 1.6 });
  const brushed = new THREE.MeshStandardMaterial({ color: 0x9aa4b2, metalness: 0.96, roughness: 0.22, envMapIntensity: 1.8 });

  // Smooth Bezier-contoured F1 butterfly wheel chassis with rounded bevels & deep ergonomic thumb cutouts
  const sh = new THREE.Shape();
  sh.moveTo(-0.088, 0.064);
  sh.bezierCurveTo(-0.035, 0.074, 0.035, 0.074, 0.088, 0.064);
  sh.bezierCurveTo(0.118, 0.060, 0.138, 0.048, 0.142, 0.022);
  sh.bezierCurveTo(0.146, -0.006, 0.140, -0.042, 0.124, -0.060);
  sh.bezierCurveTo(0.106, -0.074, 0.084, -0.070, 0.068, -0.062);
  sh.bezierCurveTo(0.044, -0.056, 0.020, -0.068, 0.0, -0.068);
  sh.bezierCurveTo(-0.020, -0.068, -0.044, -0.056, -0.068, -0.062);
  sh.bezierCurveTo(-0.084, -0.070, -0.106, -0.074, -0.124, -0.060);
  sh.bezierCurveTo(-0.140, -0.042, -0.146, -0.006, -0.142, 0.022);
  sh.bezierCurveTo(-0.138, 0.048, -0.118, 0.060, -0.088, 0.064);
  sh.closePath();
  for (const s of [-1, 1]) {
    const hole = new THREE.Path();
    hole.moveTo(s * 0.086, 0.032);
    hole.quadraticCurveTo(s * 0.112, 0.036, s * 0.116, 0.016);
    hole.quadraticCurveTo(s * 0.116, -0.002, s * 0.092, -0.002);
    hole.quadraticCurveTo(s * 0.084, 0.006, s * 0.086, 0.032);
    sh.holes.push(hole);
  }
  const pg = new THREE.ExtrudeGeometry(sh, { depth: 0.016, bevelEnabled: true, bevelThickness: 0.0035, bevelSize: 0.003, bevelSegments: 4, curveSegments: 20 });
  pg.center();
  const bodyMesh = new THREE.Mesh(pg, carbonMat); bodyMesh.castShadow = true; bodyMesh.receiveShadow = true; g.add(bodyMesh);

  // Center carbon faceplate facing driver (-Z)
  const cp = new THREE.Mesh(new THREE.PlaneGeometry(0.172, 0.116), faceMat);
  cp.position.set(0, -0.002, -0.0108); cp.rotation.y = Math.PI; cp.receiveShadow = true; g.add(cp);
  const wheelGloves = attachWheelGloves(THREE, g);

  // Sculpted Alcantara grips + brushed anodized paddle shifters + empty wrist sockets for API compat
  const wristSockets = [];
  for (const s of [1, -1]) {
    const gc = new THREE.CatmullRomCurve3([
      [s * 0.120, 0.040, 0.002], [s * 0.136, -0.004, 0.010], [s * 0.124, -0.054, 0.004],
    ].map((p) => new THREE.Vector3(...p)));
    g.add(new THREE.Mesh(new THREE.TubeGeometry(gc, 14, 0.0165, 12, false), suedeMat));
    const pd = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.020, 0.004), brushed);
    pd.position.set(s * 0.098, 0.002, 0.020); g.add(pd);
    const sock = new THREE.Object3D(); sock.position.set(s * 0.130, -0.004, 0.002); g.add(sock); wristSockets.push(sock);
  }

  // Vivid saturated emissive F1 shift LEDs (toneMapped: false!) set inside dark matte black bezels
  const bezelMat = new THREE.MeshStandardMaterial({ color: 0x090b0f, roughness: 0.85, metalness: 0.15 });
  const hood = new THREE.Mesh(new THREE.BoxGeometry(0.120, 0.074, 0.007), bezelMat);
  hood.position.set(0, 0.020, -0.0092); g.add(hood);
  const shiftLeds = [];
  for (let i = 0; i < 9; i++) {
    const lx = 0.034 - i * 0.0085;
    const hex = i < 4 ? 0x00ff33 : (i < 7 ? 0xff1a00 : 0x0077ff);
    const bz = new THREE.Mesh(new THREE.CylinderGeometry(0.0034, 0.0036, 0.0028, 12), bezelMat);
    bz.rotation.x = Math.PI / 2; bz.position.set(lx, 0.052, -0.0124); g.add(bz);
    const lm = new THREE.MeshStandardMaterial({ color: 0x0b0e12, emissive: 0x000000, emissiveIntensity: 0, roughness: 0.18, toneMapped: false });
    const ld = new THREE.Mesh(new THREE.SphereGeometry(0.0023, 10, 8), lm);
    ld.position.set(lx, 0.052, -0.0138); g.add(ld);
    shiftLeds.push({ mat: lm, hex });
  }

  // Small, authentic matte-anodized labeled buttons clustered symmetrically on left & right wings
  const addBtn = (x, y, hex, lbl, r = 0.0062) => {
    const bz = new THREE.Mesh(new THREE.CylinderGeometry(r + 0.0014, r + 0.0018, 0.0036, 12), metal);
    bz.rotation.x = Math.PI / 2; bz.position.set(x, y, -0.0114); g.add(bz);
    const bt = mkTex(64, 64, (c) => {
      c.fillStyle = "#16191f"; c.fillRect(0, 0, 64, 64);
      c.strokeStyle = hex; c.lineWidth = 5; c.beginPath(); c.arc(32, 32, 26, 0, Math.PI * 2); c.stroke();
      c.fillStyle = "#f2f5f8"; c.font = "800 18px monospace"; c.textAlign = "center"; c.textBaseline = "middle";
      c.fillText(lbl, 32, 33);
    });
    const bm = new THREE.MeshStandardMaterial({ map: bt, roughness: 0.48, emissive: hex, emissiveIntensity: 0.08 });
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.0046, 12), bm);
    mesh.rotation.x = Math.PI / 2; mesh.position.set(x, y, -0.0124); g.add(mesh);
    return bm;
  };
  // Left cluster (+X = driver LEFT)
  addBtn(0.094, 0.044, 0x22c55e, "N", 0.0066);
  const btnOV = addBtn(0.074, 0.046, 0xdc2626, "OV", 0.0062);
  addBtn(0.078, 0.022, 0xe2e8f0, "TK", 0.0058);
  const btnDRS = addBtn(0.076, -0.006, 0x3b82f6, "DR", 0.0058);
  addBtn(0.074, -0.032, 0xf59e0b, "BG", 0.0056);
  // Right cluster (-X = driver RIGHT)
  addBtn(-0.074, 0.046, 0xeab308, "+", 0.0062);
  addBtn(-0.094, 0.044, 0xdc2626, "P", 0.0066);
  addBtn(-0.078, 0.022, 0xeab308, "-", 0.0058);
  addBtn(-0.076, -0.006, 0xe2e8f0, "RAD", 0.0058);
  addBtn(-0.074, -0.032, 0x64748b, "OK", 0.0056);

  // Small, realistic recessed rotary dials (NO oversized glowing cartoon rings!)
  const addDial = (x, y, capHex) => {
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.0108, 0.0114, 0.005, 16), metal);
    base.rotation.x = Math.PI / 2; base.position.set(x, y, -0.0116); g.add(base);
    const knurl = new THREE.Mesh(new THREE.CylinderGeometry(0.0078, 0.0084, 0.009, 12), new THREE.MeshStandardMaterial({ color: capHex, roughness: 0.42, metalness: 0.45 }));
    knurl.rotation.x = Math.PI / 2; knurl.position.set(x, y, -0.0138); g.add(knurl);
    const tick = new THREE.Mesh(new THREE.BoxGeometry(0.0018, 0.011, 0.0028), brushed);
    tick.position.set(x, y, -0.0185); g.add(tick);
  };
  addDial( 0.036, -0.040, 0x2563eb); // DIFF
  addDial( 0.000, -0.040, 0xeab308); // CENTER YELLOW/BLACK ROTARY (STRAT)
  addDial(-0.036, -0.040, 0x16a34a); // BBAL
  addDial( 0.068, -0.052, 0xdc2626); // BMIG L
  addDial(-0.068, -0.052, 0xe2e8f0); // BMIG R

  // Wide sharp high-contrast rectangular OLED dash + thin anti-glare glass pane
  const cv = document.createElement("canvas"); cv.width = 512; cv.height = 280;
  const ctx = cv.getContext("2d");
  const lcdTex = new THREE.CanvasTexture(cv); lcdTex.colorSpace = THREE.SRGBColorSpace; lcdTex.anisotropy = 4;
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.104, 0.054), new THREE.MeshBasicMaterial({ map: lcdTex, toneMapped: false, side: THREE.DoubleSide }));
  screen.position.set(0, 0.016, -0.0136); screen.rotation.y = Math.PI; g.add(screen);
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(0.105, 0.055), new THREE.MeshPhysicalMaterial({ color: 0x060a10, transparent: true, opacity: 0.12, roughness: 0.05, clearcoat: 1.0, envMapIntensity: 2.2, depthWrite: false, side: THREE.DoubleSide }));
  glass.position.set(0, 0.016, -0.0144); glass.rotation.y = Math.PI; g.add(glass);

  let lastDraw = -1;
  const fmt = (sec) => `${Math.floor(sec / 60)}:${String(Math.floor(sec % 60)).padStart(2, "0")}.${String(Math.floor((sec % 1) * 100)).padStart(2, "0")}`;

  function update(t, speedKph, gear, rpm, thr, brk, ers, drsOpen, offTrack, lapTime = 0, deltaSec = 0, lap = 1, tireTemp = null) {
    const normRpm = Math.max(0, Math.min(1, (rpm - 5500) / 8000));
    const lit = Math.round(normRpm * 9), optFlash = rpm > 12900 && (Math.floor(t * 16) % 2 === 0);
    shiftLeds.forEach((l, i) => {
      const col = optFlash ? 0x0077ff : (i < lit ? l.hex : 0x000000);
      const on = optFlash || i < lit;
      l.mat.color.setHex(on ? col : 0x0b0e12);
      l.mat.emissive.setHex(col);
      l.mat.emissiveIntensity = on ? 3.2 : 0;
    });
    btnDRS.emissiveIntensity = drsOpen ? 1.4 : 0.08;
    btnOV.emissiveIntensity = thr > 0.9 && ers > 10 ? 1.2 : 0.08;

    if (t - lastDraw < 0.033) return;
    lastDraw = t;
    ctx.fillStyle = "#04060a"; ctx.fillRect(0, 0, 512, 280);
    ctx.strokeStyle = "rgba(255,255,255,0.88)"; ctx.lineWidth = 2.5;
    ctx.strokeRect(4, 4, 504, 272);
    ctx.beginPath();
    ctx.moveTo(4, 52); ctx.lineTo(508, 52); ctx.moveTo(4, 220); ctx.lineTo(508, 220);
    ctx.moveTo(154, 52); ctx.lineTo(154, 220); ctx.moveTo(358, 52); ctx.lineTo(358, 220);
    ctx.stroke();

    // Top bar: LAP / POS, RPM, live +/-0.000 DELTA
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillStyle = "#38bdf8"; ctx.font = "800 22px monospace"; ctx.fillText(`L${lap} P1`, 80, 29);
    ctx.fillStyle = normRpm > 0.85 ? "#ff1a00" : "#ffffff"; ctx.font = "800 30px monospace"; ctx.fillText(`${Math.round(rpm)}`, 256, 29);
    const dStr = deltaSec === 0 ? "+0.000" : `${deltaSec > 0 ? "+" : ""}${deltaSec.toFixed(3)}`;
    ctx.fillStyle = drsOpen ? "#00ff33" : (offTrack ? "#f8c800" : (deltaSec < 0 ? "#00ff33" : (deltaSec > 0 ? "#ff2830" : "#e2e8f0")));
    ctx.font = "800 24px monospace"; ctx.fillText(drsOpen ? "DRS ON" : (offTrack ? "OFF TRK" : dStr), 432, 29);

    // Center hero: giant centered GEAR + live shift blocks
    ctx.fillStyle = normRpm > 0.65 ? "#e02028" : "#181d26"; ctx.fillRect(160, 58, 40, 156); ctx.fillRect(312, 58, 40, 156);
    ctx.fillStyle = "#ffffff"; ctx.font = "900 134px monospace"; ctx.fillText(gear < 0 ? "R" : (speedKph < 2 ? "N" : String(gear)), 256, 138);

    // Left column: SPEED & green BBAL box
    ctx.fillStyle = "#94a3b8"; ctx.font = "700 13px monospace"; ctx.fillText("SPEED", 78, 76);
    ctx.fillStyle = "#ffffff"; ctx.font = "900 54px monospace"; ctx.fillText(`${Math.round(speedKph)}`, 78, 120);
    ctx.fillStyle = "#00c853"; ctx.fillRect(20, 162, 116, 42);
    ctx.fillStyle = "#040a06"; ctx.font = "800 12px monospace"; ctx.fillText("BBAL", 78, 174);
    ctx.font = "900 22px monospace"; ctx.fillText("57.0", 78, 193);

    // Right column: TYR temp + vivid vertical ERS battery bar
    const avgT = tireTemp ? Math.round((tireTemp[0] + tireTemp[1] + tireTemp[2] + tireTemp[3]) * 0.25) : 68;
    ctx.fillStyle = "#94a3b8"; ctx.font = "700 13px monospace"; ctx.fillText("TYR", 408, 76);
    ctx.fillStyle = avgT > 110 ? "#ff2830" : (avgT > 85 ? "#00ff33" : "#38bdf8");
    ctx.font = "900 32px monospace"; ctx.fillText(`${avgT}°`, 408, 108);
    ctx.fillStyle = "#94a3b8"; ctx.font = "700 12px monospace"; ctx.fillText(fmt(lapTime || t), 408, 152);
    ctx.fillStyle = "#18202c"; ctx.fillRect(466, 62, 26, 148);
    const eh = Math.round(148 * Math.max(0, Math.min(1, ers / 100)));
    ctx.fillStyle = ers > 25 ? "#00ff33" : "#ff1a00"; ctx.fillRect(466, 62 + (148 - eh), 26, eh);
    ctx.fillStyle = "#f8fafc"; ctx.font = "700 12px monospace"; ctx.fillText(`${Math.round(ers)}%`, 408, 192);

    // Bottom bar: live THROTTLE & BRAKE strips
    ctx.fillStyle = "#141a24"; ctx.fillRect(14, 232, 232, 30); ctx.fillRect(266, 232, 232, 30);
    ctx.fillStyle = "#00ff33"; ctx.fillRect(14, 232, Math.round(232 * Math.min(1, thr)), 30);
    ctx.fillStyle = "#ff1a00"; ctx.fillRect(266, 232, Math.round(232 * Math.min(1, brk)), 30);
    ctx.fillStyle = "#080b10"; ctx.font = "800 16px monospace"; ctx.fillText("THR", 42, 247); ctx.fillText("BRK", 294, 247);
    lcdTex.needsUpdate = true;
  }

  update(0, 0, 1, 4800, 0, 0, 100, false, false, 0, 0, 1, null);
  return { group: g, wristSockets, wheelGloves, update };
}
