// Analytic Two-Bone Arm IK Solver + Sculpted Racing Gloves & Nomex Sleeves locked to wheel sockets at ANY angle (<= 112 lines)
export function createDriverArmIK(THREE, parentCar, suitMat, cuffMat) {
  const UP = new THREE.Vector3(0, 1, 0);
  const L1 = 0.24, L2 = 0.22;
  const arms = [], gloves = [];

  const goldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.45, metalness: 0.25 });
  const knuckleMat = new THREE.MeshPhysicalMaterial({ color: 0x16191f, roughness: 0.28, metalness: 0.45, clearcoat: 0.8 });
  const gloveMat = new THREE.MeshStandardMaterial({ color: 0x1b1f26, roughness: 0.88, metalness: 0.04 });

  const mkLimb = (rTop, rBot, mat) => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBot, 1, 14), mat);
    m.castShadow = true; parentCar.add(m); return m;
  };
  const mkJoint = (r, mat) => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 10), mat);
    parentCar.add(m); return m;
  };
  const mkGlove = (side) => {
    const gg = new THREE.Group();
    // Ergonomic matte dark suede/Nomex racing glove wrapped tightly around 9-and-3 pistol grip
    const palm = new THREE.Mesh(new THREE.SphereGeometry(0.028, 14, 12), gloveMat);
    palm.scale.set(0.76, 1.32, 0.88); palm.position.set(side * 0.008, 0.0, -0.012); gg.add(palm);
    const kn = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.044, 0.014), knuckleMat);
    kn.position.set(side * 0.014, 0.004, -0.024); kn.rotation.y = side * 0.25; gg.add(kn);
    // Four contoured fingers curling smoothly over front (+Z) of grip
    for (let f = 0; f < 4; f++) {
      const fi = new THREE.Mesh(new THREE.CapsuleGeometry(0.0072, 0.024, 6, 8), gloveMat);
      fi.rotation.x = Math.PI * 0.46; fi.rotation.z = side * 0.18;
      fi.position.set(side * -0.004, 0.021 - f * 0.014, 0.016);
      gg.add(fi);
    }
    // Natural thumb resting inward over grip edge toward button cluster
    const th = new THREE.Mesh(new THREE.CapsuleGeometry(0.0082, 0.022, 6, 8), gloveMat);
    th.rotation.set(0.28, 0, side * 0.85);
    th.position.set(-side * 0.014, 0.026, -0.006);
    gg.add(th);
    // Sleek dark carbon-trimmed racing wrist cuff blending straight into forearm
    const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.030, 0.034, 14), cuffMat);
    cuff.rotation.x = Math.PI * 0.44; cuff.rotation.z = -side * 0.20;
    cuff.position.set(side * 0.012, -0.024, -0.032); gg.add(cuff);
    const trim = new THREE.Mesh(new THREE.TorusGeometry(0.027, 0.0028, 8, 18), goldMat);
    trim.rotation.x = Math.PI * 0.44; trim.rotation.y = -side * 0.16;
    trim.position.set(side * 0.012, -0.018, -0.028); gg.add(trim);
    return gg;
  };

  for (const side of [1, -1]) {
    const shoulder = new THREE.Vector3(side * 0.168, 0.365, 0.365);
    const pole = new THREE.Vector3(side * 0.74, -0.52, 0.42).normalize();
    const gl = mkGlove(side);
    gloves.push(gl);
    arms.push({
      side, shoulder, pole,
      upper: mkLimb(0.036, 0.044, suitMat),
      elbowJ: mkJoint(0.036, suitMat),
      fore: mkLimb(0.027, 0.035, suitMat),
      wristJ: mkJoint(0.025, cuffMat),
    });
  }

  const d = new THREE.Vector3(), dir = new THREE.Vector3(), pProj = new THREE.Vector3();
  const bendDir = new THREE.Vector3(), elbow = new THREE.Vector3(), tmpW = new THREE.Vector3();
  const tmpM = new THREE.Vector3(), tmpV = new THREE.Vector3();
  let attached = false;

  const placeSeg = (mesh, a, b) => {
    tmpM.addVectors(a, b).multiplyScalar(0.5);
    tmpV.subVectors(b, a);
    const len = Math.max(0.01, tmpV.length());
    mesh.position.copy(tmpM);
    mesh.scale.set(1, len, 1);
    mesh.quaternion.setFromUnitVectors(UP, tmpV.divideScalar(len));
  };

  const solve = (sockets) => {
    if (!attached) {
      // Mount sculpted racing gloves directly as children of the wheel's spinning wrist sockets!
      for (let i = 0; i < 2; i++) sockets[i].add(gloves[i]);
      attached = true;
    }
    for (let i = 0; i < 2; i++) {
      const a = arms[i], sock = sockets[i];
      sock.getWorldPosition(tmpW);
      parentCar.worldToLocal(tmpW);
      const reach = tmpW.z - a.shoulder.z;
      const sh = d.copy(a.shoulder);
      sh.z += Math.max(0, reach - 0.34) * 0.35;
      dir.subVectors(tmpW, sh);
      const maxLen = L1 + L2 - 0.008;
      const dist = Math.max(0.08, Math.min(maxLen, dir.length()));
      dir.normalize();
      const cosA = Math.max(-1, Math.min(1, (L1 * L1 + dist * dist - L2 * L2) / (2 * L1 * dist)));
      const sinA = Math.sqrt(Math.max(0, 1 - cosA * cosA));
      pProj.copy(a.pole).addScaledVector(dir, -a.pole.dot(dir));
      bendDir.copy(pProj.lengthSq() > 1e-5 ? pProj.normalize() : new THREE.Vector3(a.side, -1, 0).normalize());
      elbow.copy(sh).addScaledVector(dir, L1 * cosA).addScaledVector(bendDir, L1 * sinA);
      placeSeg(a.upper, sh, elbow);
      a.elbowJ.position.copy(elbow);
      placeSeg(a.fore, elbow, tmpW);
      a.wristJ.position.copy(tmpW);
    }
  };

  const setVisible = (v) => {
    arms.forEach((a) => { a.upper.visible = v; a.elbowJ.visible = v; a.fore.visible = v; a.wristJ.visible = v; });
    gloves.forEach((gl) => { gl.visible = v; });
  };
  return { solve, setVisible };
}
