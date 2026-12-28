// High-segment rounded 2026 F1 slick tires, thick curved carbon wheel-brow deflectors & deep 10-Y-spoke forged rims (<= 118 lines)
export function buildRRWheels(THREE, M, T) {
  const { rosso, black, rubber, sidewall, rimMat, chrome, discMat } = M;
  const g = new THREE.Group();
  const wheels = [], steerWheels = [], blurDiscs = [];
  const blurMat = new THREE.MeshBasicMaterial({ color: 0x525864, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false });
  const spokeMat = new THREE.MeshStandardMaterial({ color: 0x353b46, metalness: 0.94, roughness: 0.20, envMapIntensity: 1.9 });

  const cyl = (rt, rb, h, m, seg, x, y, z, rx = 0, ry = 0, rz = 0, open = false) => {
    const o = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg, 1, open), m);
    o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.castShadow = true; return o;
  };

  // Smooth high-segment bulging pneumatic 3D sidewall with un-mirrored outward-facing polar UVs
  const makeSidewallGeo = (r, w, sgn) => {
    const prof = [
      new THREE.Vector2(r * 0.60, sgn * (w * 0.456)),
      new THREE.Vector2(r * 0.72, sgn * (w * 0.494)),
      new THREE.Vector2(r * 0.85, sgn * (w * 0.506)),
      new THREE.Vector2(r * 0.93, sgn * (w * 0.488)),
      new THREE.Vector2(r * 0.975, sgn * (w * 0.448)),
    ];
    const geo = new THREE.LatheGeometry(prof, 72); geo.rotateZ(Math.PI / 2);
    const p = geo.attributes.position, uv = geo.attributes.uv;
    for (let i = 0; i < p.count; i++) {
      // Verified against live cockpit & showcase captures: +sgn matches outward camera right-hand axis (un-mirrored!)
      uv.setXY(i, 0.5 + (sgn * p.getZ(i) / r) * 0.485, 0.5 + (p.getY(i) / r) * 0.485);
    }
    uv.needsUpdate = true; geo.computeVertexNormals();
    return geo;
  };

  // Sleek beveled ribbon-style carbon over-wheel deflector (concentric outside tire radius +0.036m clearance!)
  const makeBrowGeo = (r, innerOff, th, arcSpan) => {
    const sh = new THREE.Shape();
    const r0 = r + innerOff, r1 = r0 + th, segs = 28;
    const a0 = 0.62, a1 = a0 + arcSpan;
    for (let i = 0; i <= segs; i++) {
      const a = a0 + (i / segs) * (a1 - a0);
      const t = i / segs, rad = r1 + Math.sin(t * Math.PI) * 0.004;
      if (i === 0) sh.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
      else sh.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
    }
    for (let i = segs; i >= 0; i--) {
      const a = a0 + (i / segs) * (a1 - a0);
      sh.lineTo(Math.cos(a) * r0, Math.sin(a) * r0);
    }
    sh.closePath();
    const geo = new THREE.ExtrudeGeometry(sh, { depth: 0.048, bevelEnabled: true, bevelThickness: 0.002, bevelSize: 0.0015, bevelSegments: 3 });
    geo.translate(0, 0, -0.024);
    geo.rotateY(Math.PI / 2);
    return geo;
  };

  const mkWheel = (cx, cz, r, w, sd, isFront) => {
    const hub = new THREE.Group(); hub.position.set(cx, r, cz);
    const wg = new THREE.Group();
    // Ultra-smooth 72-segment rounded 2026 F1 slick crown (soft curved shoulders, zero low-poly facets!)
    const prof = [
      new THREE.Vector2(r * 0.60, -w * 0.452),
      new THREE.Vector2(r * 0.72, -w * 0.492),
      new THREE.Vector2(r * 0.84, -w * 0.504),
      new THREE.Vector2(r * 0.915, -w * 0.492),
      new THREE.Vector2(r * 0.962, -w * 0.454),
      new THREE.Vector2(r * 0.988, -w * 0.392),
      new THREE.Vector2(r * 0.998, -w * 0.305),
      new THREE.Vector2(r, -w * 0.20),
      new THREE.Vector2(r,  w * 0.20),
      new THREE.Vector2(r * 0.998,  w * 0.305),
      new THREE.Vector2(r * 0.988,  w * 0.392),
      new THREE.Vector2(r * 0.962,  w * 0.454),
      new THREE.Vector2(r * 0.915,  w * 0.492),
      new THREE.Vector2(r * 0.84,  w * 0.504),
      new THREE.Vector2(r * 0.72,  w * 0.492),
      new THREE.Vector2(r * 0.60,  w * 0.452),
    ];
    const tire = new THREE.Mesh(new THREE.LatheGeometry(prof, 72), rubber);
    tire.rotation.z = Math.PI / 2; tire.castShadow = true; tire.receiveShadow = true; wg.add(tire);

    const rimLip = new THREE.Mesh(new THREE.TorusGeometry(r * 0.585, 0.024, 12, 36), rimMat);
    rimLip.rotation.y = Math.PI / 2; rimLip.position.x = sd * w * 0.42; wg.add(rimLip);
    const rimRing = new THREE.Mesh(new THREE.TorusGeometry(r * 0.606, 0.008, 8, 48), rosso);
    rimRing.rotation.y = Math.PI / 2; rimRing.position.x = sd * w * 0.442; wg.add(rimRing);
    wg.add(cyl(r * 0.605, r * 0.605, w * 0.88, rimMat, 32, 0, 0, 0, 0, 0, Math.PI / 2, true));
    wg.add(cyl(r * 0.59, r * 0.59, 0.045, black, 28, -sd * w * 0.36, 0, 0, 0, 0, Math.PI / 2));
    wg.add(cyl(r * 0.49, r * 0.49, 0.036, discMat, 28, -sd * w * 0.02, 0, 0, 0, 0, Math.PI / 2));
    const cal = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.145, 0.095), rimMat);
    cal.position.set(sd * w * 0.12, 0.07, -0.14); wg.add(cal);

    for (let k = 0; k < 10; k++) {
      const a = (k / 10) * Math.PI * 2;
      for (const sOff of [-0.14, 0.14]) {
        const sp = new THREE.Mesh(new THREE.BoxGeometry(0.022, r * 0.34, 0.014), spokeMat);
        const midR = r * 0.36;
        sp.position.set(sd * w * 0.34, Math.sin(a + sOff * 0.4) * midR, Math.cos(a + sOff * 0.4) * midR);
        sp.rotation.x = -(a + sOff); wg.add(sp);
      }
    }
    wg.add(cyl(0.074, 0.078, 0.048, rimMat, 18, sd * w * 0.38, 0, 0, 0, 0, Math.PI / 2));
    for (let k = 0; k < 12; k++) {
      const a = (k / 12) * Math.PI * 2;
      wg.add(cyl(0.008, 0.008, 0.016, chrome, 6, sd * w * 0.415, Math.sin(a) * 0.060, Math.cos(a) * 0.060, 0, 0, Math.PI / 2));
    }
    wg.add(cyl(0.016, 0.040, 0.064, chrome, 14, sd * w * 0.452, 0, 0, 0, 0, sd > 0 ? -Math.PI / 2 : Math.PI / 2));

    const bd = new THREE.Mesh(new THREE.RingGeometry(r * 0.18, r * 0.54, 32), blurMat);
    bd.rotation.y = Math.PI / 2; bd.position.x = sd * w * 0.395; wg.add(bd); blurDiscs.push(bd);
    for (const sgn of [-1, 1]) wg.add(new THREE.Mesh(makeSidewallGeo(r, w, sgn), sidewall));
    hub.add(wg);

    // Parented directly to steering knuckle pivot (`hub`, rotates on Y — NOT spinning `wg`!), +0.036m clear of tire!
    if (isFront) {
      const brow = new THREE.Mesh(makeBrowGeo(r, 0.036, 0.007, Math.PI * 0.42), M.carbon);
      brow.position.set(-sd * (w * 0.46 + 0.015), 0, 0);
      brow.castShadow = true;
      hub.add(brow);
      // Slim carbon mounting tab tying deflector rear edge clear outside inner sidewall to upright
      const tab = new THREE.Mesh(new THREE.BoxGeometry(0.010, 0.145, 0.022), M.carbon);
      tab.position.set(-sd * (w * 0.46 + 0.034), 0.170, -0.320);
      tab.rotation.x = 0.24; hub.add(tab);
    }
    g.add(hub); wheels.push(wg); if (isFront) steerWheels.push(hub);
  };

  // Tucked modern F1 wheelbase (3.10m) so rear wing sits tight over diffuser & rear axle
  mkWheel(-0.80, 1.62, 0.355, 0.295, -1, true);
  mkWheel( 0.80, 1.62, 0.355, 0.295,  1, true);
  mkWheel(-0.76, -1.48, 0.355, 0.395, -1, false);
  mkWheel( 0.76, -1.48, 0.355, 0.395,  1, false);

  return { group: g, wheels, steerWheels, blurDiscs, blurMat };
}
