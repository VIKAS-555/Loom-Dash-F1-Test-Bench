// 2026 F1 Project 212 Replica — yellow/carbon livery, deep-undercut sidepods, rear exhaust tunnels, 6-pt harness & GPX wheel (<= 195 lines)
import { createSteeringWheel } from "./rr-wheel.js";
import { buildRRAero } from "./rr-aero.js";
import { buildRRWheels } from "./rr-wheels.js";
import { createCarPBR } from "./rr-pbr.js";
import { createDriverArmIK } from "./rr-ik.js";
import { createProHelmetTex, addBroadcastDetails } from "./rr-detail.js";

export function buildRRCar(THREE, T) {
  const PBR = createCarPBR(THREE);
  const yellow = new THREE.MeshPhysicalMaterial({ map: PBR.paint.map, bumpMap: PBR.paint.bumpMap, bumpScale: 0.006, roughnessMap: PBR.paint.roughnessMap, metalness: 0.56, roughness: 0.24, clearcoat: 1.0, clearcoatRoughness: 0.06, envMapIntensity: 1.75 });
  const accentGold = new THREE.MeshPhysicalMaterial({ color: 0xfacc15, metalness: 0.34, roughness: 0.20, clearcoat: 0.95, clearcoatRoughness: 0.08, envMapIntensity: 1.45 });
  const engMat = yellow;
  const white = new THREE.MeshPhysicalMaterial({ color: 0xf4f7fb, metalness: 0.08, roughness: 0.18, clearcoat: 0.90 });
  const carbon = new THREE.MeshPhysicalMaterial({ map: PBR.twill.map, bumpMap: PBR.twill.bumpMap, bumpScale: 0.012, roughnessMap: PBR.twill.roughnessMap, metalness: 0.44, roughness: 0.36, clearcoat: 0.90, clearcoatRoughness: 0.14, envMapIntensity: 1.55, side: THREE.DoubleSide });
  const carbonSpread = new THREE.MeshPhysicalMaterial({ map: PBR.spread.map, bumpMap: PBR.spread.bumpMap, bumpScale: 0.014, roughnessMap: PBR.spread.roughnessMap, metalness: 0.46, roughness: 0.38, clearcoat: 0.90, clearcoatRoughness: 0.14, envMapIntensity: 1.60 });
  const black = new THREE.MeshStandardMaterial({ color: 0x090b0e, roughness: 0.90 });
  const rubber = new THREE.MeshStandardMaterial({ map: PBR.tire.map, bumpMap: PBR.tire.bumpMap, bumpScale: 0.006, roughnessMap: PBR.tire.roughnessMap, roughness: 0.80, metalness: 0.06, envMapIntensity: 0.85 });
  const sidewall = new THREE.MeshStandardMaterial({ map: PBR.swTex.map, bumpMap: PBR.swTex.bumpMap, bumpScale: 0.008, transparent: true, alphaTest: 0.06, roughness: 0.72, side: THREE.DoubleSide });
  const rimMat = new THREE.MeshStandardMaterial({ color: 0x3b424e, metalness: 0.94, roughness: 0.20, envMapIntensity: 1.85 });
  const chrome = new THREE.MeshStandardMaterial({ color: 0xe6ebf2, metalness: 1.0, roughness: 0.08, envMapIntensity: 2.0 });
  const led = new THREE.MeshStandardMaterial({ color: 0xff1610, emissive: 0xff0a00, emissiveIntensity: 3.6, toneMapped: false });
  const discMat = new THREE.MeshStandardMaterial({ map: T.brakeDisc, metalness: 0.76, roughness: 0.34, emissive: 0xff2b00, emissiveIntensity: 0.05 });
  const visor = new THREE.MeshPhysicalMaterial({ color: 0x0c1624, metalness: 0.95, roughness: 0.04 });
  const helmMat = new THREE.MeshPhysicalMaterial({ map: createProHelmetTex(THREE), metalness: 0.25, roughness: 0.08, clearcoat: 1.0, clearcoatRoughness: 0.04, envMapIntensity: 1.8 });
  const suitMat = new THREE.MeshPhysicalMaterial({ color: 0x1c1f26, roughness: 0.82 });
  const strapMat = new THREE.MeshStandardMaterial({ color: 0x2a2d34, roughness: 0.88 });
  const M = { rosso: accentGold, white, carbon, carbonSpread, black, rubber, sidewall, rimMat, chrome, led, discMat };

  const box = (w, h, d, m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => {
    const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
    o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.castShadow = true; o.receiveShadow = true; return o;
  };
  const rod = (p1, p2, r, m, flat = false) => {
    const a = new THREE.Vector3(...p1), b = new THREE.Vector3(...p2), dv = b.clone().sub(a);
    const o = new THREE.Mesh(new THREE.CylinderGeometry(r, r, dv.length(), 10), m);
    o.position.copy(a).add(b).multiplyScalar(0.5); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dv.normalize());
    if (flat) o.scale.set(1.55, 1.0, 0.34); // flattened aerodynamic carbon airfoil wishbone fairing!
    o.castShadow = true; return o;
  };
  const ellRing = (z, yc, rx, ry, pow = 2.4, n = 26, yFl = null) => Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a);
    let y = yc + Math.sign(sa) * Math.pow(Math.abs(sa), 2 / pow) * ry;
    if (yFl !== null && y < yFl) y = yFl; return [Math.sign(ca) * Math.pow(Math.abs(ca), 2 / pow) * rx, y, z];
  });
  const loftZ = (rings, m) => {
    const seg = rings[0].length, nr = rings.length, pos = [], uv = [], idx = [];
    const avg = (r) => r.reduce((s, p) => [s[0] + p[0] / seg, s[1] + p[1] / seg, s[2] + p[2] / seg], [0, 0, 0]);
    for (let i = 0; i < nr; i++) for (let j = 0; j < seg; j++) {
      const p = rings[i][j]; pos.push(p[0], p[1], p[2]); uv.push(j / seg, 1 - i / Math.max(1, nr - 1));
    }
    const c0 = avg(rings[0]), c1 = avg(rings[nr - 1]), i0 = pos.length / 3; pos.push(...c0); uv.push(0.5, 1);
    const i1 = pos.length / 3; pos.push(...c1); uv.push(0.5, 0);
    let vol = 0;
    const addT = (a, b, c) => {
      idx.push(a, b, c);
      const ax=pos[a*3],ay=pos[a*3+1],az=pos[a*3+2],bx=pos[b*3],by=pos[b*3+1],bz=pos[b*3+2],cx=pos[c*3],cy=pos[c*3+1],cz=pos[c*3+2];
      vol += (ax*(by*cz-bz*cy)+ay*(bz*cx-bx*cz)+az*(bx*cy-by*cx))/6;
    };
    for (let i = 0; i < nr - 1; i++) for (let j = 0; j < seg; j++) {
      const a = i*seg+j, b = i*seg+((j+1)%seg), c = (i+1)*seg+((j+1)%seg), d = (i+1)*seg+j; addT(a,b,c); addT(a,c,d);
    }
    for (let j = 0; j < seg; j++) { addT(i0, (j+1)%seg, j); addT(i1, (nr-1)*seg+j, (nr-1)*seg+((j+1)%seg)); }
    if (vol < 0) for (let k = 0; k < idx.length; k += 3) { const t = idx[k+1]; idx[k+1] = idx[k+2]; idx[k+2] = t; }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    const o = new THREE.Mesh(g, m); o.castShadow = true; o.receiveShadow = true; return o;
  };
  const extX = (yz, xc, th, m) => {
    const s = new THREE.Shape(); yz.forEach(([z, y], i) => i ? s.lineTo(z, y) : s.moveTo(z, y)); s.closePath();
    const g = new THREE.ExtrudeGeometry(s, { depth: th, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.003, bevelSegments: 2 });
    g.center(); const o = new THREE.Mesh(g, m); o.rotation.y = -Math.PI / 2;
    const minZ = Math.min(...yz.map((p)=>p[0])), maxZ = Math.max(...yz.map((p)=>p[0])), minY = Math.min(...yz.map((p)=>p[1])), maxY = Math.max(...yz.map((p)=>p[1]));
    o.position.set(xc, (minY+maxY)*0.5, (minZ+maxZ)*0.5); o.castShadow = true; return o;
  };

  const car = new THREE.Group();
  // Deep grounding floor ambient occlusion shadow + 4 individual tire contact-patch shadows planted on asphalt
  const aoMat = new THREE.MeshBasicMaterial({ map: PBR.floorAO, transparent: true, depthWrite: false, opacity: 0.94, polygonOffset: true, polygonOffsetFactor: -1 });
  const ao = new THREE.Mesh(new THREE.PlaneGeometry(2.38, 4.48), aoMat);
  ao.rotation.x = -Math.PI / 2; ao.position.set(0, 0.017, 0.06); car.add(ao);
  const tAoMat = new THREE.MeshBasicMaterial({ map: PBR.tireAO, transparent: true, depthWrite: false, opacity: 0.96, polygonOffset: true, polygonOffsetFactor: -2 });
  [[-0.80, 1.62, 0.56, 0.86], [0.80, 1.62, 0.56, 0.86], [-0.76, -1.48, 0.70, 0.92], [0.76, -1.48, 0.70, 0.92]].forEach(([tx, tz, tw, tl]) => {
    const tp = new THREE.Mesh(new THREE.PlaneGeometry(tw, tl), tAoMat);
    tp.rotation.x = -Math.PI / 2; tp.position.set(tx, 0.019, tz); car.add(tp);
  });

  // Mount Modular 2026 Aero Package + 18" Forged Y-Spoke Wheels
  const aero = buildRRAero(THREE, M, T, { box, extX }); car.add(aero.group);
  const wh = buildRRWheels(THREE, M, T); car.add(wh.group);

  // WIDE Sculpted 2026 Nose Cone bridging seamlessly into high enclosed monocoque cockpit tub!
  car.add(loftZ([
    ellRing(-0.22, 0.34, 0.34, 0.28, 2.5, 24, 0.092),
    ellRing(0.18, 0.34, 0.34, 0.26, 2.5, 24, 0.092),
  ], yellow));
  car.add(loftZ([
    ellRing(0.840, 0.322, 0.312, 0.206, 2.5, 24, 0.092),
    ellRing(1.06, 0.315, 0.285, 0.195, 2.5, 24, 0.096),
    ellRing(1.38, 0.285, 0.225, 0.172, 2.4, 24, 0.100),
    ellRing(1.82, 0.238, 0.155, 0.118, 2.2, 24),
    ellRing(2.30, 0.176, 0.092, 0.058, 2.1, 24),
    ellRing(2.66, 0.152, 0.054, 0.034, 2.0, 24),
  ], yellow));
  car.add(loftZ([ellRing(2.62, 0.154, 0.055, 0.035, 2.0, 20), ellRing(2.74, 0.146, 0.038, 0.022, 2.0, 20)], black));
  car.add(box(0.008, 0.088, 0.012, carbon, 0, 0.375, 1.56));
  car.add(box(0.048, 0.008, 0.008, chrome, 0, 0.418, 1.57));

  // SCULPTED COHESIVE MONOCOQUE SURVIVAL CELL: continuous curved horseshoe collar + layered bulkhead (zero flat slabs!)
  car.add(box(0.64, 0.044, 1.06, carbon, 0, 0.108, 0.46)); // thick tub floor sealing bottom completely
  car.add(box(0.50, 0.34, 0.065, carbon, 0, 0.290, 0.798)); // clean recessed dark carbon bulkhead behind wheel
  car.add(loftZ([ellRing(0.768, 0.470, 0.268, 0.032, 1.9, 28, 0.462), ellRing(0.840, 0.476, 0.286, 0.038, 2.0, 28, 0.462)], yellow));
  // Single continuous wrap-around horseshoe padded cockpit collar (left side -> curved front cowl -> right side!)
  const collarC = new THREE.CatmullRomCurve3([
    [-0.255, 0.510, 0.10], [-0.278, 0.515, 0.38], [-0.268, 0.498, 0.64], [-0.185, 0.480, 0.752],
    [0, 0.476, 0.764],
    [0.185, 0.480, 0.752], [0.268, 0.498, 0.64], [0.278, 0.515, 0.38], [0.255, 0.510, 0.10],
  ].map((p) => new THREE.Vector3(...p)));
  const collarG = new THREE.TubeGeometry(collarC, 56, 0.042, 14, false);
  const collarM = new THREE.Mesh(collarG, black); collarM.castShadow = true; collarM.receiveShadow = true; car.add(collarM);
  const rimStripe = new THREE.Mesh(new THREE.TubeGeometry(collarC, 48, 0.008, 8, false), accentGold);
  rimStripe.position.y = 0.039; car.add(rimStripe);
  car.add(box(0.32, 0.22, 0.035, carbon, 0, 0.255, 0.21, -0.45));
  const buckle = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.016, 16), chrome);
  buckle.position.set(0, 0.18, 0.49); buckle.rotation.x = 0.3; car.add(buckle);
  for (const s of [-1, 1]) {
    // High curved outer monocoque side shells blending seamlessly into horseshoe collar (zero open road gaps!)
    car.add(loftZ([
      ellRing(0.06, 0.315, 0.088, 0.215, 2.1, 20, 0.10).map(([x, y, z]) => [x + s * 0.295, y, z]),
      ellRing(0.44, 0.325, 0.092, 0.210, 2.1, 20, 0.10).map(([x, y, z]) => [x + s * 0.308, y, z]),
      ellRing(0.84, 0.315, 0.086, 0.195, 2.1, 20, 0.10).map(([x, y, z]) => [x + s * 0.292, y, z]),
    ], yellow));
    // Sculpted inner headrest roll wrapping smoothly along upper side cockpit edge
    car.add(loftZ([ellRing(0.06,0.455,0.038,0.060,1.8,16).map(([x,y,z])=>[x+s*0.232,y,z]), ellRing(0.44,0.452,0.034,0.044,1.8,16).map(([x,y,z])=>[x+s*0.236,y,z]), ellRing(0.70,0.432,0.028,0.032,1.8,16).map(([x,y,z])=>[x+s*0.228,y,z])], black));
    car.add(box(0.068, 0.026, 0.044, carbon, s * 0.20, 0.255, 1.98)); // bullet nose cam pods
    car.add(rod([s * 0.065, 0.38, 0.26], [s * 0.022, 0.19, 0.49], 0.014, strapMat));
    car.add(rod([s * 0.17, 0.20, 0.46], [s * 0.025, 0.18, 0.49], 0.012, strapMat));
  }
  for (const oy of [0.18, 0.205]) car.add(rod([0.215, oy, 0.26], [0.215, oy - 0.02, 0.72], 0.006, chrome));

  // Sleek Continuous 9-Ring Engine Cover + Integrated Roll-Hoop Airbox + Clean Swept Shark-Fin Ridge (NO lumpy tubes!)
  car.add(loftZ([
    ellRing(0.10, 0.505, 0.235, 0.225, 2.4, 36, 0.24),
    ellRing(-0.10, 0.505, 0.258, 0.238, 2.4, 36, 0.20),
    ellRing(-0.34, 0.485, 0.285, 0.235, 2.4, 36, 0.16),
    ellRing(-0.58, 0.448, 0.278, 0.212, 2.4, 36, 0.14),
    ellRing(-0.84, 0.402, 0.238, 0.184, 2.3, 36, 0.12),
    ellRing(-1.10, 0.352, 0.182, 0.156, 2.3, 36, 0.12),
    ellRing(-1.36, 0.305, 0.132, 0.130, 2.2, 36, 0.13),
    ellRing(-1.58, 0.268, 0.092, 0.105, 2.1, 36, 0.14),
    ellRing(-1.74, 0.248, 0.064, 0.082, 2.0, 36),
  ], engMat));
  car.add(box(0.126, 0.086, 0.026, black, 0, 0.652, 0.11));
  car.add(extX([[-0.06,0.70],[-0.34,0.72],[-1.52,0.40],[-1.72,0.34],[-1.76,0.58],[-1.58,0.68],[-0.46,0.79]], 0, 0.018, carbon));
  const finStripe = new THREE.CatmullRomCurve3([[0,0.788,-0.46],[0,0.736,-1.02],[0,0.682,-1.56]].map((p)=>new THREE.Vector3(...p)));
  car.add(new THREE.Mesh(new THREE.TubeGeometry(finStripe, 18, 0.008, 8, false), accentGold));

  // Wide Sculpted "Coke-Bottle" Sidepods: wide intake behind front wheels -> smooth inward rear taper around gearbox!
  const spProf = (xi, xo, z, yb, yt) => Array.from({ length: 16 }, (_, i) => {
    const a = (i / 16) * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a);
    const xm = (xi + xo) * 0.5, rx = Math.abs(xo - xi) * 0.5, ym = (yb + yt) * 0.5, ry = (yt - yb) * 0.5;
    return [xm + Math.sign(ca) * Math.pow(Math.abs(ca), 0.78) * rx, ym + Math.sign(sa) * Math.pow(Math.abs(sa), 0.78) * ry, z];
  });
  for (const s of [-1, 1]) {
    car.add(loftZ([
      spProf(0.22*s, 0.72*s,  0.56, 0.25, 0.49),
      spProf(0.22*s, 0.80*s,  0.30, 0.22, 0.51),
      spProf(0.22*s, 0.81*s,  0.00, 0.19, 0.50),
      spProf(0.21*s, 0.75*s, -0.34, 0.17, 0.45),
      spProf(0.19*s, 0.62*s, -0.68, 0.14, 0.39),
      spProf(0.16*s, 0.46*s, -1.02, 0.13, 0.32),
      spProf(0.12*s, 0.30*s, -1.32, 0.12, 0.26),
      spProf(0.08*s, 0.20*s, -1.52, 0.13, 0.22),
    ], yellow));
    // Sculpted lower diagonal-twill carbon undercut hugging wide floor
    car.add(loftZ([
      spProf(0.20*s, 0.64*s,  0.48, 0.092, 0.26),
      spProf(0.20*s, 0.74*s,  0.04, 0.092, 0.24),
      spProf(0.19*s, 0.66*s, -0.44, 0.092, 0.22),
      spProf(0.15*s, 0.48*s, -0.96, 0.092, 0.19),
      spProf(0.10*s, 0.28*s, -1.38, 0.102, 0.16),
    ], carbon));
    // Sharp electric-gold & white livery shoulder accent sweeping back along sidepod crest
    const spLine = new THREE.CatmullRomCurve3([
      [s*0.66,0.485,0.44],[s*0.76,0.492,0.02],[s*0.68,0.435,-0.46],[s*0.44,0.33,-1.04],[s*0.24,0.255,-1.40],
    ].map((p)=>new THREE.Vector3(...p)));
    car.add(new THREE.Mesh(new THREE.TubeGeometry(spLine, 22, 0.009, 8, false), accentGold));
    const fd = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 0.135), new THREE.MeshBasicMaterial({ map: PBR.decalFlank, transparent: true, alphaTest: 0.05, depthWrite: false, side: THREE.DoubleSide }));
    fd.position.set(s * 0.292, 0.505, -0.52); fd.rotation.y = s * Math.PI / 2; car.add(fd);
    const eb = new THREE.Mesh(new THREE.PlaneGeometry(0.088, 0.088), new THREE.MeshBasicMaterial({ map: PBR.decalE, transparent: true, alphaTest: 0.05, depthWrite: false }));
    eb.rotation.x = -Math.PI / 2; eb.position.set(s * 0.20, 0.535, -0.02); car.add(eb);
    // Deep recessed side air intake + crisp electric-gold top brow lip behind front wheels
    car.add(box(0.32, 0.135, 0.04, black, s*0.48, 0.39, 0.558, 0, s*-0.06));
    car.add(box(0.35, 0.016, 0.05, accentGold, s*0.49, 0.464, 0.560, 0, s*-0.06));
    // Flattened carbon airfoil suspension wishbones anchored cleanly to z=1.62 (front) & z=-1.48 (rear) hubs!
    [[[s*0.18,0.34,1.82],[s*0.64,0.42,1.62]],[[s*0.24,0.36,1.28],[s*0.64,0.42,1.59]],[[s*0.18,0.18,1.78],[s*0.64,0.24,1.61]],[[s*0.24,0.18,1.24],[s*0.64,0.24,1.59]],
     [[s*0.09,0.33,-1.14],[s*0.58,0.44,-1.46]],[[s*0.07,0.31,-1.60],[s*0.58,0.44,-1.50]],[[s*0.09,0.18,-1.16],[s*0.58,0.24,-1.46]],[[s*0.07,0.18,-1.62],[s*0.58,0.24,-1.50]]].forEach(([a,b])=>car.add(rod(a,b,0.024,carbon,true)));
  }
  const helmFin = addBroadcastDetails(THREE, car, { body: yellow, carbon, chrome, gold: accentGold, black });

  // Live 1:1 GPX Steering Wheel Console + Driver + Yellow Halo + T-Cam
  const wheelUI = createSteeringWheel(THREE, T); car.add(wheelUI.group);
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.11, 0.34, 16), suitMat); torso.scale.set(1.15,1,0.78); torso.position.set(0,0.315,0.375); torso.rotation.x=-0.44; car.add(torso);
  const hans = new THREE.Mesh(new THREE.TorusGeometry(0.118, 0.022, 10, 20, Math.PI * 1.15), carbon); hans.rotation.set(Math.PI * 0.45, 0, Math.PI * 0.92); hans.position.set(0, 0.448, 0.355); car.add(hans);
  const hGeo = new THREE.LatheGeometry([new THREE.Vector2(0,-0.105), new THREE.Vector2(0.08,-0.095), new THREE.Vector2(0.112,-0.036), new THREE.Vector2(0.118,0.01), new THREE.Vector2(0.11,0.06), new THREE.Vector2(0.06,0.118), new THREE.Vector2(0,0.126)], 26);
  hGeo.scale(0.88, 1, 1.14);
  const helmGroup = new THREE.Group();
  const helm = new THREE.Mesh(hGeo, helmMat); helm.position.set(0, 0.562, 0.365); helm.rotation.x = 0.08; helmGroup.add(helm);
  const vGeo = new THREE.CylinderGeometry(0.111, 0.113, 0.054, 22, 1, true, -0.82, 1.64); vGeo.scale(0.88, 1, 1.16);
  const vm = new THREE.Mesh(vGeo, visor); vm.position.set(0, 0.576, 0.372); vm.rotation.x = 0.08; helmGroup.add(vm, helmFin);
  car.add(helmGroup);

  // Compact butterfly steering wheel + machined gold quick-release collar + single connected raised airfoil Halo
  const steerCol = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.030, 0.09, 12), carbon);
  steerCol.rotation.x = Math.PI / 2; steerCol.position.set(0, 0.432, 0.760); car.add(steerCol);
  const qrCol = new THREE.Mesh(new THREE.TorusGeometry(0.029, 0.006, 8, 18), accentGold);
  qrCol.position.set(0, 0.432, 0.742); car.add(qrCol);
  const haloMat = new THREE.MeshPhysicalMaterial({ color: 0x161a20, metalness: 0.78, roughness: 0.18, clearcoat: 1.0, clearcoatRoughness: 0.08, envMapIntensity: 1.85 });
  const cuffMat = new THREE.MeshStandardMaterial({ color: 0x15171b, roughness: 0.88 });
  const armIK = createDriverArmIK(THREE, car, suitMat, cuffMat);
  const haloBoss = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.052, 0.072, 16), haloMat);
  haloBoss.position.set(0, 0.520, 1.00); haloBoss.castShadow = true; car.add(haloBoss);
  const pillarC = new THREE.CatmullRomCurve3([[0, 0.495, 1.00], [0, 0.648, 0.945], [0, 0.808, 0.86]].map((p) => new THREE.Vector3(...p)));
  const pillarG = new THREE.TubeGeometry(pillarC, 18, 0.026, 12, false);
  const pPos = pillarG.attributes.position;
  for (let i = 0; i < pPos.count; i++) pPos.setX(i, pPos.getX(i) * 0.56);
  pillarG.computeVertexNormals();
  const pillarM = new THREE.Mesh(pillarG, haloMat); pillarM.castShadow = true; car.add(pillarM);
  const haloArchC = new THREE.CatmullRomCurve3([
    [-0.275, 0.545, 0.08], [-0.285, 0.735, 0.34], [-0.215, 0.812, 0.64],
    [0, 0.808, 0.86],
    [0.215, 0.812, 0.64], [0.285, 0.735, 0.34], [0.275, 0.545, 0.08],
  ].map((p) => new THREE.Vector3(...p)));
  const haloArch = new THREE.Mesh(new THREE.TubeGeometry(haloArchC, 44, 0.030, 14, false), haloMat);
  haloArch.castShadow = true; car.add(haloArch);
  const haloApex = new THREE.Mesh(new THREE.SphereGeometry(0.035, 14, 12), haloMat);
  haloApex.scale.set(1.05, 0.82, 1.32); haloApex.position.set(0, 0.802, 0.86); car.add(haloApex);
  car.add(box(0.032, 0.165, 0.068, black, 0, 0.775, -0.06));
  const tb = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.24, 12), carbon); tb.rotation.z = Math.PI/2; tb.position.set(0, 0.855, -0.06); car.add(tb);

  // Driver body & arms group hidden in Clean Pro-Sim Cockpit view (NO ugly stick arms!)
  const driverBody = new THREE.Group();
  driverBody.add(torso, hans, helmGroup);
  car.add(driverBody);
  return { car, driverBody, helmGroup, armIK, wristSockets: wheelUI.wristSockets, wheels: wh.wheels, steerWheels: wh.steerWheels, blurDiscs: wh.blurDiscs, blurMat: wh.blurMat, steer: wheelUI.group, wheelUI, drsPivot: aero.drsPivot, discMat, led };
}
