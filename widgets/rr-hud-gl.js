// Razor-sharp WebGL carbon/hairline Telemetry HUD rendered via CanvasTexture (0 DOM elements, Loom v3.13.0 clean!) (<= 138 lines)
export function createGLTelemetryHUD(THREE) {
  const cv = document.createElement("canvas"); cv.width = 480; cv.height = 176;
  const ctx = cv.getContext("2d");
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;

  const scene = new THREE.Scene();
  const cam = new THREE.OrthographicCamera(0, 1, 1, 0, -1, 1);
  const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthTest: false, depthWrite: false, toneMapped: false });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat);
  scene.add(quad);

  const layout = (vw, vh) => {
    const wPx = Math.min(370, Math.max(250, vw * 0.255));
    const hPx = wPx * (176 / 480);
    quad.scale.set(wPx / vw, hPx / vh, 1);
    quad.position.set(1 - (wPx * 0.5 + 22) / vw, (hPx * 0.5 + 52) / vh, 0);
  };

  const tempColor = (tc) => {
    if (tc < 76) return "#38bdf8";   // cold (slippery blue)
    if (tc < 88) return "#22d3ee";   // warming
    if (tc <= 109) return "#16ee74"; // optimal grip window
    if (tc <= 120) return "#f8c800"; // hot amber
    return "#ff2028";                // overheated crimson
  };

  const gTrail = [];
  let lastT = -1;
  const update = (t, p, thr, brk, visible) => {
    quad.visible = visible;
    if (!visible || t - lastT < 0.033) return;
    lastT = t;
    ctx.clearRect(0, 0, 480, 176);

    // Carbon hairline backing
    ctx.fillStyle = "rgba(8, 10, 14, 0.80)";
    ctx.strokeStyle = "rgba(255, 255, 255, 0.16)";
    ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.roundRect(2, 2, 476, 172, 10); ctx.fill(); ctx.stroke();

    // Subtle hairline dividers
    ctx.fillStyle = "rgba(255,255,255,0.10)";
    ctx.fillRect(148, 16, 1, 144); ctx.fillRect(310, 16, 1, 144);

    // 1) Left: RPM shift LED strip + Gear + Digital KM/H + DRS/LOCKUP badges
    const normRpm = Math.max(0, Math.min(1, (p.rpm - 5000) / 8800));
    for (let i = 0; i < 12; i++) {
      const on = i < Math.round(normRpm * 12);
      ctx.fillStyle = !on ? "rgba(255,255,255,0.10)" : (i < 5 ? "#14ec72" : (i < 9 ? "#f8c800" : "#ff1e28"));
      ctx.fillRect(14 + i * 10.2, 16, 8, 8);
    }
    ctx.fillStyle = p.lockF > 0.15 ? "#ff3333" : "#00e5ff";
    ctx.font = "800 58px monospace"; ctx.textAlign = "left"; ctx.textBaseline = "middle";
    ctx.fillText(p.gear < 0 ? "R" : (p.kph < 2 ? "N" : String(p.gear)), 16, 68);
    ctx.fillStyle = "#f8fafc"; ctx.font = "800 32px monospace"; ctx.fillText(`${Math.round(p.kph)}`, 62, 62);
    ctx.fillStyle = "#94a3b8"; ctx.font = "700 10px monospace"; ctx.fillText("KM/H", 64, 84);

    // Status pills (DRS / LOCKUP / ERS %)
    ctx.fillStyle = p.drsAmt > 0.45 ? "#16ee74" : "rgba(255,255,255,0.08)";
    ctx.fillRect(16, 108, 48, 18);
    ctx.fillStyle = p.drsAmt > 0.45 ? "#04160b" : "#64748b";
    ctx.font = "800 10px monospace"; ctx.textAlign = "center"; ctx.fillText("DRS", 40, 118);

    ctx.fillStyle = p.lockF > 0.15 ? "#ff2028" : "rgba(255,255,255,0.08)";
    ctx.fillRect(70, 108, 62, 18);
    ctx.fillStyle = p.lockF > 0.15 ? "#ffffff" : "#64748b";
    ctx.fillText(p.lockF > 0.15 ? "LOCK" : `ERS ${Math.round(p.ers)}`, 101, 118);

    // Lap timer + live +/- delta vs best lap + subtle inline surface/wall alert
    const m = Math.floor(p.lapTime / 60), sc = Math.floor(p.lapTime % 60), ms = Math.floor((p.lapTime % 1) * 10);
    ctx.fillStyle = p.lapInvalid ? "#f59e0b" : "#e2e8f0";
    ctx.font = "700 12px monospace"; ctx.textAlign = "left";
    ctx.fillText(`L${p.lap}${p.lapInvalid ? "*" : ""} ${m}:${String(sc).padStart(2, "0")}.${ms}`, 16, 148);
    if (p.bestLap > 5 && p.deltaSec !== 0) {
      ctx.fillStyle = p.deltaSec < 0 ? "#16ee74" : "#ff4444";
      ctx.fillText(`${p.deltaSec > 0 ? "+" : ""}${p.deltaSec.toFixed(2)}s`, 96, 148);
    }
    const alertTxt = p.wallTimer > 0.05 ? "WALL CONTACT" : (p.surfZone === 4 ? "GRAVEL" : (p.offTrack ? "TRACK LIMITS" : ""));
    if (alertTxt) {
      ctx.fillStyle = p.wallTimer > 0.05 ? "rgba(239,68,68,0.88)" : "rgba(245,158,11,0.85)";
      ctx.beginPath(); ctx.roundRect(178, 12, 100, 16, 4); ctx.fill();
      ctx.fillStyle = "#0b0d10"; ctx.font = "800 9px monospace"; ctx.textAlign = "center";
      ctx.fillText(alertTxt, 228, 20.5);
    }

    // 2) Center: Live G-Force Dot Radar (±6G concentric rings + trailing dot!)
    const gx = 228, gy = 88, gr = 54;
    ctx.strokeStyle = "rgba(255,255,255,0.16)"; ctx.lineWidth = 1;
    [0.33, 0.66, 1.0].forEach((f) => { ctx.beginPath(); ctx.arc(gx, gy, gr * f, 0, Math.PI * 2); ctx.stroke(); });
    ctx.beginPath(); ctx.moveTo(gx - gr, gy); ctx.lineTo(gx + gr, gy); ctx.moveTo(gx, gy - gr); ctx.lineTo(gx, gy + gr); ctx.stroke();
    ctx.textAlign = "center";
    if (!alertTxt) { ctx.fillStyle = "#94a3b8"; ctx.font = "700 9px monospace"; ctx.fillText("G-FORCE", gx, 20); }
    ctx.fillStyle = "#94a3b8"; ctx.font = "700 9px monospace"; ctx.fillText(`${Math.hypot(p.gLat, p.gLong).toFixed(1)}G`, gx, 156);

    const dx = Math.max(-1, Math.min(1, p.gLat / 5.5)) * gr;
    const dy = Math.max(-1, Math.min(1, -p.gLong / 5.5)) * gr;
    gTrail.push([gx + dx, gy + dy]); if (gTrail.length > 8) gTrail.shift();
    gTrail.forEach(([tx, ty], i) => {
      ctx.fillStyle = `rgba(255, 72, 48, ${(i + 1) / gTrail.length * 0.45})`;
      ctx.beginPath(); ctx.arc(tx, ty, 2.5, 0, Math.PI * 2); ctx.fill();
    });
    ctx.fillStyle = "#ff3824"; ctx.beginPath(); ctx.arc(gx + dx, gy + dy, 5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(gx + dx, gy + dy, 2, 0, Math.PI * 2); ctx.fill();

    // 3) Right: Vertical Throttle (green) & Brake (red) bars + 4-Corner Tire Temp Matrix!
    const vBar = (x, frac, col, lbl) => {
      ctx.fillStyle = "rgba(255,255,255,0.08)"; ctx.fillRect(x, 28, 12, 114);
      const h = Math.round(Math.max(0, Math.min(1, frac)) * 114);
      ctx.fillStyle = col; ctx.fillRect(x, 28 + (114 - h), 12, h);
      ctx.fillStyle = "#94a3b8"; ctx.font = "700 9px monospace"; ctx.textAlign = "center"; ctx.fillText(lbl, x + 6, 156);
    };
    vBar(328, thr, "#16ee74", "T");
    vBar(348, brk, p.lockF > 0.15 ? "#ff9800" : "#ff2430", "B");

    // 4 Tire boxes: FL, FR, RL, RR colored live by operating temp (°C)
    ctx.fillStyle = "#94a3b8"; ctx.font = "700 9px monospace"; ctx.textAlign = "center"; ctx.fillText("TYRES °C", 422, 20);
    [[378, 34, 0, "FL"], [426, 34, 1, "FR"], [378, 94, 2, "RL"], [426, 94, 3, "RR"]].forEach(([x, y, idx, nm]) => {
      const tc = p.tireTemp[idx], c = tempColor(tc);
      ctx.fillStyle = "rgba(255,255,255,0.06)"; ctx.strokeStyle = c; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.roundRect(x, y, 40, 48, 6); ctx.fill(); ctx.stroke();
      ctx.fillStyle = c; ctx.font = "800 13px monospace"; ctx.fillText(`${Math.round(tc)}`, x + 20, y + 22);
      ctx.fillStyle = "#94a3b8"; ctx.font = "700 9px monospace"; ctx.fillText(nm, x + 20, y + 38);
    });
    tex.needsUpdate = true;
  };

  return { scene, cam, layout, update, dispose() { tex.dispose(); mat.dispose(); } };
}
