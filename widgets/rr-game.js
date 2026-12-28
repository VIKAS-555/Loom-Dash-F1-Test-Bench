// Refactored F1 Simulation Engine — wired to rr-physics (Pacejka/aero/weight transfer), rr-particles (smoke/sparks) & rr-hud-gl (<= 195 lines)
import * as THREE from "https://esm.sh/three@0.170.0";
import { createRRTex } from "./rr-tex.js";
import { buildRRTrack } from "./rr-track.js";
import { buildGLBCar } from "./rr-glb-car.js";
import { createRRAudio } from "./rr-audio.js";
import { createMotionFX } from "./rr-fx.js";
import { loadHDRSky } from "./rr-assets.js";
import { createF1Physics, F1_TUNING } from "./rr-physics.js";
import { createF1Particles } from "./rr-particles.js";
import { createGLTelemetryHUD } from "./rr-hud-gl.js";
import { createSkidMarks } from "./rr-skids.js";

export default function mount(el) {
  const W = el.clientWidth || window.innerWidth, H = el.clientHeight || window.innerHeight;
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.25));
  renderer.setSize(W, H); renderer.autoClear = false;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.00;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  el.appendChild(renderer.domElement);

  const FOG_HEX = 0xe2d8c5;
  const scene = new THREE.Scene(); scene.background = new THREE.Color(FOG_HEX); scene.fog = new THREE.FogExp2(FOG_HEX, 0.0040);
  const camera = new THREE.PerspectiveCamera(36, W / H, 0.12, 1800);
  const sunDir = new THREE.Vector3(-0.56, 0.64, 0.52).normalize();
  const disposeHDR = loadHDRSky(THREE, renderer, scene, FOG_HEX);

  // Crisp high-contrast motorsport sunlight vs darker sky-shadow fill
  scene.add(new THREE.HemisphereLight(0xb2cff2, 0x7c664a, 0.80));
  const sun = new THREE.DirectionalLight(0xfff4e2, 3.15);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { near: 2, far: 160, left: -42, right: 42, top: 42, bottom: -42 });
  sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.025;
  scene.add(sun); scene.add(sun.target);

  const pr = renderer.getPixelRatio();
  const fx = createMotionFX(THREE, renderer, Math.max(1, Math.floor(W * pr)), Math.max(1, Math.floor(H * pr)));
  const T = createRRTex(THREE), track = buildRRTrack(THREE, scene, T), f1 = buildGLBCar(THREE, T), audio = createRRAudio();
  const physics = createF1Physics(), particles = createF1Particles(THREE, scene), hudGL = createGLTelemetryHUD(THREE);
  const skids = createSkidMarks(THREE, scene, F1_TUNING.SKID_MAX_SEGS);
  hudGL.layout(W, H);
  const carPivot = new THREE.Group(); carPivot.add(f1.car); scene.add(carPivot);

  const keys = { up: false, dn: false, lt: false, rt: false, ers: false };
  let phase = "menu", countdown = 0, lights = 0, audioOn = false, camIdx = 0, wheelSpin = 0, totalTime = 0;
  const camPos = new THREE.Vector3(), camLook = new THREE.Vector3(), tPos = new THREE.Vector3(), tLook = new THREE.Vector3();
  const sunWorld = new THREE.Vector3(), sunUV = new THREE.Vector2(), camDir = new THREE.Vector3();
  const eyeLocal = new THREE.Vector3(), lookLocal = new THREE.Vector3();

  const setLights = (n) => track.startLights.forEach((m, i) => { m.emissiveIntensity = i < n ? 2.6 : 0; m.color.setHex(i < n ? 0xff0808 : 0x220202); });
  const resetCar = () => { physics.reset(track); skids.clear(); lights = 0; setLights(0); phase = "countdown"; countdown = 0; };
  const startRace = () => { if (!audioOn) audioOn = audio.setEnabled(true); if (phase === "menu") resetCar(); };
  physics.reset(track);

  const onKey = (e, down) => {
    const k = e.key.toLowerCase();
    if (k === "w" || k === "arrowup") { keys.up = down; if (down && phase === "menu") startRace(); }
    if (k === "s" || k === "arrowdown") keys.dn = down;
    if (k === "a" || k === "arrowleft") keys.lt = down;
    if (k === "d" || k === "arrowright") keys.rt = down;
    if (k === " ") { keys.ers = down; e.preventDefault(); }
    if (down && k === "c") camIdx = (camIdx + 1) % 5;
    if (down && k === "v") camIdx = 1;
    if (down && k === "r") resetCar();
    if (down && k === "m") audioOn = audio.setEnabled(!audioOn);
  };
  const kd = (e) => onKey(e, true), ku = (e) => onKey(e, false);
  const clrKeys = () => { keys.up = keys.dn = keys.lt = keys.rt = keys.ers = false; };
  const onHash = () => {
    const h = (location.hash || "").slice(1);
    if (h === "start") startRace();
    else if (h.startsWith("reset-")) resetCar();
    else if (h.startsWith("cam-")) camIdx = (camIdx + 1) % 5;
    else if (h.startsWith("cockpit-")) camIdx = 1;
    else if (h.startsWith("audio-")) audioOn = audio.setEnabled(h.endsWith("-1"));
  };
  const onResize = () => {
    const nw = el.clientWidth || window.innerWidth, nh = el.clientHeight || window.innerHeight, npr = renderer.getPixelRatio();
    camera.aspect = nw / nh; camera.updateProjectionMatrix(); renderer.setSize(nw, nh);
    fx.resize(Math.max(1, Math.floor(nw * npr)), Math.max(1, Math.floor(nh * npr)));
    hudGL.layout(nw, nh);
  };
  window.addEventListener("keydown", kd); window.addEventListener("keyup", ku); window.addEventListener("blur", clrKeys);
  window.addEventListener("hashchange", onHash); window.addEventListener("resize", onResize);

  const placePose = (dt, thr, brk, off, onKerb) => {
    const p = physics.state();
    // TRUE 100% manual world position & independent compass heading (ZERO auto-steering rails!)
    const wx = p.x, wy = p.y, wz = p.z;
    const fx = Math.sin(p.heading), fz = Math.cos(p.heading);
    const rx = -Math.cos(p.heading), rz = Math.sin(p.heading);
    const fwd = new THREE.Vector3(fx, 0, fz), rgt = new THREE.Vector3(rx, 0, rz);
    const curbJolt = onKerb ? Math.sin(totalTime * 68) * 0.015 : 0;
    const gravJolt = p.surfZone === 4 ? (Math.sin(totalTime * 46) * 0.018 + Math.cos(totalTime * 81) * 0.012) : 0;
    const wallJolt = (p.wallImpact > 0.02 || p.wallScrape > 0.05) ? Math.sin(totalTime * 95) * (p.wallImpact * 0.055 + p.wallScrape * 0.014) : 0;
    const botJolt = p.bottoming > 0.1 ? Math.sin(totalTime * 52) * 0.018 * p.bottoming : 0;

    carPivot.position.set(wx, wy + curbJolt + gravJolt + botJolt, wz);
    carPivot.rotation.order = "YXZ"; carPivot.rotation.y = p.heading; carPivot.rotation.x = p.pitchTrack;
    f1.car.position.y = p.heave; f1.car.rotation.z = p.roll; f1.car.rotation.x = p.pitch;

    // SIGNED forward speed drives wheel rotation (reverse spins tires cleanly BACKWARD!)
    wheelSpin += (p.vFwd * (1 - p.lockF * 0.88)) * dt / 0.355;
    f1.wheels.forEach((w) => { w.rotation.x = wheelSpin; });
    // Visual steering ALWAYS responds smoothly to player steering input (even at 100% brake!)
    f1.steerWheels.forEach((h) => { h.rotation.y = p.steer * 0.45; });
    f1.blurMat.opacity = Math.max(0, Math.min(0.55, (p.kph - 55) / 170));
    f1.steer.rotation.z = -p.steer * 1.72;
    const wb = f1.camTargets.wheelBasePos || { x: 0, y: 0.62, z: 0.28 };
    const whVib = (p.rpm > 11500 ? 0.0008 : 0) + (brk > 0.4 && p.kph > 60 ? 0.0012 : 0) + (onKerb ? 0.0018 : 0);
    f1.steer.position.set(wb.x + Math.sin(totalTime * 90) * whVib, wb.y + Math.cos(totalTime * 76) * whVib, wb.z);
    f1.drsPivot.rotation.x = -p.drsAmt * 0.72;
    // Smooth carbon brake rotor heat: dark steel -> dull red -> bright orange-yellow!
    const bt = p.brakeTemp;
    f1.discMat.emissive.setRGB(Math.min(1, bt * 1.45), Math.max(0, (bt - 0.35) * 0.85), Math.max(0, (bt - 0.72) * 0.32));
    f1.discMat.emissiveIntensity = bt * 3.4;
    f1.led.emissiveIntensity = brk > 0.2 || p.drsAmt > 0.5 ? 5.2 : 1.6 + Math.sin(totalTime * 12) * 0.9;

    // Clean Pro-Sim No-Hands COCKPIT view (100% unobstructed OLED screen & shift LEDs at every steering angle!)
    carPivot.updateMatrixWorld(true);
    const inCockpit = camIdx === 1;
    if (!inCockpit) f1.armIK.solve(f1.wristSockets);
    if (f1.driverBody) f1.driverBody.visible = !inCockpit;
    if (f1.armIK.setVisible) f1.armIK.setVisible(!inCockpit);
    if (f1.extDriverMeshes) f1.extDriverMeshes.forEach((m) => { m.visible = !inCockpit; });
    if (f1.cockpitBody) f1.cockpitBody.visible = inCockpit;
    if (inCockpit && f1.updateArms) f1.updateArms();

    particles.update(dt, wx, wy, wz, fwd, rgt, p);
    skids.update(wx, wy, wz, p.heading, fwd, rgt, p);
    f1.wheelUI.update(totalTime, p.kph, p.gear, p.rpm, thr, brk, p.ers, p.drsAmt > 0.5, off, p.lapTime, p.deltaSec, p.lap, p.tireTemp);
    sun.position.set(wx + sunDir.x * 52, wy + sunDir.y * 52 + 8, wz + sunDir.z * 52); sun.target.position.set(wx, wy, wz);

    // Visceral G-Force Camera Rig following TRUE manual world heading!
    f1.helmGroup.visible = camIdx !== 1;
    const gritVib = Math.sin(totalTime * 54) * 0.0028 * Math.min(1, p.speed / 65);
    const totalVib = gritVib + (curbJolt + gravJolt + botJolt) * 0.65 + wallJolt;
    let fov = 36, snap = dt === 0;
    if (camIdx === 0) {
      // Locked local-space chase rig (max lag strictly < 0.32m; gentle 56->65 deg FOV so car stays planted & large!)
      const spdFrac = Math.min(1, p.kph / 330);
      fov = F1_TUNING.CAM_FOV_BASE + spdFrac * (F1_TUNING.CAM_FOV_MAX - F1_TUNING.CAM_FOV_BASE);
      const lagZ = Math.max(-F1_TUNING.CAM_LAG_MAX_M, Math.min(F1_TUNING.CAM_LAG_MAX_M, p.gLong * 0.055));
      const dist = 5.35 + lagZ;
      const latShift = -Math.max(-0.22, Math.min(0.22, p.gLat * 0.04));
      tPos.set(wx - fx * dist + rx * latShift, wy + 1.56 + Math.max(-0.06, -p.gLong * 0.03) + totalVib, wz - fz * dist + rz * latShift);
      tLook.set(wx + fx * 10.5, wy + 0.78 + Math.min(0.08, -p.gLong * 0.025), wz + fz * 10.5);
      snap = true;
    } else if (camIdx === 1) {
      // Aligned Helmet-Eye Cockpit Cam using loaded GLB steering wheel / driver seat bounds
      fov = 55 + Math.min(1, p.kph / 330) * 3; snap = true;
      const ce = f1.camTargets.cockpitEye, cl = f1.camTargets.cockpitLook;
      eyeLocal.set(ce.x - p.gLat * 0.012, ce.y + totalVib * 0.6 - Math.max(0, -p.gLong * 0.005), ce.z + p.gLong * 0.006);
      lookLocal.set(cl.x + p.steer * 0.22, cl.y + totalVib * 0.3 - Math.max(0, -p.gLong * 0.012), cl.z);
      tPos.copy(f1.car.localToWorld(eyeLocal)); tLook.copy(f1.car.localToWorld(lookLocal));
    } else if (camIdx === 2) {
      // Aligned TV-Pod T-Cam using loaded GLB airbox/roll-hoop & steering wheel bounds
      fov = 52 + Math.min(1, p.kph / 330) * 6; snap = true;
      const te = f1.camTargets.tcamEye, tl = f1.camTargets.tcamLook;
      eyeLocal.set(te.x, te.y + totalVib * 0.4, te.z); lookLocal.set(tl.x + p.steer * 0.16, tl.y, tl.z);
      tPos.copy(f1.car.localToWorld(eyeLocal)); tLook.copy(f1.car.localToWorld(lookLocal));
    } else if (camIdx === 3) {
      fov = 54 + (p.speed / 98) * 8; snap = true;
      const ne = f1.camTargets.noseEye, nl = f1.camTargets.noseLook;
      eyeLocal.set(ne.x, ne.y + totalVib * 0.5, ne.z); lookLocal.set(nl.x, nl.y, nl.z);
      tPos.copy(f1.car.localToWorld(eyeLocal)); tLook.copy(f1.car.localToWorld(lookLocal));
    } else {
      fov = 34; const sway = Math.sin(totalTime * 0.28) * 0.5;
      tPos.set(wx - fx * 6.5 + rx * (3.0 + sway), wy + 1.24, wz - fz * 6.5 + rz * (3.0 + sway));
      tLook.set(wx + fx * 1.0, wy + 0.54, wz + fz * 1.0);
    }
    if (snap) { camPos.copy(tPos); camLook.copy(tLook); }
    else { camPos.lerp(tPos, Math.min(1, dt * (camIdx === 0 ? 7.2 : 3.2))); camLook.lerp(tLook, Math.min(1, dt * 11)); }
    camera.fov += (fov - camera.fov) * Math.min(1, snap ? 1 : dt * 6);
    camera.updateProjectionMatrix(); camera.position.copy(camPos); camera.lookAt(camLook);
    if (camIdx === 0) camera.rotateZ(-p.gLat * 0.012);
    if (camIdx === 1) camera.rotateZ(-p.gLat * 0.020 + p.roll * 0.50);
    hudGL.update(totalTime, p, thr, brk, camIdx !== 1);
  };

  placePose(0, 0, 0, false, false);
  let lastT = performance.now(), raf = 0, prevImp = 0;
  const tick = (now) => {
    raf = requestAnimationFrame(tick);
    const dt = Math.min(0.05, (now - lastT) / 1000); lastT = now; totalTime += dt;
    const thr = keys.up ? 1 : 0, brk = keys.dn ? 1 : 0;
    const stIn = (keys.lt ? 1 : 0) - (keys.rt ? 1 : 0);

    if (phase === "countdown") {
      countdown += dt; const n = Math.min(5, Math.floor(countdown / 0.55) + 1);
      if (countdown < 2.95) { if (n !== lights) { lights = n; setLights(n); } }
      else { lights = 0; setLights(0); phase = "racing"; }
      physics.step(dt, { thr, brk: 1, stIn: 0, ersBtn: false, racing: false }, track);
      placePose(dt, thr, 1, false, false);
    } else if (phase === "racing") {
      const res = physics.step(dt, { thr, brk, stIn, ersBtn: keys.ers, racing: true }, track);
      const p = physics.state();
      if (p.wallImpact > 0.25 && prevImp <= 0.12) audio.impactThud(p.wallImpact);
      prevImp = p.wallImpact;
      placePose(dt, thr, brk, res.off, res.onKerb);
      audio.update(p.rpm, p.gear, thr, brk, res.ersBoost, Math.abs(p.vLat) / 14 + p.lockF * 0.8 + p.wheelspin * 0.5, res.kph, res.onKerb, p.surfZone, p.wallScrape);
    } else placePose(dt, thr, brk, false, false);

    const p = physics.state();
    sunWorld.copy(camera.position).addScaledVector(sunDir, 200).project(camera);
    sunUV.set(sunWorld.x * 0.5 + 0.5, sunWorld.y * 0.5 + 0.5);
    camera.getWorldDirection(camDir);
    const rayAmt = Math.max(0, camDir.dot(sunDir)) * 0.10;
    const blurAmt = camIdx === 1 ? 0 : Math.max(0, (p.kph - 110) / 250) * 0.044;
    renderer.clear();
    fx.render(scene, camera, blurAmt, sunUV, rayAmt);
    renderer.clearDepth();
    renderer.render(hudGL.scene, hudGL.cam);
  };
  raf = requestAnimationFrame(tick);

  return () => {
    cancelAnimationFrame(raf);
    window.removeEventListener("keydown", kd); window.removeEventListener("keyup", ku); window.removeEventListener("blur", clrKeys);
    window.removeEventListener("hashchange", onHash); window.removeEventListener("resize", onResize);
    skids.dispose(); particles.dispose(); hudGL.dispose(); fx.dispose(); audio.dispose(); disposeHDR(); renderer.dispose();
  };
}
