// Sculpted Ergonomic 9-and-3 Racing Gloves & Short Cuffs — parented directly to steering wheel (zero OLED blocking, rotates cleanly!)
export function attachWheelGloves(THREE, wheelGroup) {
  const mkFabricTex = () => {
    const c = document.createElement("canvas"); c.width = 128; c.height = 128;
    const g = c.getContext("2d");
    g.fillStyle = "#161d2e"; g.fillRect(0, 0, 128, 128);
    // Fine woven Nomex fabric grain + subtle stitched seam lines
    for (let y = 0; y < 128; y += 2) for (let x = 0; x < 128; x += 2) {
      const v = ((x + y) % 4 === 0) ? 28 : 19;
      g.fillStyle = `rgb(${v},${v + 5},${v + 18})`; g.fillRect(x, y, 2, 2);
    }
    g.strokeStyle = "rgba(220,228,242,0.22)"; g.setLineDash([4, 3]); g.lineWidth = 1.5;
    g.beginPath(); g.moveTo(32, 0); g.lineTo(32, 128); g.moveTo(96, 0); g.lineTo(96, 128); g.stroke();
    const t = new THREE.CanvasTexture(c); t.anisotropy = 4; t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(2, 2); return t;
  };
  const fabTex = mkFabricTex();
  const gloveMat = new THREE.MeshStandardMaterial({ map: fabTex, roughness: 0.92, metalness: 0.04 });
  const padMat = new THREE.MeshStandardMaterial({ color: 0x0e121b, roughness: 0.85, metalness: 0.08 });
  const redTrim = new THREE.MeshStandardMaterial({ color: 0xe11d28, roughness: 0.55 });
  const whiteTrim = new THREE.MeshStandardMaterial({ color: 0xf4f6fa, roughness: 0.50 });

  const gloves = [];
  for (const s of [1, -1]) {
    const gg = new THREE.Group();
    // Anchored tightly on OUTER side of 9-and-3 pistol grip (|x| >= 0.118 -> NEVER blocks OLED or LEDs!)
    gg.position.set(s * 0.136, -0.004, 0.006);

    // Thick contoured palm/back-of-hand wrapping behind and around outer grip edge
    const palm = new THREE.Mesh(new THREE.SphereGeometry(0.028, 14, 12), gloveMat);
    palm.scale.set(0.72, 1.38, 0.92); palm.position.set(s * 0.008, -0.002, -0.006); palm.castShadow = true; gg.add(palm);

    // Subtle matte black reinforced knuckle ridge
    const knuckle = new THREE.Mesh(new THREE.CapsuleGeometry(0.009, 0.042, 6, 10), padMat);
    knuckle.position.set(s * 0.012, 0.004, -0.018); knuckle.rotation.z = s * -0.08; gg.add(knuckle);

    // Four thick curled fingers wrapping behind (+Z) and gripping tightly around the handle
    for (let f = 0; f < 4; f++) {
      const fi = new THREE.Mesh(new THREE.CapsuleGeometry(0.0076, 0.026, 6, 8), gloveMat);
      fi.position.set(s * -0.008, 0.022 - f * 0.0155, 0.020);
      fi.rotation.set(Math.PI * 0.45, 0, s * 0.24);
      gg.add(fi);
    }

    // Compact thumb resting neatly on the outer grip rim (clear of buttons & OLED!)
    const thumb = new THREE.Mesh(new THREE.CapsuleGeometry(0.0088, 0.024, 6, 8), gloveMat);
    thumb.position.set(s * -0.014, 0.028, -0.004);
    thumb.rotation.set(0.32, 0, s * 0.62);
    gg.add(thumb);

    // Compact closed racing wrist gauntlet with red & white striping (no hollow floating stump at full lock!)
    const cuff = new THREE.Mesh(new THREE.CapsuleGeometry(0.026, 0.020, 8, 14), gloveMat);
    cuff.position.set(s * 0.016, -0.036, -0.016);
    cuff.rotation.set(0.46, 0, s * 0.36);
    cuff.castShadow = true; gg.add(cuff);
    const bandR = new THREE.Mesh(new THREE.TorusGeometry(0.0265, 0.0026, 8, 20), redTrim);
    bandR.position.set(s * 0.013, -0.031, -0.013); bandR.rotation.set(Math.PI / 2 + 0.46, 0, s * 0.36); gg.add(bandR);
    const bandW = new THREE.Mesh(new THREE.TorusGeometry(0.0272, 0.0019, 8, 20), whiteTrim);
    bandW.position.set(s * 0.015, -0.036, -0.015); bandW.rotation.set(Math.PI / 2 + 0.46, 0, s * 0.36); gg.add(bandW);

    wheelGroup.add(gg);
    gloves.push(gg);
  }
  return { setVisible: (v) => gloves.forEach((gl) => { gl.visible = v; }) };
}
