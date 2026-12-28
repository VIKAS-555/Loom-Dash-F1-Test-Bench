// Bahrain International Circuit (Sakhir Desert) — PBR asphalt, truss gantry, glass/concrete tower, grandstand, tents & instanced GLB prop loaders
import { createSceneryTex, buildGantry, buildControlTower, buildGrandstand, buildDistantOasis } from "./rr-scenery.js";
import { loadAsphaltPBR, loadInstancedTrackProps, loadTreesOBJ } from "./rr-assets.js";
export function buildRRTrack(THREE, scene, T) {
  const ST = createSceneryTex(THREE);
  // Flowing desert GP layout: long S/F straight -> heavy Turn 1 hairpin -> sweeping S -> back straight -> return
  const ctrlPts = [
    [0, 0, 0], [0, 0, 125], [8, 0, 235], [56, 2.5, 315], [118, 4.5, 375],
    [152, 5.5, 485], [202, 4.0, 575], [285, 2.0, 565], [322, 1.0, 468], [286, 0.5, 345],
    [226, 0.0, 230], [178, 0.0, 120], [140, 0.0, 14], [70, 0.0, -56], [18, 0.0, -54],
  ].map(([x, y, z]) => new THREE.Vector3(x, y, z));

  const curve = new THREE.CatmullRomCurve3(ctrlPts, true, "catmullrom", 0.5);
  const length = curve.getLength();
  const HALF_W = 7.6;
  const SEGS = 240;
  const UP = new THREE.Vector3(0, 1, 0);
  const wrapU = (m) => (((m % length) + length) % length) / length;

  const buildRibbon = (xL, xR, yOff, mat, vRepeat = 1, flipSide = false, hVert = 0, uvU = [0, 1], flipWallU = false) => {
    const pos = [], uv = [], idx = [];
    const p = new THREE.Vector3(), t = new THREE.Vector3(), r = new THREE.Vector3();
    for (let i = 0; i <= SEGS; i++) {
      const u = i / SEGS;
      curve.getPointAt(u, p); curve.getTangentAt(u, t).normalize();
      r.crossVectors(t, UP).normalize();
      if (hVert === 0) {
        pos.push(p.x + r.x * xL, p.y + yOff, p.z + r.z * xL);
        pos.push(p.x + r.x * xR, p.y + yOff, p.z + r.z * xR);
        uv.push(uvU[0], u * vRepeat, uvU[1], u * vRepeat);
      } else {
        pos.push(p.x + r.x * xL, p.y + yOff, p.z + r.z * xL);
        pos.push(p.x + r.x * xL, p.y + yOff + hVert, p.z + r.z * xL);
        const wu = flipWallU ? (1 - u) * vRepeat : u * vRepeat;
        uv.push(wu, 0, wu, 1);
      }
    }
    for (let i = 0; i < SEGS; i++) {
      const a = i * 2, b = a + 1, c = a + 2, d = a + 3;
      if (flipSide) idx.push(a, c, b, b, c, d); else idx.push(a, b, c, b, d, c);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx); g.computeVertexNormals();
    const m = new THREE.Mesh(g, mat); m.receiveShadow = true; scene.add(m); return m;
  };

  // Signature Bahrain sky-blue & crisp white tarmac runoff texture
  const rcCv = document.createElement("canvas"); rcCv.width = 256; rcCv.height = 128;
  const rg = rcCv.getContext("2d");
  rg.fillStyle = "#5ba6d1"; rg.fillRect(0, 0, 256, 128);
  rg.fillStyle = "#f2f5f8";
  for (let y = -128; y < 256; y += 36) { rg.beginPath(); rg.moveTo(0, y); rg.lineTo(256, y + 48); rg.lineTo(256, y + 62); rg.lineTo(0, y + 14); rg.closePath(); rg.fill(); }
  const runoffTex = new THREE.CanvasTexture(rcCv); runoffTex.colorSpace = THREE.SRGBColorSpace;
  runoffTex.wrapS = runoffTex.wrapT = THREE.RepeatWrapping; runoffTex.repeat.set(1, 220);

  // Sandy desert ground texture with soft wind-ripple grain
  const sdCv = document.createElement("canvas"); sdCv.width = 256; sdCv.height = 256;
  const sg0 = sdCv.getContext("2d"); sg0.fillStyle = "#cfb284"; sg0.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 6) {
    sg0.fillStyle = y % 12 === 0 ? "rgba(182,148,100,0.34)" : "rgba(232,208,166,0.28)";
    sg0.fillRect(0, y, 256, 3);
  }
  for (let i = 0; i < 4000; i++) {
    sg0.fillStyle = Math.random() > 0.5 ? "rgba(155,122,78,0.25)" : "rgba(244,224,186,0.28)";
    sg0.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
  }
  const sandTex = new THREE.CanvasTexture(sdCv); sandTex.colorSpace = THREE.SRGBColorSpace;
  sandTex.wrapS = sandTex.wrapT = THREE.RepeatWrapping; sandTex.repeat.set(18, 280);

  // Real PBR asphalt maps from ./public/textures/asphalt/ (map, normalMap, roughnessMap) + subtle racing-line specular sheen
  const roadMat = new THREE.MeshStandardMaterial({
    color: 0xd8dadf, roughness: 0.90, metalness: 0.06, envMapIntensity: 0.92, side: THREE.DoubleSide,
  });
  loadAsphaltPBR(THREE, roadMat, 6, 560);
  buildRibbon(-HALF_W, HALF_W, 0, roadMat, 1);
  const marksMat = new THREE.MeshStandardMaterial({
    map: T.roadMarks, transparent: true, depthWrite: false, roughness: 0.22, metalness: 0.20, envMapIntensity: 1.40,
    polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2, side: THREE.DoubleSide,
  });
  buildRibbon(-HALF_W, HALF_W, 0.008, marksMat, 1);

  const curbMat = new THREE.MeshStandardMaterial({ map: T.curb, bumpMap: T.asphaltBump, bumpScale: 0.025, roughness: 0.62, side: THREE.DoubleSide });
  const runoffMat = new THREE.MeshStandardMaterial({ map: runoffTex, bumpMap: T.asphaltBump, bumpScale: 0.03, roughness: 0.82, side: THREE.DoubleSide });
  const sandMat = new THREE.MeshStandardMaterial({ map: sandTex, color: 0xdec496, roughness: 0.96, side: THREE.DoubleSide });
  const armcoMat = new THREE.MeshStandardMaterial({ map: ST.barrier, roughness: 0.62, metalness: 0.12, side: THREE.DoubleSide });
  const sponsorMat = new THREE.MeshStandardMaterial({ map: T.sponsor, roughness: 0.42, metalness: 0.05, side: THREE.DoubleSide });
  const fenceMat = new THREE.MeshStandardMaterial({ map: ST.fineFence, transparent: true, alphaTest: 0.34, roughness: 0.55, metalness: 0.45, side: THREE.DoubleSide });

  for (const s of [-1, 1]) {
    buildRibbon(s < 0 ? -HALF_W - 1.15 : HALF_W, s < 0 ? -HALF_W : HALF_W + 1.15, 0.022, curbMat, 1);
    buildRibbon(s < 0 ? -HALF_W - 4.4 : HALF_W + 1.15, s < 0 ? -HALF_W - 1.15 : HALF_W + 4.4, 0.010, runoffMat, 1);
    buildRibbon(s < 0 ? -HALF_W - 64 : HALF_W + 4.3, s < 0 ? -HALF_W - 4.3 : HALF_W + 64, -0.05, sandMat, 1);
    buildRibbon(s * (HALF_W + 4.6), s * (HALF_W + 4.6), 0, armcoMat, 1, s > 0, 0.82);
    buildRibbon(s * (HALF_W + 4.48), s * (HALF_W + 4.48), 0.72, sponsorMat, 1, s > 0, 0.82, [0, 1], s > 0);
    // Catch fence slightly angled inward at top (top edge offset -0.18m toward track!)
    const fBase = s * (HALF_W + 4.76), fTop = s * (HALF_W + 4.56);
    const fPos = [], fUv = [], fIdx = [], fp = new THREE.Vector3(), ft = new THREE.Vector3(), fr = new THREE.Vector3();
    for (let i = 0; i <= SEGS; i++) {
      const u = i / SEGS; curve.getPointAt(u, fp); curve.getTangentAt(u, ft).normalize(); fr.crossVectors(ft, UP).normalize();
      fPos.push(fp.x + fr.x * fBase, fp.y + 1.54, fp.z + fr.z * fBase, fp.x + fr.x * fTop, fp.y + 3.88, fp.z + fr.z * fTop);
      fUv.push(u, 0, u, 1);
    }
    for (let i = 0; i < SEGS; i++) { const a = i * 2; fIdx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    const fg = new THREE.BufferGeometry(); fg.setAttribute("position", new THREE.Float32BufferAttribute(fPos, 3));
    fg.setAttribute("uv", new THREE.Float32BufferAttribute(fUv, 2)); fg.setIndex(fIdx); fg.computeVertexNormals();
    scene.add(new THREE.Mesh(fg, fenceMat));
  }

  // Wide desert floor + smooth sculpted rolling Sakhir sand dunes around horizon (NO trees, NO cones!)
  const baseFloor = new THREE.Mesh(new THREE.PlaneGeometry(2800, 2800), new THREE.MeshStandardMaterial({ color: 0xc8aa7c, roughness: 0.98 }));
  baseFloor.rotation.x = -Math.PI / 2; baseFloor.position.set(140, -1.8, 260); scene.add(baseFloor);

  const dSeg = 96, dPos = [], dIdx = [];
  for (let i = 0; i <= dSeg; i++) {
    const a = (i / dSeg) * Math.PI * 2;
    const h = 18 + Math.sin(a * 3 + 0.3) * 10 + Math.sin(a * 6 - 0.8) * 6 + Math.cos(a * 11 + 1.1) * 3;
    const rad = 640 + Math.sin(a * 4) * 45;
    const cx = 140 + Math.cos(a) * rad, cz = 260 + Math.sin(a) * rad;
    dPos.push(cx, -4, cz, cx, h, cz);
  }
  for (let i = 0; i < dSeg; i++) { const a = i * 2; dIdx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
  const dGeo = new THREE.BufferGeometry(); dGeo.setAttribute("position", new THREE.Float32BufferAttribute(dPos, 3));
  dGeo.setIndex(dIdx); dGeo.computeVertexNormals();
  scene.add(new THREE.Mesh(dGeo, new THREE.MeshBasicMaterial({ color: 0xd9c298, side: THREE.DoubleSide })));

  // Chequered start/finish line + Overhead 5-Light Gantry
  const sfCv = document.createElement("canvas"); sfCv.width = 256; sfCv.height = 64;
  const sg = sfCv.getContext("2d");
  for (let x = 0; x < 16; x++) for (let y = 0; y < 4; y++) { sg.fillStyle = (x + y) % 2 ? "#f0ece4" : "#141416"; sg.fillRect(x * 16, y * 16, 16, 16); }
  const sfTex = new THREE.CanvasTexture(sfCv); sfTex.colorSpace = THREE.SRGBColorSpace;
  const sfP = curve.getPointAt(0.018), sfT = curve.getTangentAt(0.018).normalize();
  const sfLine = new THREE.Mesh(new THREE.PlaneGeometry(HALF_W * 1.9, 2.2), new THREE.MeshBasicMaterial({ map: sfTex, polygonOffset: true, polygonOffsetFactor: -2, side: THREE.DoubleSide }));
  sfLine.rotation.order = "YXZ"; sfLine.rotation.x = -Math.PI / 2; sfLine.rotation.y = Math.atan2(sfT.x, sfT.z);
  sfLine.position.set(sfP.x, sfP.y + 0.022, sfP.z); scene.add(sfLine);

  const startLights = buildGantry(THREE, scene, sfP, sfT, HALF_W, ST);
  const twP = curve.getPointAt(0.065), twT = curve.getTangentAt(0.065).normalize();
  const twR = new THREE.Vector3().crossVectors(twT, UP).normalize();
  buildControlTower(THREE, scene, twP, twT, twR, ST);

  // Primitive streetlight poles removed — replaced by InstancedMesh loader for ./public/models/streetlight.glb & tree.glb
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x9aa4b2, metalness: 0.78, roughness: 0.30 });
  loadInstancedTrackProps(THREE, scene, curve, HALF_W);
  loadTreesOBJ(THREE, scene, curve, HALF_W);

  // Braking marker boards (150 / 100 / 50m) grounded on slim posts
  const mkBoard = (u, side, tex) => {
    const bp = curve.getPointAt(u), bt = curve.getTangentAt(u).normalize();
    const br = new THREE.Vector3().crossVectors(bt, UP).normalize();
    const gB = new THREE.Group();
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.3, 6), poleMat); post.position.y = 0.65; gB.add(post);
    const b = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.05, 0.12), new THREE.MeshBasicMaterial({ map: tex }));
    b.position.y = 1.45; b.castShadow = true; gB.add(b);
    gB.position.set(bp.x + br.x * side * (HALF_W + 3.6), bp.y, bp.z + br.z * side * (HALF_W + 3.6));
    gB.rotation.y = Math.atan2(bt.x, bt.z); scene.add(gB);
  };
  mkBoard(0.12, -1, T.b150); mkBoard(0.14, -1, T.b100); mkBoard(0.158, -1, T.b50);
  mkBoard(0.62, 1, T.b150); mkBoard(0.64, 1, T.b100); mkBoard(0.658, 1, T.b50);

  const gp0 = curve.getPointAt(0.02), gt0 = curve.getTangentAt(0.02).normalize();
  const gr0 = new THREE.Vector3().crossVectors(gt0, UP).normalize();
  buildGrandstand(THREE, scene, gp0, gt0, gr0, HALF_W, ST);
  buildDistantOasis(THREE, scene, curve, HALF_W);

  const sp = new THREE.Vector3(), st = new THREE.Vector3(), st2 = new THREE.Vector3(), sr = new THREE.Vector3();
  const pA = new THREE.Vector3(), pB = new THREE.Vector3(), pC = new THREE.Vector3();
  const sample = (s) => {
    const u = wrapU(s), uA = wrapU(s - 0.8), uB = wrapU(s + 0.8), uC = wrapU(s + 3.8);
    curve.getPointAt(u, sp); curve.getPointAt(uA, pA); curve.getPointAt(uB, pB); curve.getPointAt(uC, pC);
    st.subVectors(pB, pA).normalize(); st2.subVectors(pC, pB).normalize();
    sr.crossVectors(st, UP).normalize();
    const curv = Math.atan2(st2.x, st2.z) - Math.atan2(st.x, st.z);
    return { pos: sp, tan: st, right: sr, yaw: Math.atan2(st.x, st.z), pitch: -Math.asin(st.y), curv: Math.atan2(Math.sin(curv), Math.cos(curv)) / 3.0 };
  };

  // Precomputed fast lookup table for 100% manual free-roam world (x, z) -> closest track point
  const N_LUT = 300;
  const lut = Array.from({ length: N_LUT }, (_, i) => {
    const sm = sample((i / N_LUT) * length);
    return { s: (i / N_LUT) * length, x: sm.pos.x, y: sm.pos.y, z: sm.pos.z, tx: sm.tan.x, tz: sm.tan.z, rx: sm.right.x, rz: sm.right.z, pitch: sm.pitch };
  });
  const project = (x, z) => {
    let bestI = 0, bestD2 = Infinity;
    for (let i = 0; i < N_LUT; i++) {
      const dx = x - lut[i].x, dz = z - lut[i].z, d2 = dx * dx + dz * dz;
      if (d2 < bestD2) { bestD2 = d2; bestI = i; }
    }
    const q = lut[bestI];
    const dx = x - q.x, dz = z - q.z;
    const lat = dx * q.rx + dz * q.rz;
    const ds = dx * q.tx + dz * q.tz;
    const s = ((q.s + ds) % length + length) % length;
    return { s, lat, y: q.y, pitch: q.pitch, rx: q.rx, rz: q.rz, tx: q.tx, tz: q.tz, wallDist: HALF_W + 4.40 };
  };
  return { length, halfW: HALF_W, startLights, sample, project, curve };
}
