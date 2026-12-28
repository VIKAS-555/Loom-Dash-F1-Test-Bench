// F1 25 Broadcast-Quality T-Cam Details: orange-white geometric helmet, wide dual-stay aero mirrors, nose livery & brake-duct upright suspension shrouds
export function createProHelmetTex(THREE) {
  const c = document.createElement("canvas"); c.width = 1024; c.height = 512;
  const g = c.getContext("2d");
  // Glossy crisp pure white shell base
  g.fillStyle = "#f4f6fa"; g.fillRect(0, 0, 1024, 512);
  // Bold geometric orange-red racing crown & symmetric chevron/lion motif (high-contrast F1 25 look!)
  g.fillStyle = "#ff3a12";
  g.beginPath(); g.ellipse(512, 165, 340, 138, 0, 0, Math.PI * 2); g.fill();
  g.fillStyle = "#f4f6fa";
  // Sharp symmetric angular racing crown cutouts
  for (const s of [-1, 1]) {
    g.beginPath();
    g.moveTo(512, 82); g.lineTo(512 + s * 96, 126); g.lineTo(512 + s * 56, 178);
    g.lineTo(512 + s * 140, 212); g.lineTo(512 + s * 78, 250); g.lineTo(512, 206);
    g.closePath(); g.fill();
    // Flank speed stripes sweeping back from visor
    g.fillStyle = "#ff3a12";
    g.beginPath(); g.moveTo(512 + s * 180, 320); g.lineTo(512 + s * 460, 255); g.lineTo(512 + s * 460, 295); g.lineTo(512 + s * 180, 365); g.closePath(); g.fill();
    g.fillStyle = "#161a24";
    g.beginPath(); g.moveTo(512 + s * 160, 365); g.lineTo(512 + s * 440, 305); g.lineTo(512 + s * 440, 328); g.lineTo(512 + s * 160, 388); g.closePath(); g.fill();
    g.fillStyle = "#f4f6fa";
  }
  // Central dark crest pin-stripe + subtle front number accent
  g.fillStyle = "#141820"; g.fillRect(0, 438, 1024, 74);
  g.fillStyle = "#ff3a12"; g.fillRect(0, 424, 1024, 14);
  g.fillStyle = "#facc15"; g.font = "900 44px 'Space Grotesk', sans-serif"; g.textAlign = "center"; g.textBaseline = "middle";
  g.fillText("212", 512, 475);
  const t = new THREE.CanvasTexture(c); t.anisotropy = 8; t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function addBroadcastDetails(THREE, car, M) {
  const { body, carbon, chrome, gold, black } = M;
  const rod = (p1, p2, r, m, flat = false) => {
    const a = new THREE.Vector3(...p1), b = new THREE.Vector3(...p2), dv = b.clone().sub(a);
    const o = new THREE.Mesh(new THREE.CylinderGeometry(r, r, dv.length(), 10), m);
    o.position.copy(a).add(b).multiplyScalar(0.5);
    o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dv.normalize());
    if (flat) o.scale.set(1.55, 1.0, 0.34);
    o.castShadow = true; return o;
  };
  const mirrorGlass = new THREE.MeshPhysicalMaterial({ color: 0x9bb8d4, metalness: 1.0, roughness: 0.03, envMapIntensity: 2.4 });

  // 1) Wide Sculpted Trapezoidal Aero Wing Mirrors with Dual Horizontal + Vertical Stays & Reflective Glass
  for (const s of [-1, 1]) {
    // Upper horizontal wing stay + lower curved vertical aero pylon bolted flush to sidepod shoulder
    car.add(rod([s * 0.27, 0.455, 0.62], [s * 0.50, 0.495, 0.63], 0.011, carbon, true));
    car.add(rod([s * 0.40, 0.395, 0.62], [s * 0.52, 0.490, 0.63], 0.010, carbon, true));
    const pod = new THREE.Group(); pod.position.set(s * 0.555, 0.505, 0.63);
    // Outer shrouded carbon aero casing + upper vane arch
    const shell = new THREE.Mesh(new THREE.BoxGeometry(0.155, 0.068, 0.088), body); shell.castShadow = true; pod.add(shell);
    const topVane = new THREE.Mesh(new THREE.BoxGeometry(0.168, 0.010, 0.104), carbon); topVane.position.y = 0.044; pod.add(topVane);
    const outFin = new THREE.Mesh(new THREE.BoxGeometry(0.010, 0.078, 0.096), carbon); outFin.position.x = s * 0.080; pod.add(outFin);
    const trim = new THREE.Mesh(new THREE.BoxGeometry(0.152, 0.008, 0.012), gold); trim.position.set(0, -0.028, 0.046); pod.add(trim);
    const lens = new THREE.Mesh(new THREE.PlaneGeometry(0.132, 0.048), mirrorGlass);
    lens.position.set(0, 0.002, -0.045); lens.rotation.y = Math.PI; pod.add(lens);
    car.add(pod);

    // 2) Engineered Multi-Link Front Suspension: diagonal pushrod, steering track-rod & inner brake-duct shroud!
    car.add(rod([s * 0.20, 0.395, 1.56], [s * 0.65, 0.225, 1.61], 0.012, carbon, true)); // front pushrod
    car.add(rod([s * 0.21, 0.285, 1.48], [s * 0.65, 0.305, 1.55], 0.009, chrome));       // steering track-rod
    // Sculpted carbon upright / brake-duct cooling scoop bridging wishbones cleanly into wheel barrel
    const duct = new THREE.Mesh(new THREE.BoxGeometry(0.072, 0.24, 0.20), carbon);
    duct.position.set(s * 0.635, 0.34, 1.60); duct.castShadow = true; car.add(duct);
    const intake = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.14, 0.04), black);
    intake.position.set(s * 0.625, 0.35, 1.70); car.add(intake);
  }

  // 3) Crisp Top Nose-Deck Livery Graphic (`PROJECT 212` + Gold Racing Chevron + Safety Decals)
  const nc = document.createElement("canvas"); nc.width = 512; nc.height = 1024;
  const g = nc.getContext("2d"); g.clearRect(0, 0, 512, 1024);
  // Crisp center white/gold racing spine stripe
  g.fillStyle = "rgba(250,204,21,0.94)"; g.fillRect(228, 0, 56, 1024);
  g.fillStyle = "rgba(244,246,250,0.92)"; g.fillRect(204, 0, 12, 1024); g.fillRect(296, 0, 12, 1024);
  g.fillStyle = "#11151d"; g.beginPath(); g.moveTo(140, 260); g.lineTo(256, 120); g.lineTo(372, 260); g.lineTo(340, 260); g.lineTo(256, 162); g.lineTo(172, 260); g.closePath(); g.fill();
  // Bold red/white "N" neutral badge & silver quick-release rivets
  g.fillStyle = "#f4f6fa"; g.strokeStyle = "#dc2626"; g.lineWidth = 8;
  g.beginPath(); g.arc(140, 86, 30, 0, Math.PI * 2); g.fill(); g.stroke();
  g.fillStyle = "#dc2626"; g.font = "900 34px sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("N", 140, 88);
  g.fillStyle = "#f4f6fa"; g.font = "900 44px 'Space Grotesk', sans-serif";
  g.save(); g.translate(256, 540); g.rotate(-Math.PI / 2); g.fillStyle = "#0e1118"; g.fillText("PROJECT 212", 0, 0); g.restore();
  const noseTex = new THREE.CanvasTexture(nc); noseTex.anisotropy = 8; noseTex.colorSpace = THREE.SRGBColorSpace;
  const nd = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 0.94), new THREE.MeshBasicMaterial({ map: noseTex, transparent: true, alphaTest: 0.05, depthWrite: false }));
  nd.rotation.x = -Math.PI / 2 + 0.095; nd.position.set(0, 0.486, 1.44); car.add(nd);

  // Subtle helmet rear aero spoiler fin accent
  const sp = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.016, 0.048), chrome);
  sp.position.set(0, 0.655, 0.25); sp.rotation.x = 0.22; car.add(sp);
  return sp;
}
