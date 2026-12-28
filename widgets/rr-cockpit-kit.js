// Photorealistic Ferrari-style F1 Cockpit Kit — carbon butterfly wheel, knurled dials, labeled buttons, vivid OLED/LEDs, crimson Nomex gloves, IK-aimed forearms & seated legs
export function createCockpitKit(THREE, PBR) {
  const mkCv = (w, h, fn, srgb = true) => {
    const c = document.createElement("canvas"); c.width = w; c.height = h;
    fn(c.getContext("2d"), w, h);
    const t = new THREE.CanvasTexture(c); t.anisotropy = 4;
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    return t;
  };

  // 1. Procedural matte crimson Nomex suit fabric (#a8161a) with weave, stitching & yellow/white piping stripes
  const weave = (g, w, h, a, b) => { for (let y = 0; y < h; y += 2) for (let x = 0; x < w; x += 2) { g.fillStyle = ((x + y) % 4 === 0) ? a : b; g.fillRect(x, y, 2, 2); } };
  const nomexMap = mkCv(256, 256, (g, w, h) => {
    g.fillStyle = "#a8161a"; g.fillRect(0, 0, w, h); weave(g, w, h, "rgba(255,210,200,0.06)", "rgba(40,0,0,0.09)");
    for (let i = 0; i < 6; i++) { const y = 18 + i * 42; g.fillStyle = "rgba(48,4,6,0.22)"; g.fillRect(0, y, w, 5); g.fillStyle = "rgba(255,140,140,0.08)"; g.fillRect(0, y + 5, w, 3); }
    g.fillStyle = "#f4c824"; g.fillRect(18, 0, 8, h); g.fillStyle = "#f4f6fa"; g.fillRect(28, 0, 5, h); g.fillStyle = "rgba(255,255,255,0.45)";
    for (let y = 4; y < h; y += 10) { g.fillRect(14, y, 2, 5); g.fillRect(36, y, 2, 5); g.fillRect(w - 22, y, 2, 5); }
    g.fillStyle = "#f4f6fa"; g.font = "900 18px sans-serif"; g.textAlign = "center"; g.save(); g.translate(128, 128); g.rotate(-Math.PI / 2); g.fillText("RACING", 0, 6); g.restore();
  });
  const nomexBump = mkCv(128, 128, (g, w, h) => { g.fillStyle = "#808080"; g.fillRect(0, 0, w, h); weave(g, w, h, "#989898", "#686868"); }, false);
  const gloveCrest = mkCv(256, 256, (g, w, h) => {
    g.fillStyle = "#a8161a"; g.fillRect(0, 0, w, h); weave(g, w, h, "rgba(255,200,200,0.06)", "rgba(35,0,0,0.10)");
    g.strokeStyle = "rgba(255,255,255,0.75)"; g.lineWidth = 5; g.beginPath(); g.moveTo(46, 200); g.lineTo(128, 72); g.lineTo(210, 200); g.stroke();
    g.fillStyle = "#f4f6fa"; g.beginPath(); g.moveTo(116, 152); g.lineTo(128, 114); g.lineTo(140, 152); g.closePath(); g.fill();
    g.fillStyle = "#16181d"; g.fillRect(0, 212, w, 44); g.fillStyle = "#f4f6fa"; g.fillRect(0, 206, w, 6);
  });
  const nomexMat = new THREE.MeshStandardMaterial({ map: nomexMap, bumpMap: nomexBump, bumpScale: 0.006, roughness: 0.88, metalness: 0.0, envMapIntensity: 0.35 });
  const gloveMat = new THREE.MeshStandardMaterial({ map: gloveCrest, bumpMap: nomexBump, bumpScale: 0.006, roughness: 0.86, metalness: 0.0, envMapIntensity: 0.35 });
  const palmMat = new THREE.MeshStandardMaterial({ color: 0x15171c, roughness: 0.90, metalness: 0.04 });
  const cuffMat = new THREE.MeshStandardMaterial({ color: 0x8f1014, roughness: 0.92, metalness: 0.0 });
  const carbonMat = new THREE.MeshStandardMaterial({ map: PBR.twill.map, bumpMap: PBR.twill.bumpMap, bumpScale: 0.013, color: 0x7e8490, roughness: 0.34, metalness: 0.28, envMapIntensity: 1.35 });
  const gripMat = new THREE.MeshStandardMaterial({ color: 0x111317, roughness: 0.92, metalness: 0.02 });
  const bezelMat = new THREE.MeshStandardMaterial({ color: 0x0a0c10, roughness: 0.72, metalness: 0.15 });

  // 2. Sculpted butterfly wheel overlay group (attaches to cockpitWheelGroup, facing -Z!)
  const wheelOverlay = new THREE.Group(), shape = new THREE.Shape();
  shape.moveTo(-0.088, 0.072); shape.lineTo(0.088, 0.072); shape.quadraticCurveTo(0.118, 0.072, 0.126, 0.042);
  shape.lineTo(0.130, 0.012); shape.lineTo(0.104, 0.006); shape.lineTo(0.104, -0.022); shape.lineTo(0.126, -0.028);
  shape.lineTo(0.122, -0.068); shape.quadraticCurveTo(0.114, -0.078, 0.086, -0.076);
  shape.lineTo(-0.086, -0.076); shape.quadraticCurveTo(-0.114, -0.078, -0.122, -0.068);
  shape.lineTo(-0.126, -0.028); shape.lineTo(-0.104, -0.022); shape.lineTo(-0.104, 0.006); shape.lineTo(-0.130, 0.012);
  shape.lineTo(-0.126, 0.042); shape.quadraticCurveTo(-0.118, 0.072, -0.088, 0.072);
  const fascia = new THREE.Mesh(
    new THREE.ExtrudeGeometry(shape, { depth: 0.010, bevelEnabled: true, bevelThickness: 0.0028, bevelSize: 0.0028, bevelSegments: 3 }),
    carbonMat
  );
  fascia.position.z = -0.036; fascia.castShadow = true; fascia.receiveShadow = true; wheelOverlay.add(fascia);

  // Subtle tick-mark & carbon graphic decal plate flush on front face of fascia
  const tickTex = mkCv(512, 320, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    g.strokeStyle = "rgba(255,255,255,0.42)"; g.lineWidth = 1.5;
    [[256, 226, 36], [190, 232, 22], [322, 232, 22], [134, 248, 18], [378, 248, 18]].forEach(([cx, cy, r]) => {
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        g.beginPath(); g.moveTo(cx + Math.cos(a) * (r - 2), cy + Math.sin(a) * (r - 2));
        g.lineTo(cx + Math.cos(a) * (r + 4), cy + Math.sin(a) * (r + 4)); g.stroke();
      }
    });
    g.fillStyle = "rgba(240,244,250,0.65)"; g.font = "700 9px monospace"; g.textAlign = "center";
    g.fillText("CHRG", 190, 200); g.fillText("MIX", 322, 200); g.fillText("DIFF", 134, 220); g.fillText("BMIG", 378, 220);
  });
  const tickPlane = new THREE.Mesh(new THREE.PlaneGeometry(0.242, 0.148), new THREE.MeshBasicMaterial({ map: tickTex, transparent: true }));
  tickPlane.position.set(0, -0.002, -0.0394); tickPlane.rotation.y = Math.PI; wheelOverlay.add(tickPlane);

  // Side matte black pistol grips (thick contoured rubber handles at 9 and 3 o'clock)
  [-1, 1].forEach((sgn) => {
    const grp = new THREE.Mesh(new THREE.CapsuleGeometry(0.0155, 0.088, 6, 12), gripMat);
    grp.position.set(sgn * 0.123, -0.008, -0.018); grp.rotation.z = sgn * -0.07; grp.castShadow = true; wheelOverlay.add(grp);
    const thumb = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.034, 0.010), bezelMat);
    thumb.position.set(sgn * 0.098, 0.002, -0.041); wheelOverlay.add(thumb);
    // Twin side thumb rotary encoders flanking OLED
    [-0.012, 0.016].forEach((dy, j) => {
      const enc = new THREE.Mesh(new THREE.CylinderGeometry(0.0055, 0.0055, 0.009, 10), new THREE.MeshStandardMaterial({ color: j ? 0xfacc15 : 0x38bdf8, roughness: 0.4, metalness: 0.4 }));
      enc.rotation.z = Math.PI / 2; enc.position.set(sgn * 0.093, dy, -0.041); wheelOverlay.add(enc);
    });
  });

  // 3. Recessed top brow dark matte bezel + 15 vivid shift LEDs (5 green, 5 red, 5 blue — toneMapped: false!)
  const brow = new THREE.Mesh(new THREE.BoxGeometry(0.118, 0.011, 0.006), bezelMat);
  brow.position.set(0, 0.056, -0.039); wheelOverlay.add(brow);
  const shiftLeds = [];
  for (let i = 0; i < 15; i++) {
    const hex = i < 5 ? 0x00ff33 : (i < 10 ? 0xff1a00 : 0x0077ff);
    const lm = new THREE.MeshStandardMaterial({ color: 0x0b0e12, emissive: 0x000000, emissiveIntensity: 0, roughness: 0.12, toneMapped: false });
    const dot = new THREE.Mesh(new THREE.SphereGeometry(0.0026, 8, 6), lm);
    dot.position.set(0.049 - i * 0.007, 0.056, -0.0422); wheelOverlay.add(dot);
    shiftLeds.push({ mat: lm, hex });
  }

  // 4. Razor-sharp live OLED telemetry CanvasTexture flush in wheel center (toneMapped: false!)
  const oledFrame = new THREE.Mesh(new THREE.BoxGeometry(0.124, 0.072, 0.005), bezelMat);
  oledFrame.position.set(0, 0.016, -0.0385); wheelOverlay.add(oledFrame);
  const cv = document.createElement("canvas"); cv.width = 512; cv.height = 296;
  const ctx = cv.getContext("2d");
  const lcdTex = new THREE.CanvasTexture(cv); lcdTex.colorSpace = THREE.SRGBColorSpace; lcdTex.anisotropy = 4;
  const oledScreen = new THREE.Mesh(new THREE.PlaneGeometry(0.114, 0.064), new THREE.MeshBasicMaterial({ map: lcdTex, toneMapped: false }));
  oledScreen.position.set(0, 0.016, -0.0414); oledScreen.rotation.y = Math.PI; wheelOverlay.add(oledScreen);

  // 5. Yellow/black center emblem rotary hub + compact knurled color-coded rotary dials + labeled push-buttons (N, P, OV, BB)
  const crestTex = mkCv(128, 128, (g) => {
    g.fillStyle = "#f6c600"; g.beginPath(); g.arc(64, 64, 60, 0, Math.PI * 2); g.fill();
    g.strokeStyle = "#111"; g.lineWidth = 6; g.stroke();
    g.fillStyle = "#111"; g.beginPath();
    g.moveTo(64, 24); g.lineTo(78, 52); g.lineTo(92, 58); g.lineTo(74, 72);
    g.lineTo(80, 102); g.lineTo(64, 84); g.lineTo(48, 102); g.lineTo(54, 72);
    g.lineTo(36, 58); g.lineTo(50, 52); g.closePath(); g.fill();
    g.fillStyle = "#008c45"; g.fillRect(36, 16, 18, 6); g.fillStyle = "#fff"; g.fillRect(54, 16, 20, 6); g.fillStyle = "#cd212a"; g.fillRect(74, 16, 18, 6);
  });
  const addDial = (x, y, r, ringHex, faceMat = null) => {
    const base = new THREE.Mesh(new THREE.CylinderGeometry(r + 0.0024, r + 0.0028, 0.004, 16), new THREE.MeshStandardMaterial({ color: ringHex, roughness: 0.38, metalness: 0.25 }));
    base.rotation.x = Math.PI / 2; base.position.set(x, y, -0.0405); wheelOverlay.add(base);
    const knob = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.78, r * 0.86, 0.0085, 12), new THREE.MeshStandardMaterial({ color: 0x161920, roughness: 0.55, metalness: 0.45 }));
    knob.rotation.x = Math.PI / 2; knob.position.set(x, y, -0.0435); knob.castShadow = true; wheelOverlay.add(knob);
    if (faceMat) {
      const cap = new THREE.Mesh(new THREE.CircleGeometry(r * 0.82, 20), faceMat);
      cap.position.set(x, y, -0.0480); cap.rotation.y = Math.PI; wheelOverlay.add(cap);
    } else {
      const ptr = new THREE.Mesh(new THREE.BoxGeometry(0.0022, r * 0.85, 0.002), new THREE.MeshBasicMaterial({ color: 0xffffff }));
      ptr.position.set(x, y + r * 0.12, -0.0485); wheelOverlay.add(ptr);
    }
  };
  addDial(0, -0.040, 0.0155, 0x181b22, new THREE.MeshBasicMaterial({ map: crestTex }));
  addDial(0.036, -0.039, 0.0088, 0x00c853); addDial(-0.036, -0.039, 0.0088, 0x2563eb);
  addDial(0.066, -0.048, 0.0082, 0xf97316); addDial(-0.066, -0.048, 0.0082, 0xef4444);
  addDial(0.025, -0.061, 0.0068, 0xf8fafc); addDial(-0.025, -0.061, 0.0068, 0xfacc15);

  const addBtn = (x, y, label, bg, fg, r = 0.0085) => {
    const bt = mkCv(96, 96, (g) => {
      g.fillStyle = bg; g.beginPath(); g.arc(48, 48, 44, 0, Math.PI * 2); g.fill();
      g.strokeStyle = "#181a20"; g.lineWidth = 8; g.stroke();
      g.fillStyle = fg; g.font = "900 44px sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(label, 48, 50);
    });
    const body = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.006, 16), bezelMat);
    body.rotation.x = Math.PI / 2; body.position.set(x, y, -0.0415); wheelOverlay.add(body);
    const face = new THREE.Mesh(new THREE.CircleGeometry(r * 0.96, 16), new THREE.MeshStandardMaterial({ map: bt, roughness: 0.35, metalness: 0.1 }));
    face.position.set(x, y, -0.0448); face.rotation.y = Math.PI; wheelOverlay.add(face);
  };
  addBtn(0.094, 0.044, "N", "#22c55e", "#040a05", 0.0092);
  addBtn(-0.094, 0.044, "P", "#ef4444", "#ffffff", 0.0092);
  addBtn(0.088, -0.022, "OV", "#0284c7", "#ffffff", 0.0076);
  addBtn(-0.088, -0.022, "BB", "#facc15", "#0b0d10", 0.0076);
  [[0.072, 0.056, 0xfacc15], [0.076, 0.030, 0x3b82f6], [-0.072, 0.056, 0xef4444], [-0.076, 0.030, 0xf8fafc], [0.074, -0.004, 0xf97316], [-0.074, -0.004, 0x22c55e]].forEach(([x, y, col]) => {
    const dot = new THREE.Mesh(new THREE.CylinderGeometry(0.0042, 0.0042, 0.005, 10), new THREE.MeshStandardMaterial({ color: col, roughness: 0.35 }));
    dot.rotation.x = Math.PI / 2; dot.position.set(x, y, -0.0415); wheelOverlay.add(dot);
  });

  // 6. Sculpted rounded Crimson Nomex Gloves at 9 & 3 o'clock (organic curved profile, zero boxy slabs!)
  const mkGlove = (sgn) => {
    const g = new THREE.Group();
    const palm = new THREE.Mesh(new THREE.CapsuleGeometry(0.019, 0.032, 6, 12), palmMat);
    palm.scale.set(0.95, 1.0, 0.72); palm.position.set(-sgn * 0.006, 0.002, 0.008); g.add(palm);
    const back = new THREE.Mesh(new THREE.SphereGeometry(0.028, 16, 12), gloveMat);
    back.scale.set(0.88, 1.18, 0.56); back.position.set(sgn * 0.006, 0.002, -0.012); back.castShadow = true; g.add(back);
    const knuckle = new THREE.Mesh(new THREE.CapsuleGeometry(0.010, 0.026, 6, 10), cuffMat);
    knuckle.rotation.z = sgn * 0.08; knuckle.position.set(-sgn * 0.004, 0.006, -0.016); g.add(knuckle);
    for (let f = 0; f < 4; f++) {
      const fng = new THREE.Mesh(new THREE.CapsuleGeometry(0.0062, 0.024, 4, 8), cuffMat);
      fng.rotation.x = Math.PI / 2 - 0.12; fng.position.set(-sgn * 0.011, 0.020 - f * 0.0125, 0.004); g.add(fng);
    }
    const thumb = new THREE.Mesh(new THREE.CapsuleGeometry(0.0076, 0.022, 5, 10), cuffMat);
    thumb.rotation.z = sgn * 1.22; thumb.rotation.x = 0.22; thumb.position.set(-sgn * 0.018, 0.016, -0.022); g.add(thumb);
    const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.026, 0.044, 14), cuffMat);
    cuff.rotation.x = Math.PI / 2 - 0.35; cuff.rotation.z = sgn * 0.38; cuff.position.set(sgn * 0.022, -0.032, -0.016); cuff.castShadow = true; g.add(cuff);
    const wrist = new THREE.Object3D(); wrist.position.set(sgn * 0.032, -0.040, -0.016); g.add(wrist);
    g.position.set(sgn * 0.132, -0.016, -0.012); g.rotation.y = sgn * 0.22;
    return { g, wrist };
  };
  const glL = mkGlove(1), glR = mkGlove(-1);
  wheelOverlay.add(glL.g, glR.g);

  // 7. Seated crimson Nomex suit legs (clearly visible beneath wheel!) + slim IK forearms anchored wide & low!
  const cockpitBody = new THREE.Group();
  [-1, 1].forEach((sgn) => {
    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.072, 0.34, 6, 14), nomexMat);
    leg.rotation.x = Math.PI / 2 + 0.08; leg.rotation.z = sgn * -0.18;
    leg.position.set(sgn * 0.088, -0.155, -0.22); leg.receiveShadow = true; cockpitBody.add(leg);
  });
  const mkArm = () => {
    const geo = new THREE.CylinderGeometry(0.022, 0.034, 1.0, 14); geo.translate(0, 0.5, 0);
    const m = new THREE.Mesh(geo, nomexMat); m.castShadow = true; m.receiveShadow = true;
    cockpitBody.add(m); return m;
  };
  const armL = mkArm(), armR = mkArm();
  const shL = new THREE.Vector3(0.285, -0.255, -0.32), shR = new THREE.Vector3(-0.285, -0.255, -0.32);
  const _w = new THREE.Vector3(), _dir = new THREE.Vector3(), _up = new THREE.Vector3(0, 1, 0);
  const updateArms = () => {
    [[armL, glL.wrist, shL], [armR, glR.wrist, shR]].forEach(([mesh, socket, base]) => {
      socket.getWorldPosition(_w); cockpitBody.worldToLocal(_w);
      _dir.subVectors(_w, base); const len = Math.max(0.08, _dir.length());
      mesh.position.copy(base); mesh.quaternion.setFromUnitVectors(_up, _dir.normalize()); mesh.scale.set(1, len, 1);
    });
  };

  let lastDraw = -1;
  const updateOLED = (t, speedKph, gear, rpm, thr, brk, ers, drsOpen, offTrack, deltaSec = 0, lap = 1, tireTemp = null) => {
    const normRpm = Math.max(0, Math.min(1, (rpm - 5500) / 8000));
    const lit = Math.round(normRpm * 15), optFlash = rpm > 12800 && (Math.floor(t * 16) % 2 === 0);
    shiftLeds.forEach((l, i) => {
      const on = optFlash || i < lit, col = optFlash ? 0x0077ff : (i < lit ? l.hex : 0x000000);
      l.mat.color.setHex(on ? col : 0x0b0e12); l.mat.emissive.setHex(col); l.mat.emissiveIntensity = on ? 3.2 : 0;
    });
    if (t - lastDraw < 0.033) return; lastDraw = t;
    ctx.fillStyle = "#04060a"; ctx.fillRect(0, 0, 512, 296);
    ctx.strokeStyle = "rgba(255,255,255,0.72)"; ctx.lineWidth = 3; ctx.strokeRect(4, 4, 504, 288);
    ctx.beginPath(); ctx.moveTo(4, 52); ctx.lineTo(508, 52); ctx.moveTo(4, 224); ctx.lineTo(508, 224); ctx.stroke();
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillStyle = "#94a3b8"; ctx.font = "800 22px monospace"; ctx.fillText(`L${lap}`, 56, 28);
    ctx.fillStyle = drsOpen ? "#00ff33" : "#facc15"; ctx.font = "900 24px monospace"; ctx.fillText("DRS", 256, 28);
    const dStr = deltaSec === 0 ? "+0.000" : `${deltaSec > 0 ? "+" : ""}${deltaSec.toFixed(3)}`;
    ctx.fillStyle = offTrack ? "#facc15" : (deltaSec < 0 ? "#00ff33" : (deltaSec > 0 ? "#ff1a00" : "#e2e8f0"));
    ctx.font = "800 22px monospace"; ctx.fillText(offTrack ? "OFF TRK" : dStr, 434, 28);
    ctx.fillStyle = "#94a3b8"; ctx.font = "700 14px monospace"; ctx.fillText("DELTA", 78, 86);
    ctx.fillStyle = "#e2e8f0"; ctx.font = "800 28px monospace"; ctx.fillText("0.330", 78, 122);
    ctx.fillStyle = "#00c853"; ctx.fillRect(20, 166, 114, 34); ctx.fillStyle = "#040a06"; ctx.font = "900 20px monospace"; ctx.fillText("57.0", 77, 184);
    ctx.fillStyle = normRpm > 0.72 ? "#d91420" : "#181d26"; ctx.fillRect(156, 58, 30, 160); ctx.fillRect(326, 58, 30, 160);
    ctx.fillStyle = "#ffffff"; ctx.font = "900 140px monospace"; ctx.fillText(gear < 0 ? "R" : (speedKph < 2 ? "N" : String(gear)), 256, 140);
    ctx.fillStyle = "#38bdf8"; ctx.font = "800 16px monospace"; ctx.fillText("KM/H", 434, 86);
    ctx.fillStyle = "#38bdf8"; ctx.font = "900 58px monospace"; ctx.fillText(`${Math.round(speedKph)}`, 434, 134);
    const avgT = tireTemp ? Math.round((tireTemp[0] + tireTemp[1] + tireTemp[2] + tireTemp[3]) * 0.25) : 68;
    ctx.fillStyle = avgT > 110 ? "#ff1a00" : (avgT > 85 ? "#00ff33" : "#e2e8f0"); ctx.font = "800 24px monospace"; ctx.fillText(`${avgT}°`, 434, 192);
    ctx.fillStyle = "#94a3b8"; ctx.font = "700 18px monospace"; ctx.fillText("RPM", 190, 244);
    ctx.fillStyle = normRpm > 0.85 ? "#ff1a00" : "#ffffff"; ctx.font = "900 26px monospace"; ctx.fillText(`${Math.round(rpm)}`, 276, 244);
    ctx.fillStyle = "#18202c"; ctx.fillRect(16, 262, 190, 18); ctx.fillRect(216, 262, 80, 18); ctx.fillRect(306, 262, 190, 18);
    ctx.fillStyle = "#00ff33"; ctx.fillRect(16, 262, Math.round(190 * Math.min(1, thr)), 18);
    ctx.fillStyle = ers > 25 ? "#0077ff" : "#ff1a00"; ctx.fillRect(216, 262, Math.round(80 * Math.max(0, Math.min(1, ers / 100))), 18);
    ctx.fillStyle = "#ff1a00"; ctx.fillRect(306, 262, Math.round(190 * Math.min(1, brk)), 18);
    lcdTex.needsUpdate = true;
  };

  return { wheelOverlay, cockpitBody, nomexMat, gloveMat, updateArms, updateOLED };
}
