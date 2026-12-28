// Real Asset Pipeline — PBR asphalt TextureLoader, RGBELoader HDRI sky/PMREM environment, InstancedMesh GLB/OBJ+MTL trackside prop loaders
import { GLTFLoader } from "https://esm.sh/three@0.170.0/examples/jsm/loaders/GLTFLoader.js";
import { RGBELoader } from "https://esm.sh/three@0.170.0/examples/jsm/loaders/RGBELoader.js";
import { MTLLoader } from "https://esm.sh/three@0.170.0/examples/jsm/loaders/MTLLoader.js";
import { OBJLoader } from "https://esm.sh/three@0.170.0/examples/jsm/loaders/OBJLoader.js";

export function loadAsphaltPBR(THREE, roadMat, repX = 6, repY = 560) {
  const tl = new THREE.TextureLoader();
  const cfg = (path, srgb) => {
    const tex = tl.load(path, () => { roadMat.needsUpdate = true; });
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repX, repY); tex.anisotropy = 8;
    tex.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    return tex;
  };
  roadMat.map = cfg("./public/textures/asphalt/map.png", true);
  roadMat.normalMap = cfg("./public/textures/asphalt/normal.png", false);
  roadMat.normalScale = new THREE.Vector2(1.35, 1.35);
  roadMat.roughnessMap = cfg("./public/textures/asphalt/roughness.png", false);
  roadMat.bumpMap = null; roadMat.needsUpdate = true;
}

export function loadHDRSky(THREE, renderer, scene, fogHex, onReady) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();
  scene.fog = new THREE.FogExp2(fogHex, 0.0040);
  let activeRT = null, activeTex = null;
  new RGBELoader().load("./public/textures/sky.hdr", (hdrTex) => {
    hdrTex.mapping = THREE.EquirectangularReflectionMapping;
    activeTex = hdrTex;
    activeRT = pmrem.fromEquirectangular(hdrTex);
    scene.background = hdrTex;
    scene.backgroundIntensity = 0.72;
    scene.environment = activeRT.texture;
    scene.environmentIntensity = 1.15;
    pmrem.dispose();
    if (onReady) onReady(hdrTex, activeRT);
  }, undefined, () => { pmrem.dispose(); });
  return () => {
    if (activeRT) activeRT.dispose();
    if (activeTex) activeTex.dispose();
  };
}

export async function loadInstancedTrackProps(THREE, scene, curve, halfW) {
  let manifest = { tree: false, streetlight: false };
  try {
    const res = await fetch("./public/models/manifest.json", { cache: "no-store" });
    if (res.ok) manifest = await res.json();
  } catch { return; }

  const gltfLoader = new GLTFLoader();
  const UP = new THREE.Vector3(0, 1, 0), p = new THREE.Vector3(), t = new THREE.Vector3(), r = new THREE.Vector3();

  const scatterGLB = (url, transforms, targetH) => {
    gltfLoader.load(url, (gltf) => {
      gltf.scene.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(gltf.scene);
      const sz = box.getSize(new THREE.Vector3());
      const normS = targetH / Math.max(0.01, sz.y), minY = box.min.y;
      const parts = [];
      gltf.scene.traverse((o) => { if (o.isMesh) parts.push(o); });
      const dum = new THREE.Object3D();
      parts.forEach((src) => {
        const g = src.geometry.clone(); g.applyMatrix4(src.matrixWorld);
        g.translate(0, -minY, 0); g.scale(normS, normS, normS);
        const im = new THREE.InstancedMesh(g, src.material, transforms.length);
        im.castShadow = true; im.receiveShadow = true;
        transforms.forEach((tr, i) => {
          dum.position.copy(tr.pos); dum.rotation.set(0, tr.yaw, 0); dum.scale.setScalar(tr.scale);
          dum.updateMatrix(); im.setMatrixAt(i, dum.matrix);
        });
        im.instanceMatrix.needsUpdate = true; scene.add(im);
      });
    }, undefined, () => {});
  };

  if (manifest.tree) {
    const trees = [];
    for (let i = 0; i < 36; i++) {
      const u = (i / 36 + 0.02) % 1, side = i % 2 === 0 ? 1 : -1;
      curve.getPointAt(u, p); curve.getTangentAt(u, t).normalize(); r.crossVectors(t, UP).normalize();
      const off = halfW + 18 + (i % 4) * 7;
      trees.push({ pos: new THREE.Vector3(p.x + r.x * side * off, p.y - 0.15, p.z + r.z * side * off), yaw: (i * 2.39996) % (Math.PI * 2), scale: 0.85 + (i % 5) * 0.12 });
    }
    scatterGLB("./public/models/tree.glb", trees, 8.5);
  }
  if (manifest.streetlight) {
    const lights = [];
    for (let i = 0; i < 42; i++) {
      const u = i / 42, side = i % 2 === 0 ? -1 : 1;
      curve.getPointAt(u, p); curve.getTangentAt(u, t).normalize(); r.crossVectors(t, UP).normalize();
      const yaw = Math.atan2(t.x, t.z) + (side > 0 ? Math.PI : 0);
      lights.push({ pos: new THREE.Vector3(p.x + r.x * side * (halfW + 7.2), p.y - 0.15, p.z + r.z * side * (halfW + 7.2)), yaw, scale: 1.0 });
    }
    scatterGLB("./public/models/streetlight.glb", lights, 14.5);
  }
}

// Load real trees9.obj + trees9.mtl pack, chroma-key opaque JPG leaf-atlas backgrounds for crisp cutouts, ground y=0, scale 7-12m, scatter via InstancedMesh
const cutoutTreeTex = (THREE, texName, isLeaf, onLoaded) => {
  const tex = new THREE.Texture();
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  const img = new Image();
  img.crossOrigin = "anonymous";
  img.onload = () => {
    const cv = document.createElement("canvas"); cv.width = img.width; cv.height = img.height;
    const g = cv.getContext("2d"); g.drawImage(img, 0, 0);
    if (isLeaf) {
      const id = g.getImageData(0, 0, cv.width, cv.height), d = id.data;
      const halfY = Math.floor(cv.height * 0.52), hist = new Map();
      // Find dominant flat background color in the top-half leaf atlas (ignores black grid borders)
      for (let y = 0; y < halfY; y += 2) for (let x = 0; x < cv.width; x += 2) {
        const i = (y * cv.width + x) * 4, r = d[i], gg = d[i + 1], b = d[i + 2];
        if (r + gg + b < 36) continue;
        const key = ((r >> 4) << 8) | ((gg >> 4) << 4) | (b >> 4);
        const cur = hist.get(key) || { n: 0, r: 0, g: 0, b: 0 };
        cur.n++; cur.r += r; cur.g += gg; cur.b += b; hist.set(key, cur);
      }
      let bg = { n: 0, r: 0, g: 0, b: 0 };
      hist.forEach((v) => { if (v.n > bg.n) bg = v; });
      const br = bg.n ? bg.r / bg.n : 0, bgg = bg.n ? bg.g / bg.n : 0, bb = bg.n ? bg.b / bg.n : 0;
      for (let y = 0; y < halfY; y++) for (let x = 0; x < cv.width; x++) {
        const i = (y * cv.width + x) * 4, r = d[i], gg = d[i + 1], b = d[i + 2];
        if (r + gg + b < 42 || Math.hypot(r - br, gg - bgg, b - bb) < 44) d[i + 3] = 0;
      }
      // Darken & warm pale chalky bark in the bottom half so trunks/branches never blow out white in desert sunlight
      for (let y = halfY; y < cv.height; y++) for (let x = 0; x < cv.width; x++) {
        const i = (y * cv.width + x) * 4;
        d[i] = Math.round(d[i] * 0.44); d[i + 1] = Math.round(d[i + 1] * 0.36); d[i + 2] = Math.round(d[i + 2] * 0.28);
      }
      g.putImageData(id, 0, 0);
    }
    tex.image = cv; tex.needsUpdate = true;
    if (onLoaded) onLoaded();
  };
  img.src = `./public/models/trees/Texture/${texName}.jpg`;
  return tex;
};

export function loadTreesOBJ(THREE, scene, curve, halfW) {
  const mtlLoader = new MTLLoader();
  mtlLoader.setPath("./public/models/trees/");
  mtlLoader.setResourcePath("./public/models/trees/");
  mtlLoader.load("trees9.mtl", (materials) => {
    const objLoader = new OBJLoader();
    objLoader.setPath("./public/models/trees/");
    objLoader.load("trees9.obj", (root) => {
      const UP = new THREE.Vector3(0, 1, 0), p = new THREE.Vector3(), t = new THREE.Vector3(), r = new THREE.Vector3();
      const targetH = { Oak_Leav: 7.8, Sonnerat: 9.4, Walnut_L: 10.6, Bark___S: 9.6, Mossy_Tr: 11.8 };
      const counts = { Oak_Leav: 5, Sonnerat: 6, Walnut_L: 6, Bark___S: 5, Mossy_Tr: 4 };
      const spots = [];
      for (let i = 0; i < 36; i++) {
        const u = (0.045 + i * 0.0265) % 1, side = i % 2 === 0 ? -1 : 1;
        if (side > 0 && u < 0.095) continue;
        if (side < 0 && u > 0.005 && u < 0.028) continue;
        curve.getPointAt(u, p); curve.getTangentAt(u, t).normalize(); r.crossVectors(t, UP).normalize();
        const off = halfW + 13.5 + (i % 4) * 5.8;
        spots.push({ pos: new THREE.Vector3(p.x + r.x * side * off, p.y - 0.12, p.z + r.z * side * off), yaw: (i * 2.39996) % (Math.PI * 2), scale: 0.88 + (i % 5) * 0.09 });
      }
      let cursor = 0;
      const dum = new THREE.Object3D();
      root.traverse((obj) => {
        if (!obj.isMesh) return;
        const name = obj.name || "";
        if (!targetH[name]) return;
        const isLeaf = /Oak_Leav|Walnut_L|Sonnerat|Mossy_Tr|Bark___S/.test(name);
        const stdMat = new THREE.MeshStandardMaterial({
          color: 0xe6ece0, roughness: 0.85, metalness: 0.0, envMapIntensity: 0.42,
          side: THREE.DoubleSide, alphaTest: 0.42,
        });
        stdMat.map = cutoutTreeTex(THREE, name, isLeaf, () => { stdMat.needsUpdate = true; });
        const g = obj.geometry.clone();
        g.computeBoundingBox();
        const b = g.boundingBox, c = b.getCenter(new THREE.Vector3()), sz = b.getSize(new THREE.Vector3());
        g.translate(-c.x, -b.min.y, -c.z);
        g.scale(targetH[name] / Math.max(0.1, sz.y), targetH[name] / Math.max(0.1, sz.y), targetH[name] / Math.max(0.1, sz.y));
        const n = Math.min(counts[name], spots.length);
        const im = new THREE.InstancedMesh(g, stdMat, n);
        im.castShadow = true; im.receiveShadow = true;
        for (let k = 0; k < n; k++) {
          const sp = spots[(cursor + k * 5) % spots.length];
          dum.position.copy(sp.pos); dum.rotation.set(0, sp.yaw, 0); dum.scale.setScalar(sp.scale);
          dum.updateMatrix(); im.setMatrixAt(k, dum.matrix);
        }
        cursor = (cursor + 1) % spots.length;
        im.instanceMatrix.needsUpdate = true; scene.add(im);
      });
      console.log("[trees9.obj] Loaded & scattered instanced trackside trees cleanly.", Object.keys(materials.materialsInfo || {}).length, "materials.");
    }, undefined, (err) => console.error("[trees9.obj] Load error:", err));
  }, undefined, (err) => console.error("[trees9.mtl] Load error:", err));
}
