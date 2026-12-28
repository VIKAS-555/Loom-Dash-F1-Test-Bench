// Lightweight 60fps sunny clouds sky dome (3-octave fbm) + zero-overhead radial motion blur (<= 96 lines, zero DOM/UI)
export function createSunnySky(THREE, sunDir, fogHex, rad) {
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { uSun: { value: sunDir.clone() }, uFog: { value: new THREE.Color(fogHex) }, uTime: { value: 0 } },
    vertexShader: `varying vec3 vD; void main(){ vD=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
    fragmentShader: `
      uniform vec3 uSun; uniform vec3 uFog; uniform float uTime; varying vec3 vD;
      float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453123); }
      float noise(vec2 p){
        vec2 i=floor(p), f=fract(p), u=f*f*(3.0-2.0*f);
        return mix(mix(hash(i),hash(i+vec2(1.,0.)),u.x), mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),u.x), u.y);
      }
      float fbm(vec2 p){
        float v=0.0, a=0.52;
        for(int i=0;i<3;i++){ v+=a*noise(p); p=p*2.08+vec2(1.7,9.2); a*=0.48; }
        return v;
      }
      void main(){
        vec3 d = normalize(vD);
        float h = clamp(d.y, 0.0, 1.0);
        vec3 col = mix(uFog, vec3(0.42, 0.68, 0.92), smoothstep(0.0, 0.22, h));
        col = mix(col, vec3(0.16, 0.42, 0.80), smoothstep(0.20, 0.78, h));
        if (d.y > 0.03) {
          vec2 uv = (d.xz / (d.y + 0.18)) * 1.1 + vec2(uTime * 0.012, uTime * 0.005);
          float c = fbm(uv), cLit = fbm(uv + uSun.xz * 0.08);
          float cov = smoothstep(0.47, 0.78, c);
          float sh = clamp((c - cLit) * 2.2 + 0.64, 0.30, 1.0);
          vec3 cloudCol = mix(vec3(0.70, 0.78, 0.88), vec3(1.0, 0.99, 0.96), sh);
          col = mix(col, cloudCol, cov * smoothstep(0.03, 0.20, d.y) * 0.86);
        }
        float s = max(dot(d, uSun), 0.0);
        col += vec3(1.0, 0.96, 0.86) * pow(s, 14.0) * 0.30 + vec3(1.0, 0.98, 0.92) * pow(s, 360.0) * 1.8;
        gl_FragColor = vec4(col, 1.0);
      }`
  });
  return { mesh: new THREE.Mesh(new THREE.SphereGeometry(rad, 28, 18), mat), mat };
}

export function createMotionFX(THREE, renderer, w, h) {
  const rt = new THREE.WebGLRenderTarget(Math.max(1, Math.floor(w * 0.75)), Math.max(1, Math.floor(h * 0.75)), {
    type: THREE.UnsignedByteType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter,
  });
  const fxScene = new THREE.Scene(), fxCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const mat = new THREE.ShaderMaterial({
    uniforms: { tDiffuse: { value: rt.texture }, uBlur: { value: 0 }, uSunUV: { value: new THREE.Vector2(0.5, 0.7) }, uRayAmt: { value: 0 } },
    vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.0,1.0); }`,
    fragmentShader: `
      uniform sampler2D tDiffuse; uniform float uBlur; uniform vec2 uSunUV; uniform float uRayAmt;
      varying vec2 vUv;
      void main(){
        vec2 dir = (vUv - vec2(0.5, 0.48)) * uBlur;
        vec3 acc = vec3(0.0);
        for (int i = 0; i < 6; i++) acc += texture2D(tDiffuse, clamp(vUv - dir * (float(i) / 5.0), 0.001, 0.999)).rgb;
        vec3 col = acc / 6.0;
        float sd = length((vUv - uSunUV) * vec2(1.4, 1.0));
        col += vec3(1.0, 0.97, 0.90) * exp(-sd * 3.8) * uRayAmt;
        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  });
  fxScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat));
  return {
    render(scene, camera, blurAmt, sunUV, rayAmt) {
      if (blurAmt < 0.004) { renderer.render(scene, camera); return; }
      mat.uniforms.uBlur.value = blurAmt; mat.uniforms.uSunUV.value.copy(sunUV); mat.uniforms.uRayAmt.value = rayAmt;
      renderer.setRenderTarget(rt); renderer.clear(); renderer.render(scene, camera); renderer.setRenderTarget(null); renderer.clear(); renderer.render(fxScene, fxCam);
    },
    resize(nw, nh) { rt.setSize(Math.max(1, Math.floor(nw * 0.75)), Math.max(1, Math.floor(nh * 0.75))); },
    dispose() { rt.dispose(); mat.dispose(); },
  };
}
