// Persistent Tire Skid Marks — rolling ring buffer on asphalt plane (locked 60 FPS, zero GC)
export function createSkidMarks(THREE, scene, maxSegs = 420) {
  const geo = new THREE.PlaneGeometry(0.24, 0.56);
  geo.rotateX(-Math.PI / 2);
  const mat = new THREE.MeshBasicMaterial({
    color: 0x0c0d10, transparent: true, opacity: 0.34,
    depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -3,
  });
  const mesh = new THREE.InstancedMesh(geo, mat, maxSegs);
  mesh.frustumCulled = false;
  const dummy = new THREE.Object3D();
  const cArr = new Float32Array(maxSegs);
  dummy.position.set(0, -999, 0); dummy.updateMatrix();
  for (let i = 0; i < maxSegs; i++) mesh.setMatrixAt(i, dummy.matrix);
  mesh.instanceMatrix.needsUpdate = true;
  scene.add(mesh);

  let head = 0;
  const col = new THREE.Color();
  const lastTire = [null, null, null, null];
  const wheelOff = [
    [ 0.80,  1.62], [-0.80,  1.62],
    [ 0.76, -1.48], [-0.76, -1.48],
  ];

  const stamp = (wx, wy, wz, yaw, intensity) => {
    const i = head++ % maxSegs;
    dummy.position.set(wx, wy + 0.014, wz);
    dummy.rotation.set(0, yaw, 0);
    const sc = 0.65 + intensity * 0.55;
    dummy.scale.set(0.85 + intensity * 0.35, 1, sc);
    dummy.updateMatrix();
    mesh.setMatrixAt(i, dummy.matrix);
    const v = 0.04 + (1 - Math.min(1, intensity)) * 0.08;
    col.setRGB(v, v, v + 0.01);
    mesh.setColorAt(i, col);
    cArr[i] = intensity;
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  };

  const update = (wx, wy, wz, heading, fwd, rgt, phys) => {
    if (phys.speed < 6 || phys.surfZone >= 3) { lastTire.fill(null); return; }
    const frontMark = phys.lockF > 0.28 || (Math.abs(phys.gLat) > 3.1 && phys.kph > 75);
    const rearMark = phys.wheelspin > 0.28 || (Math.abs(phys.gLat) > 2.9 && phys.kph > 65);
    for (let k = 0; k < 4; k++) {
      const active = k < 2 ? frontMark : rearMark;
      if (!active) { lastTire[k] = null; continue; }
      const [ox, oz] = wheelOff[k];
      const tx = wx + rgt.x * -ox + fwd.x * oz;
      const tz = wz + rgt.z * -ox + fwd.z * oz;
      const prev = lastTire[k];
      if (!prev || Math.hypot(tx - prev[0], tz - prev[1]) > 0.42) {
        const amt = k < 2 ? Math.max(phys.lockF, Math.abs(phys.gLat) / 5) : Math.max(phys.wheelspin, Math.abs(phys.gLat) / 5);
        stamp(tx, wy, tz, heading, Math.min(1, amt));
        lastTire[k] = [tx, tz];
      }
    }
  };

  const clear = () => {
    dummy.position.set(0, -999, 0); dummy.scale.set(1, 1, 1); dummy.updateMatrix();
    for (let i = 0; i < maxSegs; i++) mesh.setMatrixAt(i, dummy.matrix);
    mesh.instanceMatrix.needsUpdate = true; lastTire.fill(null); head = 0;
  };

  return { update, clear, dispose() { geo.dispose(); mat.dispose(); } };
}
