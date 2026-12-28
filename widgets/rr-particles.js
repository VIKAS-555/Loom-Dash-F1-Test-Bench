// Zero-GC particle pools: subtle wispy lockup smoke (0.14 alpha max) + sharp titanium spark streaks (>220 kph)
export const FX_TUNING = {
  SMOKE_LOCKUP_THR: 0.35,   // min front lockup ratio to emit faint wisp
  SMOKE_MIN_KPH: 30,        // min speed (km/h) for lockup smoke
  SMOKE_OPACITY: 0.14,      // soft-alpha feathered wisp (never harsh blobs!)
  SPARK_MIN_MS: 61,         // ~220 km/h min speed for floor titanium sparks
  SPARK_BOT_THR: 0.18,      // min floor bottoming compression threshold
};

export function createF1Particles(THREE, scene) {
  const mkSoftTex = () => {
    const c = document.createElement("canvas"); c.width = 64; c.height = 64;
    const g = c.getContext("2d");
    const gr = g.createRadialGradient(32, 32, 1, 32, 32, 32);
    gr.addColorStop(0, "rgba(235,238,242,0.85)");
    gr.addColorStop(0.45, "rgba(210,214,220,0.32)");
    gr.addColorStop(1, "rgba(180,185,194,0)");
    g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  };
  const smokeTex = mkSoftTex();

  // Sparse wispy feathered lockup smoke strictly at front tire contact patches
  const NS = 36;
  const sPos = new Float32Array(NS * 3), sVel = new Float32Array(NS * 3), sAge = new Float32Array(NS);
  sAge.fill(99);
  const sGeo = new THREE.BufferGeometry();
  sGeo.setAttribute("position", new THREE.BufferAttribute(sPos, 3));
  const sMat = new THREE.PointsMaterial({ map: smokeTex, size: 0.44, transparent: true, opacity: FX_TUNING.SMOKE_OPACITY, depthWrite: false, color: 0xe2e5ea });
  const smokePts = new THREE.Points(sGeo, sMat); smokePts.frustumCulled = false; scene.add(smokePts);

  // Sharp incandescent orange-white titanium spark streaks behind rear diffuser
  const NK = 52;
  const kP = new Float32Array(NK * 3), kVel = new Float32Array(NK * 3), kAge = new Float32Array(NK);
  const kLine = new Float32Array(NK * 6), kCol = new Float32Array(NK * 6);
  kAge.fill(99);
  const kGeo = new THREE.BufferGeometry();
  kGeo.setAttribute("position", new THREE.BufferAttribute(kLine, 3));
  kGeo.setAttribute("color", new THREE.BufferAttribute(kCol, 3));
  const kMat = new THREE.LineBasicMaterial({ vertexColors: true, blending: THREE.AdditiveBlending, transparent: true, opacity: 0.92, depthWrite: false, toneMapped: false });
  const sparkLines = new THREE.LineSegments(kGeo, kMat); sparkLines.frustumCulled = false; scene.add(sparkLines);

  let sIdx = 0, kIdx = 0, emitAcc = 0;
  const emitSmoke = (x, y, z, fx, fz) => {
    const i = sIdx++ % NS;
    sPos[i * 3] = x + (Math.random() - 0.5) * 0.14; sPos[i * 3 + 1] = y + 0.04; sPos[i * 3 + 2] = z + (Math.random() - 0.5) * 0.14;
    sVel[i * 3] = -fx * 0.9 + (Math.random() - 0.5) * 0.8; sVel[i * 3 + 1] = 0.55 + Math.random() * 0.65; sVel[i * 3 + 2] = -fz * 0.9 + (Math.random() - 0.5) * 0.8;
    sAge[i] = 0;
  };
  const emitSparks = (x, y, z, fx, fz, spd) => {
    for (let c = 0; c < 3; c++) {
      const i = kIdx++ % NK;
      kP[i * 3] = x + (Math.random() - 0.5) * 0.30; kP[i * 3 + 1] = y + 0.028; kP[i * 3 + 2] = z + (Math.random() - 0.5) * 0.14;
      const bk = spd * 0.56 + Math.random() * 7;
      kVel[i * 3] = -fx * bk + (Math.random() - 0.5) * 2.6; kVel[i * 3 + 1] = 0.35 + Math.random() * 1.3; kVel[i * 3 + 2] = -fz * bk + (Math.random() - 0.5) * 2.6;
      kAge[i] = 0;
    }
  };

  const update = (dt, wx, wy, wz, fwd, rgt, phys) => {
    emitAcc += dt;
    if (phys.lockF > FX_TUNING.SMOKE_LOCKUP_THR && phys.kph > FX_TUNING.SMOKE_MIN_KPH && emitAcc > 0.055) {
      emitAcc = 0;
      for (const side of [-0.80, 0.80]) emitSmoke(wx + fwd.x * 1.62 + rgt.x * side, wy, wz + fwd.z * 1.62 + rgt.z * side, fwd.x, fwd.z);
    }
    if (phys.bottoming > FX_TUNING.SPARK_BOT_THR && phys.speed > FX_TUNING.SPARK_MIN_MS) {
      emitSparks(wx - fwd.x * 1.52, wy + 0.022, wz - fwd.z * 1.52, fwd.x, fwd.z, phys.speed);
    }
    for (let i = 0; i < NS; i++) {
      if (sAge[i] > 0.48) { sPos[i * 3 + 1] = -999; continue; }
      sAge[i] += dt;
      sPos[i * 3] += sVel[i * 3] * dt; sPos[i * 3 + 1] += sVel[i * 3 + 1] * dt; sPos[i * 3 + 2] += sVel[i * 3 + 2] * dt;
      sVel[i * 3] *= 0.92; sVel[i * 3 + 2] *= 0.92;
    }
    for (let i = 0; i < NK; i++) {
      const o = i * 6;
      if (kAge[i] > 0.20) { kLine[o + 1] = kLine[o + 4] = -999; continue; }
      kAge[i] += dt;
      const px = (kP[i * 3] += kVel[i * 3] * dt);
      const py = (kP[i * 3 + 1] = Math.max(wy + 0.02, kP[i * 3 + 1] + kVel[i * 3 + 1] * dt));
      const pz = (kP[i * 3 + 2] += kVel[i * 3 + 2] * dt);
      kVel[i * 3 + 1] -= 9.8 * dt;
      const f = Math.max(0, 1 - kAge[i] / 0.20);
      kLine[o] = px; kLine[o + 1] = py; kLine[o + 2] = pz;
      kLine[o + 3] = px - kVel[i * 3] * 0.020; kLine[o + 4] = py - kVel[i * 3 + 1] * 0.020; kLine[o + 5] = pz - kVel[i * 3 + 2] * 0.020;
      kCol[o] = 1.0 * f; kCol[o + 1] = 0.94 * f; kCol[o + 2] = 0.72 * f;
      kCol[o + 3] = 0.98 * f; kCol[o + 4] = 0.45 * f; kCol[o + 5] = 0.06 * f;
    }
    sGeo.attributes.position.needsUpdate = true;
    kGeo.attributes.position.needsUpdate = true;
    kGeo.attributes.color.needsUpdate = true;
  };

  return { update, dispose() { sGeo.dispose(); sMat.dispose(); kGeo.dispose(); kMat.dispose(); smokeTex.dispose(); } };
}
