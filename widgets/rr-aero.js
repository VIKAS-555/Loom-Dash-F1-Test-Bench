// Modern 2026 F1 Aero Package — widened carbon floor, sculpted 5-strake diffuser, cambered airfoil rear wing/DRS & curved inward-swept endplates (<= 175 lines)
export function buildRRAero(THREE, M, T, H) {
  const { rosso, white, carbon, black, chrome, led } = M;
  const { box, extX } = H;
  const g = new THREE.Group();

  // Helper: extruded cambered airfoil wing plane with subtle spanwise spoon curve (never flat paper rectangles!)
  const makeAirfoil = (span, chord, th, camber, spoonDrop, pitch, mat) => {
    const sh = new THREE.Shape(), n = 14;
    for (let i = 0; i <= n; i++) {
      const u = i / n, x = u * chord - chord * 0.5;
      const yt = th * (1.4 * Math.sqrt(Math.max(0.0001, u)) - 0.65 * u - 0.72 * u * u);
      const yc = camber * Math.sin(u * Math.PI);
      if (i === 0) sh.moveTo(x, yc + yt); else sh.lineTo(x, yc + yt);
    }
    for (let i = n; i >= 0; i--) {
      const u = i / n, x = u * chord - chord * 0.5;
      const yt = th * (1.4 * Math.sqrt(Math.max(0.0001, u)) - 0.65 * u - 0.72 * u * u);
      const yc = camber * Math.sin(u * Math.PI);
      sh.lineTo(x, yc - yt * 0.65);
    }
    sh.closePath();
    const geo = new THREE.ExtrudeGeometry(sh, { depth: span, steps: 14, bevelEnabled: false, curveSegments: 12 });
    geo.translate(0, 0, -span * 0.5);
    geo.rotateY(Math.PI / 2); // chord runs forward (+Z leading edge -> -Z trailing edge), span along X!
    if (spoonDrop !== 0) {
      const p = geo.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const u = Math.min(1, Math.abs(p.getX(i)) / (span * 0.5));
        p.setY(i, p.getY(i) - (1 - u * u) * spoonDrop);
      }
    }
    geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, mat); m.rotation.x = pitch; m.castShadow = true; m.receiveShadow = true;
    return m;
  };

  // Widened Diagonal-Twill Carbon Floor Plank with smooth curved contours tucked around z=-1.48 rear wheels
  const flS = new THREE.Shape();
  flS.moveTo(-0.22, 1.04);
  flS.quadraticCurveTo(-0.56, 0.94, -0.80, 0.62);
  flS.lineTo(-0.86, -0.34);
  flS.quadraticCurveTo(-0.86, -0.78, -0.72, -0.92);
  flS.quadraticCurveTo(-0.58, -1.06, -0.52, -1.44);
  flS.lineTo(-0.46, -1.86);
  flS.lineTo( 0.46, -1.86);
  flS.lineTo( 0.52, -1.44);
  flS.quadraticCurveTo( 0.58, -1.06,  0.72, -0.92);
  flS.quadraticCurveTo( 0.86, -0.78,  0.86, -0.34);
  flS.lineTo( 0.80,  0.62);
  flS.quadraticCurveTo( 0.56,  0.94,  0.22,  1.04);
  flS.closePath();
  const flG = new THREE.ExtrudeGeometry(flS, { depth: 0.026, bevelEnabled: true, bevelThickness: 0.005, bevelSize: 0.005, bevelSegments: 2 });
  flG.rotateX(Math.PI / 2);
  const flM = new THREE.Mesh(flG, carbon); flM.position.y = 0.088; flM.castShadow = true; flM.receiveShadow = true; g.add(flM);

  // Crisp subtle accent pinstripe along both widened floor edges
  for (const s of [-1, 1]) {
    g.add(box(0.014, 0.008, 1.24, rosso, s * 0.858, 0.092, 0.04));
    // Sculpted Venturi floor-edge wing & bargeboards
    g.add(extX([[0.64, 0.092], [0.22, 0.092], [0.22, 0.28], [0.40, 0.31], [0.64, 0.17]], s * 0.81, 0.014, carbon));
    g.add(box(0.075, 0.012, 1.18, carbon, s * 0.835, 0.094, -0.14, 0, s * -0.02));
    for (let k = 0; k < 4; k++) g.add(box(0.052, 0.036, 0.012, carbon, s * 0.74, 0.110, -0.74 - k * 0.13, 0, s * 0.38));
    for (let v = 0; v < 3; v++) g.add(extX([[0.82, 0.090], [0.54, 0.090], [0.56, 0.20], [0.80, 0.21]], s * (0.34 + v * 0.14), 0.010, carbon));
  }

  // Sculpted 5-Strake Rear Diffuser tucked tightly beneath crash structure (z=-1.36..-1.88)
  const diffRoof = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.022, 0.56), carbon);
  diffRoof.position.set(0, 0.180, -1.62); diffRoof.rotation.x = 0.28; diffRoof.castShadow = true; g.add(diffRoof);
  [-0.42, -0.22, -0.08, 0.08, 0.22, 0.42].forEach((sx) =>
    g.add(extX([[-1.38, 0.068], [-1.88, 0.096], [-1.88, 0.260], [-1.42, 0.172]], sx, 0.014, carbon))
  );

  // Swept Multi-Element Front Wing (clean diagonal twill carbon + curved airfoil flaps)
  const sweepFlap = (w, chord, th, y0, yTip, z0, zSweep, dipY, pitch, mat) => {
    const geo = new THREE.BoxGeometry(w, th, chord, 28, 1, 4), p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const u = Math.abs(p.getX(i)) / (w * 0.5);
      p.setY(i, p.getY(i) + (yTip - y0) * Math.pow(u, 1.35) + Math.sin(u * Math.PI) * dipY);
      p.setZ(i, p.getZ(i) * (1 - u * 0.24) - zSweep * Math.pow(u, 1.5));
    }
    geo.computeVertexNormals();
    const o = new THREE.Mesh(geo, mat); o.position.set(0, y0, z0); o.rotation.x = pitch; o.castShadow = true; return o;
  };
  g.add(sweepFlap(1.90, 0.26, 0.020, 0.086, 0.116, 2.46, 0.26, 0.022, 0.04, carbon));
  g.add(sweepFlap(1.86, 0.18, 0.016, 0.132, 0.164, 2.31, 0.24, 0.020, 0.22, carbon));
  g.add(sweepFlap(1.80, 0.13, 0.014, 0.184, 0.216, 2.18, 0.22, 0.018, 0.34, carbon));
  g.add(sweepFlap(1.74, 0.095, 0.012, 0.230, 0.256, 2.07, 0.19, 0.014, 0.42, carbon));
  for (const sx of [-0.72, -0.44, -0.22, 0.22, 0.44, 0.72]) {
    g.add(box(0.008, 0.105, 0.13, chrome, sx, 0.164, 2.25 - Math.abs(sx) * 0.17, 0.24));
  }
  for (const s of [-1, 1]) {
    const fwSh = new THREE.Shape();
    fwSh.moveTo(2.42, 0.078); fwSh.quadraticCurveTo(2.48, 0.18, 2.22, 0.35);
    fwSh.quadraticCurveTo(2.02, 0.37, 1.90, 0.30); fwSh.lineTo(1.90, 0.086); fwSh.closePath();
    const fwEp = new THREE.Mesh(new THREE.ExtrudeGeometry(fwSh, { depth: 0.016, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.003, bevelSegments: 2 }), carbon);
    fwEp.geometry.center(); fwEp.rotation.y = -Math.PI / 2; fwEp.position.set(s * 0.94, 0.215, 2.19); fwEp.castShadow = true; g.add(fwEp);
    g.add(box(0.095, 0.012, 0.44, carbon, s * 0.985, 0.094, 2.18, 0, s * -0.14, s * 0.10));
    g.add(box(0.012, 0.008, 0.26, rosso, s * 1.032, 0.224, 2.18, 0.14, s * -0.12));
  }

  // Tucked Modern Curved Rear Wing Assembly (sits tightly over diffuser & rear axle at z=-1.48!)
  const pylon = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.31, -1.60), new THREE.Vector3(0, 0.56, -1.78),
    new THREE.Vector3(0, 0.78, -1.86), new THREE.Vector3(0, 0.87, -1.91),
  ]);
  const pylonG = new THREE.TubeGeometry(pylon, 20, 0.024, 12, false);
  const pp = pylonG.attributes.position;
  for (let i = 0; i < pp.count; i++) pp.setX(i, pp.getX(i) * 0.52); // narrow sleek aero blade pylon!
  pylonG.computeVertexNormals();
  const pylonM = new THREE.Mesh(pylonG, carbon); pylonM.castShadow = true; g.add(pylonM);
  g.add(box(0.044, 0.046, 0.14, carbon, 0, 0.865, -1.90)); // compact DRS actuator pod

  // Twin cambered beam wing elements tight over diffuser exit
  const bw1 = makeAirfoil(0.92, 0.15, 0.014, -0.018, 0.0, 0.16, carbon); bw1.position.set(0, 0.34, -1.72); g.add(bw1);
  const bw2 = makeAirfoil(0.92, 0.12, 0.012, -0.014, 0.0, 0.26, carbon); bw2.position.set(0, 0.41, -1.80); g.add(bw2);

  // Cambered airfoil lower main plane (spoon-curved, smooth thickness, rounded leading edge)
  const rwMain = makeAirfoil(1.02, 0.26, 0.022, -0.028, 0.032, 0.12, carbon);
  rwMain.position.set(0, 0.775, -1.88); g.add(rwMain);

  // Hinged cambered airfoil upper DRS flap (swings open cleanly on Space/high speed!)
  const drsPivot = new THREE.Group(); drsPivot.position.set(0, 0.895, -2.01);
  const drsFlap = makeAirfoil(1.00, 0.18, 0.016, -0.022, 0.024, 0.30, carbon);
  drsFlap.position.set(0, -0.018, 0.080); drsPivot.add(drsFlap);
  const ibm = new THREE.Mesh(new THREE.PlaneGeometry(0.92, 0.145), new THREE.MeshBasicMaterial({ map: T.rwIBM, side: THREE.DoubleSide }));
  ibm.position.set(0, 0.022, -0.016); ibm.rotation.set(-0.22, Math.PI, 0); drsPivot.add(ibm);
  g.add(drsPivot);

  // Sleek Rounded Modern 2026 Rear Wing Endplates (sweeping gently inward into main plane — NO flat boxy slabs!)
  const shellMat = new THREE.MeshBasicMaterial({ map: T.shellLogo, transparent: true, alphaTest: 0.05, depthWrite: false, side: THREE.FrontSide });
  for (const s of [-1, 1]) {
    const epC = new THREE.CatmullRomCurve3([
      [s * 0.495, 0.33, -1.78], [s * 0.518, 0.49, -1.87], [s * 0.520, 0.67, -1.92],
      [s * 0.512, 0.82, -1.91], [s * 0.495, 0.94, -1.87],
    ].map((p) => new THREE.Vector3(...p)));
    const epSegZ = 14, epSegY = 22, pos = [], uv = [], idx = [];
    for (let j = 0; j <= epSegY; j++) {
      const v = j / epSegY, pt = epC.getPoint(v);
      // Rounded teardrop chord tapering cleanly at bottom and gracefully rounding over top
      const chordHalf = 0.068 + Math.sin(Math.pow(v, 0.68) * Math.PI) * 0.155;
      const inCurve = v > 0.76 ? Math.pow((v - 0.76) / 0.24, 2) * 0.032 : 0;
      for (let i = 0; i <= epSegZ; i++) {
        const u = i / epSegZ, zOff = (u - 0.5) * 2 * chordHalf;
        const x = pt.x - s * inCurve + s * Math.sin(u * Math.PI) * 0.012;
        const y = pt.y - Math.pow(u - 0.5, 2) * 0.022 * v;
        pos.push(x, y, pt.z + zOff); uv.push(u, v);
      }
    }
    const row = epSegZ + 1;
    for (let j = 0; j < epSegY; j++) for (let i = 0; i < epSegZ; i++) {
      const a = j * row + i, b = a + 1, c = a + row, d = c + 1;
      idx.push(a, b, d, a, d, c);
    }
    const epG = new THREE.BufferGeometry();
    epG.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    epG.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    epG.setIndex(idx); epG.computeVertexNormals();
    const epM = new THREE.Mesh(epG, carbon); epM.castShadow = true; epM.receiveShadow = true; g.add(epM);
    // Crisp thin gold top-edge livery accent hugging the rounded endplate crest tightly
    const edTop = new THREE.CatmullRomCurve3([
      [s * 0.502, 0.872, -1.74], [s * 0.495, 0.916, -1.87], [s * 0.502, 0.880, -2.00],
    ].map((p) => new THREE.Vector3(...p)));
    g.add(new THREE.Mesh(new THREE.TubeGeometry(edTop, 14, 0.007, 8, false), rosso));
    const ed = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 0.22), shellMat);
    ed.position.set(s * 0.530, 0.68, -1.91); ed.rotation.y = s * Math.PI / 2; g.add(ed);
  }

  // Compact Tucked Rear Crash Structure + Centered Tall Glowing Red Rain Light inside diffuser envelope
  g.add(box(0.112, 0.132, 0.28, carbon, 0, 0.245, -1.76));
  g.add(box(0.088, 0.112, 0.018, black, 0, 0.245, -1.902));
  g.add(box(0.060, 0.092, 0.016, led, 0, 0.245, -1.912));

  return { group: g, drsPivot };
}
