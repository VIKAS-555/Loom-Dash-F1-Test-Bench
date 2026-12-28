// High-Craft Bahrain Scenery Module — truss gantry, glass/concrete Sakhir tower, textured grandstand, tapered floodlights, palms & tents
export function createSceneryTex(THREE) {
  const mk = (w, h, fn, srgb = true, rep = null) => {
    const c = document.createElement("canvas"); c.width = w; c.height = h;
    fn(c.getContext("2d"), w, h);
    const t = new THREE.CanvasTexture(c); t.anisotropy = 8;
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); }
    return t;
  };
  const concrete = mk(256, 256, (g, w, h) => {
    g.fillStyle = "#cfc9be"; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 4500; i++) {
      const v = 180 + Math.floor(Math.random() * 44);
      g.fillStyle = `rgba(${v},${v - 4},${v - 10},0.22)`; g.fillRect(Math.random() * w, Math.random() * h, 2, 2);
    }
    g.strokeStyle = "rgba(92,88,82,0.42)"; g.lineWidth = 2;
    for (let y = 0; y < h; y += 64) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
    for (let x = 0; x < w; x += 64) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); }
  }, true, [4, 2]);
  const barrier = mk(256, 128, (g, w, h) => {
    g.fillStyle = "#c0c4cc"; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 2000; i++) {
      const v = 165 + Math.floor(Math.random() * 45);
      g.fillStyle = `rgba(${v},${v},${v + 4},0.22)`; g.fillRect(Math.random() * w, Math.random() * h, 2, 2);
    }
    g.fillStyle = "rgba(54,58,64,0.48)"; g.fillRect(0, 0, 4, h); g.fillRect(128, 0, 3, h);
    g.fillStyle = "rgba(40,42,48,0.22)"; g.fillRect(0, h - 18, w, 18);
  }, true, [140, 1]);
  const glass = mk(256, 128, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, "#10283f"); gr.addColorStop(0.55, "#1a4262"); gr.addColorStop(1, "#0b1a2a");
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    // Subtle sky sheen bands & architectural window mullions
    g.fillStyle = "rgba(180,218,248,0.16)";
    for (let x = 14; x < w; x += 32) { g.fillRect(x, 8, 10, h - 16); }
    g.strokeStyle = "#2b3848"; g.lineWidth = 4;
    for (let x = 0; x <= w; x += 32) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); }
    g.beginPath(); g.moveTo(0, h * 0.5); g.lineTo(w, h * 0.5); g.stroke();
  }, true, [4, 1]);
  const gantryBoard = mk(1024, 128, (g, w, h) => {
    g.fillStyle = "#11161f"; g.fillRect(0, 0, w, h);
    [["#0d5c3a","#fff","aramco",0,340],["#ffd000","#d40511","DHL",340,344],["#0c3b2e","#f4c842","ROLEX",684,340]].forEach(([bg,fg,tx,x,bw]) => {
      g.fillStyle = bg; g.fillRect(x + 8, 12, bw - 16, h - 24);
      g.fillStyle = fg; g.font = "900 44px 'Space Grotesk', sans-serif"; g.textAlign = "center"; g.textBaseline = "middle";
      g.fillText(tx, x + bw / 2, h / 2 + 2);
    });
  }, true);
  const fineFence = mk(256, 256, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    g.strokeStyle = "rgba(38,44,52,0.52)"; g.lineWidth = 1.6;
    for (let i = -256; i < 512; i += 24) {
      g.beginPath(); g.moveTo(i, 0); g.lineTo(i + 256, 256); g.stroke();
      g.beginPath(); g.moveTo(i, 256); g.lineTo(i + 256, 0); g.stroke();
    }
    g.fillStyle = "#262b33"; g.fillRect(0, 0, 8, h);
    g.fillStyle = "#48505c"; g.fillRect(0, 6, w, 5); g.fillRect(0, h - 10, w, 5);
  }, true, [220, 1]);
  const halo = mk(128, 128, (g) => {
    const gr = g.createRadialGradient(64, 64, 4, 64, 64, 64);
    gr.addColorStop(0, "rgba(255,248,225,0.88)");
    gr.addColorStop(0.28, "rgba(255,232,185,0.34)");
    gr.addColorStop(1, "rgba(255,220,160,0)");
    g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  }, true);
  return { concrete, barrier, glass, gantryBoard, fineFence, halo };
}

export function buildGantry(THREE, scene, sfP, sfT, halfW, ST) {
  const g = new THREE.Group(); g.position.copy(sfP); g.rotation.y = Math.atan2(sfT.x, sfT.z);
  const steel = new THREE.MeshStandardMaterial({ color: 0x262c36, metalness: 0.82, roughness: 0.30 });
  const trim = new THREE.MeshStandardMaterial({ color: 0x8a92a0, metalness: 0.85, roughness: 0.25 });
  const span = halfW * 2 + 7.2;
  for (const s of [-1, 1]) {
    const cx = s * (halfW + 3.4);
    for (const oz of [-0.42, 0.42]) {
      const p = new THREE.Mesh(new THREE.BoxGeometry(0.22, 8.6, 0.22), steel);
      p.position.set(cx, 4.3, oz); p.castShadow = true; g.add(p);
    }
    for (let y = 1.0; y < 8.0; y += 1.4) {
      const br = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.12, 1.35), trim);
      br.position.set(cx, y, 0); br.rotation.x = ((Math.round(y) % 2) ? 0.68 : -0.68); g.add(br);
    }
  }
  // Open horizontal steel truss bridge chords + diagonal lattice bracing
  for (const oy of [7.15, 8.25]) for (const oz of [-0.46, 0.46]) {
    const ch = new THREE.Mesh(new THREE.BoxGeometry(span, 0.18, 0.18), steel);
    ch.position.set(0, oy, oz); ch.castShadow = true; g.add(ch);
  }
  for (let x = -span * 0.46; x <= span * 0.46; x += 1.8) {
    const v = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.15, 0.12), trim);
    v.position.set(x, 7.7, -0.46); v.castShadow = true; g.add(v);
    const v2 = v.clone(); v2.position.z = 0.46; g.add(v2);
  }
  const board = new THREE.Mesh(new THREE.BoxGeometry(span - 2.4, 0.96, 0.14), new THREE.MeshStandardMaterial({ map: ST.gantryBoard, roughness: 0.42 }));
  board.position.set(0, 7.72, -0.60); board.castShadow = true; g.add(board);
  const startLights = [];
  for (let i = 0; i < 5; i++) {
    const hs = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.68, 0.34), steel);
    hs.position.set(2.4 - i * 1.2, 6.90, -0.64); hs.castShadow = true; g.add(hs);
    const lm = new THREE.MeshStandardMaterial({ color: 0x220202, emissive: 0xff0000, emissiveIntensity: 0, toneMapped: false });
    const pod = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.12, 18), lm);
    pod.rotation.x = Math.PI / 2; pod.position.set(2.4 - i * 1.2, 6.90, -0.80); g.add(pod);
    startLights.push(lm);
  }
  scene.add(g); return startLights;
}

export function buildControlTower(THREE, scene, twP, twT, twR, ST) {
  const tower = new THREE.Group();
  const conc = new THREE.MeshStandardMaterial({ map: ST.concrete, roughness: 0.72 });
  const gls = new THREE.MeshPhysicalMaterial({ map: ST.glass, metalness: 0.85, roughness: 0.10, clearcoat: 1.0, envMapIntensity: 1.8 });
  const trim = new THREE.MeshStandardMaterial({ color: 0xebe6dc, roughness: 0.45 });
  const core = new THREE.Mesh(new THREE.CylinderGeometry(4.4, 5.8, 32, 12), conc); core.position.y = 16; core.castShadow = true; tower.add(core);
  for (let y = 7; y <= 27; y += 5) {
    const gb = new THREE.Mesh(new THREE.CylinderGeometry(5.1, 5.3, 2.3, 12), gls); gb.position.y = y; tower.add(gb);
    const ledge = new THREE.Mesh(new THREE.CylinderGeometry(5.6, 5.6, 0.38, 12), trim); ledge.position.y = y - 1.25; ledge.castShadow = true; tower.add(ledge);
  }
  const crown = new THREE.Mesh(new THREE.CylinderGeometry(8.5, 4.7, 4.2, 12), conc); crown.position.y = 33; crown.castShadow = true; tower.add(crown);
  const topGl = new THREE.Mesh(new THREE.CylinderGeometry(8.2, 8.2, 2.2, 12), gls); topGl.position.y = 36.2; tower.add(topGl);
  const roof = new THREE.Mesh(new THREE.CylinderGeometry(8.9, 8.6, 0.65, 12), trim); roof.position.y = 37.6; roof.castShadow = true; tower.add(roof);
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.22, 11, 8), trim); mast.position.y = 43.2; tower.add(mast);
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 8), new THREE.MeshBasicMaterial({ color: 0xff2222, toneMapped: false }));
  beacon.position.y = 48.8; tower.add(beacon);
  tower.position.set(twP.x + twR.x * 26, twP.y - 0.5, twP.z + twR.z * 26);
  scene.add(tower);
}

export function buildGrandstand(THREE, scene, gp0, gt0, gr0, halfW, ST) {
  const gs = new THREE.Group();
  gs.position.set(gp0.x + gr0.x * (halfW + 9.2), gp0.y, gp0.z + gr0.z * (halfW + 9.2));
  // Rotate +PI so stepped risers, seats, railings, columns & roof canopy face the TRACK (back wall outward!)
  gs.rotation.y = Math.atan2(gt0.x, gt0.z) + Math.PI;
  const ROWS = 11, COLS = 44, SPAN = 54;
  const conc = new THREE.MeshStandardMaterial({ map: ST.concrete, color: 0x565b64, roughness: 0.84 });
  const steel = new THREE.MeshStandardMaterial({ color: 0x2a303a, metalness: 0.80, roughness: 0.34 });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0xf4f1ea, roughness: 0.48 });
  const soffitMat = new THREE.MeshStandardMaterial({ color: 0x1e222a, roughness: 0.88 });
  // Grounded rear concrete wall + front safety railing
  const backW = new THREE.Mesh(new THREE.BoxGeometry(0.8, 9.2, SPAN + 2), conc); backW.position.set(ROWS * 0.84, 4.6, 0); backW.castShadow = true; gs.add(backW);
  const rail = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.95, SPAN), steel); rail.position.set(-0.55, 1.4, 0); gs.add(rail);
  for (let r = 0; r < ROWS; r++) {
    const s = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.46, SPAN), conc);
    s.position.set(r * 0.84, 0.9 + r * 0.44, 0); s.receiveShadow = true; s.castShadow = true; gs.add(s);
  }
  const palette = [0xc21b24, 0x2b3240, 0xebeef2, 0x1a3f68, 0xd4a428].map((h) => new THREE.Color(h));
  const seats = new THREE.InstancedMesh(new THREE.BoxGeometry(0.42, 0.44, 0.56), new THREE.MeshStandardMaterial({ roughness: 0.52 }), ROWS * COLS);
  const dum = new THREE.Object3D(); let ix = 0;
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
    dum.position.set(r * 0.84, 1.32 + r * 0.44, -SPAN * 0.47 + c * (SPAN * 0.94 / COLS));
    dum.updateMatrix(); seats.setMatrixAt(ix, dum.matrix);
    const pick = ((c * 7 + r * 13) % 11 === 0) ? 4 : ((c + r) % 5 === 0 ? 3 : (r === 5 ? 2 : (r % 2 === 0 ? 0 : 1)));
    seats.setColorAt(ix, palette[pick]); ix++;
  }
  seats.instanceMatrix.needsUpdate = true; if (seats.instanceColor) seats.instanceColor.needsUpdate = true;
  gs.add(seats);
  // Structural steel columns & diagonal canopy struts supporting roof cleanly (no floating slab!)
  for (let z = -SPAN * 0.46; z <= SPAN * 0.46; z += 9.0) {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.30, 9.6, 8), steel);
    col.position.set(ROWS * 0.80, 4.8, z); col.castShadow = true; gs.add(col);
    const strut = new THREE.Mesh(new THREE.BoxGeometry(9.6, 0.28, 0.26), steel);
    strut.position.set(ROWS * 0.44, 8.25, z); strut.rotation.z = 0.14; strut.castShadow = true; gs.add(strut);
  }
  const roof = new THREE.Mesh(new THREE.BoxGeometry(13.2, 0.34, SPAN + 5), roofMat);
  roof.position.set(4.3, 8.85, 0); roof.rotation.z = 0.12; roof.castShadow = true; gs.add(roof);
  const soffit = new THREE.Mesh(new THREE.BoxGeometry(12.8, 0.14, SPAN + 4.4), soffitMat);
  soffit.position.set(4.3, 8.62, 0); soffit.rotation.z = 0.12; gs.add(soffit);
  scene.add(gs);
}

export function buildDistantOasis(THREE, scene, curve, halfW) {
  const UP = new THREE.Vector3(0, 1, 0), p = new THREE.Vector3(), t = new THREE.Vector3(), r = new THREE.Vector3();
  const tentMat = new THREE.MeshStandardMaterial({ color: 0xf4f0e8, roughness: 0.56 });
  const tentBase = new THREE.MeshStandardMaterial({ color: 0x2a3342, roughness: 0.45 });
  // Subtle hospitality paddock tents behind the tower/grandstand
  [0.08, 0.105, 0.13].forEach((u) => {
    curve.getPointAt(u, p); curve.getTangentAt(u, t).normalize(); r.crossVectors(t, UP).normalize();
    const tx = p.x + r.x * (halfW + 24), tz = p.z + r.z * (halfW + 24);
    const tb = new THREE.Mesh(new THREE.BoxGeometry(9, 2.8, 9), tentBase); tb.position.set(tx, p.y + 1.4, tz); tb.castShadow = true; scene.add(tb);
    const tp = new THREE.Mesh(new THREE.ConeGeometry(7.2, 3.6, 4), tentMat); tp.position.set(tx, p.y + 4.6, tz); tp.rotation.y = Math.PI / 4; tp.castShadow = true; scene.add(tp);
  });
  // Primitive cylinder/plane palm trees removed — tree.glb loads via THREE.InstancedMesh in rr-assets.js when present
}
