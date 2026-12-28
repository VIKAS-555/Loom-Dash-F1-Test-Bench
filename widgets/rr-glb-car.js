// Animated FetchCFD GLB F1 Car — splits all 4 tires (FL/FR/RL/RR) + wheel covers + LEDs, integrates Ferrari-style rr-cockpit-kit (butterfly wheel, dials, OLED/LEDs, crimson Nomex gloves/forearms/legs)
import { GLTFLoader } from "https://esm.sh/three@0.170.0/examples/jsm/loaders/GLTFLoader.js";
import { createCarPBR } from "./rr-pbr.js";
import { createCockpitKit } from "./rr-cockpit-kit.js";

export function buildGLBCar(THREE, T) {
  const PBR = createCarPBR(THREE);
  const kit = createCockpitKit(THREE, PBR);
  const car = new THREE.Group();
  const ao = new THREE.Mesh(
    new THREE.PlaneGeometry(2.50, 5.60),
    new THREE.MeshBasicMaterial({ map: T.ao, transparent: true, depthWrite: false, opacity: 0.92, polygonOffset: true, polygonOffsetFactor: -1 })
  );
  ao.rotation.x = -Math.PI / 2; ao.position.set(0, 0.017, 0); car.add(ao);

  const driverBody = new THREE.Group(), helmGroup = new THREE.Group(), drsPivot = new THREE.Group();
  const cockpitWheelGroup = new THREE.Group();
  const blurMat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0 });
  const discMat = new THREE.MeshStandardMaterial({ color: 0x333333, emissive: 0xff2b00, emissiveIntensity: 0 });
  const led = new THREE.MeshStandardMaterial({ color: 0xff1a00, emissive: 0xff1a00, emissiveIntensity: 3.0, toneMapped: false });
  const wheels = [], steerWheels = [], ledMats = [], rainMats = [], extDriverMeshes = [];
  const armIK = { solve: () => {}, setVisible: () => {} };
  car.add(driverBody, helmGroup, cockpitWheelGroup, kit.cockpitBody, drsPivot);

  kit.wheelOverlay.visible = false; kit.cockpitBody.visible = false;
  cockpitWheelGroup.add(kit.wheelOverlay);

  const wheelUI = {
    group: cockpitWheelGroup, wristSockets: [],
    update(t, speedKph, gear, rpm, thr, brk, ers, drsOpen, offTrack, lapTime = 0, deltaSec = 0, lap = 1, tireTemp = null) {
      kit.updateOLED(t, speedKph, gear, rpm, thr, brk, ers, drsOpen, offTrack, deltaSec, lap, tireTemp);
      const normRpm = Math.max(0, Math.min(1, (rpm - 5500) / 8000));
      const optFlash = rpm > 12800 && (Math.floor(t * 16) % 2 === 0);
      const ledCol = optFlash ? 0x0077ff : (normRpm > 0.72 ? 0xff1a00 : (normRpm > 0.25 ? 0x00ff33 : 0xff1a00));
      ledMats.forEach((m) => { m.emissive.setHex(ledCol); m.emissiveIntensity = optFlash ? 3.8 : 2.2 + normRpm * 1.4; });
      const rainFlash = (brk > 0.2 || drsOpen || ers < 98) && (Math.floor(t * 10) % 2 === 0);
      const rainE = brk > 0.2 ? 4.4 : (rainFlash ? 3.5 : 1.8);
      rainMats.forEach((m) => { m.emissive.setHex(0xff1000); m.emissiveIntensity = rainE; });
    },
  };

  const camTargets = {
    cockpitEye: new THREE.Vector3(0, 0.78, -0.18), cockpitLook: new THREE.Vector3(0, 0.56, 2.8),
    tcamEye: new THREE.Vector3(0, 1.12, -0.45), tcamLook: new THREE.Vector3(0, 0.56, 3.2),
    noseEye: new THREE.Vector3(0, 0.36, 2.25), noseLook: new THREE.Vector3(0, 0.30, 8.2),
    wheelBasePos: new THREE.Vector3(0, 0.62, 0.28), ready: false,
  };

  // Transform BufferGeometry cleanly into car-local space & split triangles into FL/FR/RL/RR quadrants
  const splitByQuadrant = (mesh) => {
    const g = mesh.geometry.clone(); g.applyMatrix4(mesh.matrixWorld);
    const ng = g.index ? g.toNonIndexed() : g;
    const pos = ng.attributes.position, nrm = ng.attributes.normal, uv = ng.attributes.uv;
    const buckets = { FL: { p: [], n: [], u: [] }, FR: { p: [], n: [], u: [] }, RL: { p: [], n: [], u: [] }, RR: { p: [], n: [], u: [] } };
    for (let i = 0; i < pos.count; i += 3) {
      const cx = (pos.getX(i) + pos.getX(i + 1) + pos.getX(i + 2)) / 3;
      const cz = (pos.getZ(i) + pos.getZ(i + 1) + pos.getZ(i + 2)) / 3;
      const key = (cz > 0 ? "F" : "R") + (cx > 0 ? "L" : "R");
      const b = buckets[key];
      for (let k = 0; k < 3; k++) {
        const j = i + k; b.p.push(pos.getX(j), pos.getY(j), pos.getZ(j));
        if (nrm) b.n.push(nrm.getX(j), nrm.getY(j), nrm.getZ(j));
        if (uv) b.u.push(uv.getX(j), uv.getY(j));
      }
    }
    const out = {};
    for (const [k, b] of Object.entries(buckets)) {
      if (!b.p.length) continue;
      const bg = new THREE.BufferGeometry();
      bg.setAttribute("position", new THREE.Float32BufferAttribute(b.p, 3));
      if (b.n.length) bg.setAttribute("normal", new THREE.Float32BufferAttribute(b.n, 3));
      if (b.u.length) bg.setAttribute("uv", new THREE.Float32BufferAttribute(b.u, 2));
      out[k] = bg;
    }
    return out;
  };

  // Override raw red interior/aero materials to realistic motorsport PBR finishes
  const applyMaterials = (mesh) => {
    const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    mats.forEach((m) => {
      if (!m) return;
      const nm = m.name || "";
      if (nm === "Rightupperarm1Mtl.001") {
        m.map = kit.nomexMat.map; m.bumpMap = kit.nomexMat.bumpMap; m.bumpScale = 0.006;
        m.color.set(0xffffff); m.roughness = 0.88; m.metalness = 0.0;
      } else if (nm === "Righthand1Mtl.001") {
        m.map = kit.gloveMat.map; m.bumpMap = kit.gloveMat.bumpMap; m.bumpScale = 0.006;
        m.color.set(0xffffff); m.roughness = 0.86; m.metalness = 0.0;
      } else if (nm === "Aero1Mtl.001" || nm === "Aero2Mtl.001") {
        m.map = PBR.twill.map; m.bumpMap = PBR.twill.bumpMap; m.bumpScale = 0.012;
        m.color.set(0x525660); m.roughness = 0.38; m.metalness = 0.25; m.envMapIntensity = 1.35;
      } else if (nm === "Cover1Mtl.001") {
        m.color.set(0x121215); m.roughness = 0.45; m.metalness = 0.32; m.envMapIntensity = 1.25;
      } else if (nm === "Meshpart1Mtl.001") {
        m.map = PBR.twill.map; m.bumpMap = PBR.twill.bumpMap; m.bumpScale = 0.010;
        m.color.set(0x454952); m.roughness = 0.36; m.metalness = 0.28; m.envMapIntensity = 1.25;
      } else if (nm === "Part1Mtl.001" || nm === "Meshesmcledgears0011Mtl.001") {
        m.map = null; m.color.set(0xff1800); m.emissive = new THREE.Color(0xff1000);
        m.emissiveIntensity = 3.2; m.roughness = 0.22; m.metalness = 0.1; m.toneMapped = false; rainMats.push(m);
      } else if (nm === "Wheeldecal1Mtl.001") {
        m.color.set(0x181a1e); m.roughness = 0.88; m.metalness = 0.02; m.envMapIntensity = 0.45;
      } else if (nm === "Wheeldecal2Mtl.001") {
        m.roughness = 0.78; m.metalness = 0.0; m.envMapIntensity = 0.42;
      } else if (nm === "Led1Mtl.001") {
        m.color.set(0x0b0e12); m.emissive.set(0xff1a00); m.emissiveIntensity = 3.0; m.toneMapped = false; ledMats.push(m);
      } else if (nm === "Livery1Mtl.001") {
        m.roughness = Math.min(m.roughness, 0.32); m.envMapIntensity = 1.45;
      }
      m.needsUpdate = true;
    });
  };

  new GLTFLoader().load("./public/models/f1_car.glb", (gltf) => {
    const inner = new THREE.Group(); inner.rotation.x = -Math.PI / 2; inner.add(gltf.scene);
    const mid = new THREE.Group(); mid.rotation.y = -Math.PI / 2; mid.add(inner);
    mid.updateMatrixWorld(true);
    const rawSz = new THREE.Box3().setFromObject(mid).getSize(new THREE.Vector3());
    mid.scale.setScalar(5.5 / Math.max(0.001, Math.max(rawSz.x, rawSz.y, rawSz.z)));
    mid.updateMatrixWorld(true);
    const sBox = new THREE.Box3().setFromObject(mid), sCtr = sBox.getCenter(new THREE.Vector3());
    mid.position.set(-sCtr.x, -sBox.min.y, -sCtr.z); mid.updateMatrixWorld(true);

    const toWheelSplit = [], toCockpit = [];
    let tireMesh = null, swMesh = null, topY = 1.12;
    gltf.scene.traverse((obj) => {
      if (!obj.isMesh) return;
      obj.castShadow = true; obj.receiveShadow = true; applyMaterials(obj);
      const nm = (Array.isArray(obj.material) ? obj.material[0]?.name : obj.material?.name) || "";
      const mb = new THREE.Box3().setFromObject(obj); topY = Math.max(topY, mb.max.y);
      if (["Wheeldecal1Mtl.001", "Wheeldecal2Mtl.001", "Cover1Mtl.001", "Led1Mtl.001"].includes(nm)) {
        toWheelSplit.push(obj); if (nm === "Wheeldecal1Mtl.001") tireMesh = obj;
      } else if (nm === "Rightupperarm1Mtl.001" || nm === "Righthand1Mtl.001") {
        // Shown in exterior views with crimson Nomex; hidden in COCKPIT (replaced by IK-aimed rr-cockpit-kit arms/gloves/legs)
        extDriverMeshes.push(obj);
      } else if (nm === "Meshpart1Mtl.001") {
        // Center cockpitWheelGroup strictly on the cockpit steering wheel (Object_8) + live OLED & shift LEDs
        toCockpit.push(obj); swMesh = obj;
      }
    });

    // Build true FL/FR/RL/RR wheel pivots centered on real tire Box3 centers!
    const wheelPivots = {}, diagWheels = {};
    if (tireMesh) {
      const tSplits = splitByQuadrant(tireMesh);
      ["FL", "FR", "RL", "RR"].forEach((k) => {
        if (!tSplits[k]) return;
        tSplits[k].computeBoundingBox();
        const c = tSplits[k].boundingBox.getCenter(new THREE.Vector3());
        const steerP = new THREE.Group(), spinP = new THREE.Group();
        steerP.position.copy(c); steerP.add(spinP); car.add(steerP);
        wheelPivots[k] = { steerP, spinP, center: c };
        diagWheels[k] = { tris: tSplits[k].attributes.position.count / 3, center: c.toArray().map((v) => +v.toFixed(3)) };
        wheels.push(spinP); if (k.startsWith("F")) steerWheels.push(steerP);
      });
    }
    toWheelSplit.forEach((m) => {
      const splits = splitByQuadrant(m);
      Object.entries(splits).forEach(([k, bg]) => {
        const pv = wheelPivots[k]; if (!pv) return;
        bg.translate(-pv.center.x, -pv.center.y, -pv.center.z);
        const sub = new THREE.Mesh(bg, m.material); sub.castShadow = true; sub.receiveShadow = true;
        pv.spinP.add(sub);
      });
      m.visible = false;
    });

    // Group steering wheel + hands + arms + live OLED inside cockpitWheelGroup pivoted at wheel center!
    const swC = new THREE.Vector3(0, 0.62, 0.28);
    if (swMesh) {
      const sb = new THREE.Box3().setFromObject(swMesh); sb.getCenter(swC);
      toCockpit.forEach((m) => {
        const g = m.geometry.clone(); g.applyMatrix4(m.matrixWorld);
        g.translate(-swC.x, -swC.y, -swC.z);
        const sub = new THREE.Mesh(g, m.material); sub.castShadow = true; sub.receiveShadow = true;
        cockpitWheelGroup.add(sub); m.visible = false;
      });
      cockpitWheelGroup.position.copy(swC);
      kit.cockpitBody.position.copy(swC);
      kit.wheelOverlay.visible = true;
    }
    car.add(mid);
    // Center rear FIA rain-light LED matrix flush on rear crash-structure tip (pulses with braking / ERS / DRS)
    const rMat = new THREE.MeshStandardMaterial({ color: 0xff1800, emissive: 0xff1000, emissiveIntensity: 3.4, roughness: 0.2, toneMapped: false });
    const rearZ = new THREE.Box3().setFromObject(mid).min.z;
    const rBox = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.105, 0.022), rMat);
    rBox.position.set(0, 0.38, rearZ + 0.012); car.add(rBox); rainMats.push(rMat);
    camTargets.wheelBasePos.copy(swC);
    camTargets.cockpitEye.set(swC.x, swC.y + 0.145, swC.z - 0.51);
    camTargets.cockpitLook.set(swC.x, swC.y - 0.068, swC.z + 2.45);
    camTargets.tcamEye.set(0, Math.min(1.22, topY - 0.06), swC.z - 0.72);
    camTargets.tcamLook.set(0, swC.y - 0.06, swC.z + 3.0);
    camTargets.ready = true;
    console.log("[f1_car.glb] Split & rigged:", { wheels: diagWheels, cockpitWheelCenter: swC.toArray().map((v) => +v.toFixed(3)) });
  }, undefined, (err) => console.error("[f1_car.glb] Load error:", err));

  return {
    car, driverBody, helmGroup, armIK, wristSockets: [], wheels, steerWheels, blurDiscs: [], blurMat,
    steer: cockpitWheelGroup, wheelUI, drsPivot, discMat, led, camTargets,
    cockpitBody: kit.cockpitBody, extDriverMeshes, updateArms: kit.updateArms,
  };
}
