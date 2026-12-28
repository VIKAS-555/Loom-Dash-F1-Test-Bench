// Fixed-Timestep (1/120s) Motorsport F1 Physics — signed reverse spin, asymmetric steering/throttle smoothing, trail braking, live delta & clean OBB walls
export const F1_TUNING = {
  // Core Vehicle & Aero
  MASS_KG: 798, G: 9.81, RHO_AIR: 1.225, WHEELBASE: 3.10, CG_HEIGHT: 0.31,
  CL_A_DOWNFORCE: 3.55,          // v^2 downforce coeff (plants car >220 km/h)
  CD_A_DRAG: 0.96,               // quadratic drag (tops out ~330 km/h)
  CD_A_DRS: 0.72,                // DRS-open drag (tops out ~354 km/h)
  AERO_FRONT_BAL: 0.44,          // front/rear aero split
  // Braking, Steering & Throttle Smoothing
  PEAK_BRAKE_G: 5.5, MECH_MU_PEAK: 1.62, PACEJKA_B: 9.6, PACEJKA_C: 1.48, OPT_TEMP_C: 98,
  STEER_LOCK_LOW: 0.48,          // low-speed wheel angle (rad, ~27.5 deg)
  STEER_RAMP_LOW: 4.8,           // steer-in speed below 180 km/h
  STEER_RAMP_HIGH: 2.3,          // damped steer-in above 180 km/h (stable!)
  STEER_CENTER_RATE: 8.2,        // clean auto-center speed on key release
  THR_RAMP_LOW: 3.4,             // gentle throttle ramp below 110 km/h
  LOCK_TRAIL_LOSS: 0.16,         // gentle lockup falloff (brake-then-turn NEVER freezes steering!)
  // Camera & Skid Tuning Constants (read by rr-game.js / rr-skids.js)
  CAM_LAG_MAX_M: 0.32, CAM_FOV_BASE: 56, CAM_FOV_MAX: 65, SKID_MAX_SEGS: 420,
  // 5 Surface Grip & Rolling Resistance Multipliers
  GRIP_RACING_LINE: 1.00, GRIP_OFF_LINE: 0.88, GRIP_CURB: 0.82, GRIP_RUNOFF: 0.78, GRIP_GRAVEL: 0.44,
  DRAG_CLEAN: 0.42, DRAG_RUNOFF: 1.85, DRAG_GRAVEL: 11.2, DUST_LINGER_SEC: 1.5,
  // Clean Wall / Barrier Collisions (no dents/fire/tunneling)
  WALL_BOUNCE: 0.32, WALL_FRICTION_DRAG: 0.42, WALL_NOSE_NUDGE: 0.30, MAX_PENETRATION: 1.5, MAX_VEL_MS: 102,
  // Chassis & 8-Speed Gearbox
  HEAVE_STIFF: 145000, RIDE_HEIGHT_0: 0.042, ROLL_STIFF: 44, PITCH_STIFF: 48,
  SHIFT_CUT_SEC: 0.045, SHIFT_JOLT_PITCH: 0.014,
  GEAR_MAX_KPH: [0, 96, 138, 178, 218, 256, 290, 322, 354],
};

export function createF1Physics() {
  const T = F1_TUNING, FIXED_DT = 1 / 120, NBINS = 64;
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const pacejka = (a, B, C) => Math.sin(C * Math.atan(B * a));
  let x = 0, y = 0, z = 16, heading = 0, vx = 0, vz = 0, vFwd = 0, vLat = 0;
  let pitchTrack = 0, s = 16, lat = 0, yawRate = 0, steer = 0, thrSm = 0, accum = 0;
  let gear = 1, lastGear = 1, rpm = 4800, ers = 100, drsAmt = 0;
  let roll = 0, rollV = 0, pitch = 0, pitchV = 0, heave = 0, heaveV = 0;
  let gLat = 0, gLong = 0, brakeTemp = 0, lockF = 0, wheelspin = 0, bottoming = 0;
  let lap = 1, lapTime = 0, bestLap = 0, deltaSec = 0, lastS = 16, lapInvalid = false;
  let shiftTimer = 0, dustTimer = 0, wallTimer = 0, wallImpact = 0, wallScrape = 0, surfZone = 0, offTrack = false;
  const tireTemp = [68, 68, 70, 70], tireWear = [1, 1, 1, 1];
  const curTrace = new Array(NBINS).fill(0);
  let bestTrace = null;
  try {
    const saved = JSON.parse(localStorage.getItem("rr_f1_best_data") || "null");
    if (saved && Array.isArray(saved.trace) && saved.best > 5) { bestLap = saved.best; bestTrace = saved.trace; }
  } catch (_) {}

  const reset = (track) => {
    const sm = track.sample(16);
    x = sm.pos.x; y = sm.pos.y; z = sm.pos.z; heading = sm.yaw; pitchTrack = sm.pitch;
    vx = vz = vFwd = vLat = yawRate = steer = thrSm = lat = accum = 0; s = lastS = 16;
    gear = lastGear = 1; rpm = 4800; ers = 100; drsAmt = 0; deltaSec = 0;
    roll = rollV = pitch = pitchV = heave = heaveV = gLat = gLong = brakeTemp = lockF = wheelspin = bottoming = 0;
    lap = 1; lapTime = 0; lapInvalid = false; curTrace.fill(0);
    shiftTimer = dustTimer = wallTimer = wallImpact = wallScrape = surfZone = 0; offTrack = false;
    for (let i = 0; i < 4; i++) { tireTemp[i] = 68; tireWear[i] = 1; }
  };

  const tempGrip = (tc) => tc < T.OPT_TEMP_C
    ? clamp(0.84 + ((tc - 55) / (T.OPT_TEMP_C - 55)) * 0.16, 0.78, 1.0)
    : clamp(1.0 - ((tc - T.OPT_TEMP_C - 10) / 48) * 0.22, 0.76, 1.0);

  const subStep = (dt, thrIn, brk, stIn, ersBtn, track, slipstream) => {
    lapTime += dt;
    wallImpact *= Math.exp(-dt * 12); wallScrape *= Math.exp(-dt * 10);
    if (wallTimer > 0) wallTimer = Math.max(0, wallTimer - dt);
    if (shiftTimer > 0) shiftTimer = Math.max(0, shiftTimer - dt);

    const prj = track.project(x, z);
    s = prj.s; lat = prj.lat; y = prj.y; pitchTrack = prj.pitch;
    const absLat = Math.abs(lat);
    surfZone = absLat <= track.halfW * 0.56 ? 0 : absLat <= track.halfW - 1.15 ? 1 : absLat <= track.halfW ? 2 : absLat <= track.halfW + 3.2 ? 3 : 4;
    offTrack = absLat > track.halfW + 0.45;
    if (offTrack) lapInvalid = true;
    dustTimer = surfZone === 4 ? T.DUST_LINGER_SEC : Math.max(0, dustTimer - dt);
    const surfMu = [T.GRIP_RACING_LINE, T.GRIP_OFF_LINE, T.GRIP_CURB, T.GRIP_RUNOFF, T.GRIP_GRAVEL][surfZone] * ((surfZone < 3 && dustTimer > 0) ? (1 - 0.12 * (dustTimer / T.DUST_LINGER_SEC)) : 1.0);
    const rollCoeff = surfZone === 4 ? T.DRAG_GRAVEL : (surfZone === 3 ? T.DRAG_RUNOFF : T.DRAG_CLEAN);
    const onKerb = surfZone === 2, off = surfZone >= 3;

    const fx = Math.sin(heading), fz = Math.cos(heading), rx = -Math.cos(heading), rz = Math.sin(heading);
    vFwd = vx * fx + vz * fz; vLat = vx * rx + vz * rz;
    const speed = Math.hypot(vFwd, vLat), kph = Math.abs(vFwd) * 3.6;
    // Gentle throttle ramp out of slow corners (<110 km/h) so tapping W doesn't snap-spin rears
    const thrRate = (kph < 110 && thrIn > thrSm) ? T.THR_RAMP_LOW : 11.0;
    thrSm += (thrIn - thrSm) * Math.min(1, dt * thrRate);

    const drsReq = (ersBtn && ers > 2 && thrSm > 0.2) || (thrSm > 0.88 && kph > 248 && Math.abs(steer) < 0.16 && brk < 0.1);
    drsAmt += ((drsReq ? 1 : 0) - drsAmt) * Math.min(1, dt * 11);
    const cdEff = (T.CD_A_DRAG * (1 - drsAmt) + T.CD_A_DRS * drsAmt) * (1 - slipstream * 0.20);
    const downforce = 0.5 * T.RHO_AIR * T.CL_A_DOWNFORCE * vFwd * vFwd * (1 - drsAmt * 0.22) * (1 - slipstream * 0.14);
    const dragN = 0.5 * T.RHO_AIR * cdEff * vFwd * Math.abs(vFwd);

    const staticSquat = downforce / T.HEAVE_STIFF;
    const gravelJit = surfZone === 4 ? Math.sin(s * 9.5) * 0.011 : 0;
    const kerbBump = onKerb ? Math.sin(s * 5.2) * 0.008 : (speed > 61 ? Math.sin(s * 1.15) * 0.005 : 0);
    const rH = T.RIDE_HEIGHT_0 - staticSquat + kerbBump + gravelJit;
    bottoming = rH < 0.011 ? clamp((0.011 - rH) / 0.012, 0, 1) : 0;
    heaveV += ((-clamp(staticSquat, 0, 0.032) + (bottoming > 0 ? Math.sin(s * 3.5) * 0.014 * bottoming : 0) - heave) * 95 - heaveV * 12) * dt;
    heave += heaveV * dt;

    const dFz = (T.MASS_KG * gLong * T.G * T.CG_HEIGHT) / T.WHEELBASE;
    const fzF = Math.max(900, T.MASS_KG * T.G * 0.46 - dFz + downforce * T.AERO_FRONT_BAL);
    const fzR = Math.max(900, T.MASS_KG * T.G * 0.54 + dFz + downforce * (1 - T.AERO_FRONT_BAL));
    const muF = T.MECH_MU_PEAK * surfMu * ((tempGrip(tireTemp[0]) + tempGrip(tireTemp[1])) * 0.5) * ((tireWear[0] + tireWear[1]) * 0.5);
    const muR = T.MECH_MU_PEAK * surfMu * ((tempGrip(tireTemp[2]) + tempGrip(tireTemp[3])) * 0.5) * ((tireWear[2] + tireWear[3]) * 0.5);

    const ersBoost = ersBtn && ers > 2 && thrSm > 0.2;
    ers = ersBoost ? Math.max(0, ers - dt * 15) : Math.min(100, ers + dt * (brk * 15 + 2.8));
    const reversing = (brk > 0.1 && thrIn < 0.1 && vFwd <= 0.6);
    const cutMult = shiftTimer > 0 ? 0.28 : 1.0;
    const rawDriveN = reversing ? -brk * 8200 : (vFwd < -0.5 && thrIn > 0.1 ? thrIn * 22000 : thrSm * cutMult * Math.min(13800, (ersBoost ? 785000 : 690000) / Math.max(12, Math.abs(vFwd))));
    const rearTracMax = fzR * muR, driveSlip = Math.abs(rawDriveN) / Math.max(1, rearTracMax);
    wheelspin = (!reversing && thrSm > 0.72 && vFwd > 0 && vFwd < 42 && driveSlip > 0.90) ? clamp((driveSlip - 0.90) * 1.9, 0, 1) : 0;
    const driveN = Math.sign(rawDriveN) * Math.min(Math.abs(rawDriveN), rearTracMax * (1 - wheelspin * 0.18));

    const brakeCapF = fzF * muF * 1.15;
    const reqBrakeF = (!reversing ? brk : 0) * Math.min(T.MASS_KG * T.G * T.PEAK_BRAKE_G * 0.62, 27500);
    const reqBrakeR = (!reversing ? brk : 0) * Math.min(T.MASS_KG * T.G * T.PEAK_BRAKE_G * 0.38, 16500);
    lockF = (!reversing && brk > 0.65 && vFwd > 4 && reqBrakeF > brakeCapF * 0.96) ? clamp((reqBrakeF - brakeCapF * 0.96) / 6500, 0, 1) : 0;
    const brakeN = (!reversing && vFwd > 0.2) ? (Math.min(reqBrakeF, brakeCapF * (1 - lockF * 0.24)) + Math.min(reqBrakeR, fzR * muR)) : 0;

    // Decoupled Steering + High-Speed Aero Downforce Turning (67% @ 170 kph, 52% @ 250 kph!)
    // Steering angle NEVER depends on braking state — brake-then-turn === turn-then-brake!
    const lockScale = clamp(1.0 - (kph / 250) * 0.48 - Math.max(0, kph - 250) * 0.001, 0.42, 1.0);
    const sBlend = clamp((kph - 110) / 140, 0, 1);
    const sRate = stIn === 0 ? T.STEER_CENTER_RATE : (T.STEER_RAMP_LOW * (1 - sBlend) + 3.4 * sBlend);
    steer += (stIn * lockScale - steer) * Math.min(1, dt * sRate);
    if (stIn === 0 && Math.abs(steer) < 0.002) steer = 0;
    const steerRad = steer * T.STEER_LOCK_LOW;
    const pFactor = pacejka(clamp(Math.abs(steerRad) + Math.abs(vLat) / Math.max(8, Math.abs(vFwd)), 0, 0.50), T.PACEJKA_B, T.PACEJKA_C);
    // Smooth normalized friction circle: 100% brake still keeps strong front turn-in authority!
    const brakeNorm = (!reversing ? clamp(brk * 0.86, 0, 0.86) : 0);
    const circleLat = Math.sqrt(Math.max(0.42, 1 - brakeNorm * brakeNorm * 0.56));
    const aeroGripBoost = 1.0 + Math.min(1.15, (downforce / (T.MASS_KG * T.G)) * 0.42);
    const latGripF = muF * circleLat * (1 - lockF * T.LOCK_TRAIL_LOSS);
    const latGripR = muR * (surfZone === 1 ? 0.90 : 1.0) * clamp(1 - wheelspin * 0.52, 0.46, 1.0);
    const turnRateTgt = (vFwd / Math.max(T.WHEELBASE, Math.abs(vFwd) * 0.50 + T.WHEELBASE * 2.1)) * steerRad * 2.45 * latGripF * aeroGripBoost * Math.max(0.72, pFactor);
    yawRate += ((turnRateTgt + wheelspin * Math.sign(steer) * Math.abs(steer) * 0.62 * clamp(vFwd / 12.0, -1, 1)) - yawRate) * Math.min(1, dt * 7.8);
    heading += yawRate * dt;

    const aLong = (driveN - brakeN - dragN - (Math.abs(vFwd) > 0.1 ? T.MASS_KG * rollCoeff * Math.sign(vFwd || 0) : 0)) / T.MASS_KG;
    const prevVFwd = vFwd, prevVLat = vLat;
    vFwd = clamp(vFwd + aLong * dt, -20, (drsAmt > 0.4 || ersBoost ? 354 : 330) / 3.6);
    if (Math.abs(vFwd) < 0.08 && thrIn < 0.05 && brk < 0.05) vFwd = 0;
    vLat *= Math.exp(-(3.8 + latGripR * 3.2) * dt);
    const nfX = Math.sin(heading), nfZ = Math.cos(heading), nrX = -Math.cos(heading), nrZ = Math.sin(heading);
    vx = clamp(vFwd * nfX + vLat * nrX, -T.MAX_VEL_MS, T.MAX_VEL_MS);
    vz = clamp(vFwd * nfZ + vLat * nrZ, -T.MAX_VEL_MS, T.MAX_VEL_MS);
    x += vx * dt; z += vz * dt;

    // Clean OBB Barrier Collision (Head-On Bounce vs Glancing Side-Swipe)
    const prj2 = track.project(x, z);
    const carHalfSpan = Math.abs(nfX * prj2.rx + nfZ * prj2.rz) * 2.52 + Math.abs(nrX * prj2.rx + nrZ * prj2.rz) * 1.02;
    const effWall = Math.max(track.halfW, prj2.wallDist - Math.max(1.04, carHalfSpan));
    if (Math.abs(prj2.lat) > effWall) {
      const sgn = Math.sign(prj2.lat), pen = Math.min(T.MAX_PENETRATION, Math.abs(prj2.lat) - effWall);
      x -= prj2.rx * sgn * pen; z -= prj2.rz * sgn * pen;
      const vn = vx * prj2.rx + vz * prj2.rz, vt = vx * prj2.tx + vz * prj2.tz, spdNow = Math.hypot(vx, vz);
      wallTimer = 0.85;
      if (vn * sgn > 0) {
        if (Math.abs(vn) / Math.max(0.5, spdNow) > 0.52 && spdNow > 3.0) {
          const vnOut = -sgn * Math.min(5.5, Math.abs(vn) * T.WALL_BOUNCE), vtOut = vt * 0.25;
          vx = prj2.rx * vnOut + prj2.tx * vtOut; vz = prj2.rz * vnOut + prj2.tz * vtOut;
          yawRate *= 0.20; wallImpact = Math.max(wallImpact, clamp(Math.abs(vn) / 22, 0.28, 1.0));
        } else {
          const vtOut = vt * Math.exp(-T.WALL_FRICTION_DRAG * dt * 10);
          vx = prj2.tx * vtOut - prj2.rx * sgn * 0.45; vz = prj2.tz * vtOut - prj2.rz * sgn * 0.45;
          const tanDir = Math.atan2(prj2.tx * (vt >= 0 ? 1 : -1), prj2.tz * (vt >= 0 ? 1 : -1));
          heading += Math.atan2(Math.sin(tanDir - heading), Math.cos(tanDir - heading)) * Math.min(0.18, T.WALL_NOSE_NUDGE * dt * 6);
          yawRate *= 0.45; wallScrape = Math.max(wallScrape, clamp(spdNow / 28, 0.18, 1.0));
        }
        vFwd = vx * nfX + vz * nfZ; vLat = vx * nrX + vz * nrZ;
      }
    }

    gLong += (((vFwd - prevVFwd) / dt) / T.G - gLong) * Math.min(1, dt * 10);
    gLat = clamp(gLat + (((vFwd * yawRate) + (vLat - prevVLat) / dt) / T.G - gLat) * Math.min(1, dt * 9), -5.8, 5.8);
    const slideWork = Math.abs(vLat) * 0.28 + Math.abs(gLat) * 0.42, cool = 0.05 + (speed / 90) * 0.14;
    const loadSide = gLat > 0 ? [1.25, 0.85, 1.2, 0.85] : [0.85, 1.25, 0.85, 1.2];
    for (let i = 0; i < 4; i++) {
      tireTemp[i] = clamp(tireTemp[i] + (((i < 2 ? lockF * 14 : wheelspin * 6.5) + slideWork * loadSide[i] * 1.4 + (onKerb ? 1.2 : 0)) - (tireTemp[i] - 52) * cool) * dt, 52, 138);
      if (tireTemp[i] > 112 || (i < 2 && lockF > 0.2) || (i >= 2 && wheelspin > 0.2)) tireWear[i] = clamp(tireWear[i] - dt * 0.0045, 0.72, 1);
    }
    brakeTemp = clamp(brakeTemp + (brk * (speed > 45 ? 1.15 : speed / 45) - (0.12 + speed / 210) * brakeTemp) * dt, 0, 1);

    const bin = Math.min(NBINS - 1, Math.floor((s / track.length) * NBINS));
    if (curTrace[bin] === 0 && vFwd > 2) curTrace[bin] = lapTime;
    if (bestTrace && bestTrace[bin] > 0) deltaSec = lapTime - bestTrace[bin];
    if (lastS > track.length * 0.85 && s < track.length * 0.15 && lapTime > 12) {
      if (!lapInvalid && (bestLap === 0 || lapTime < bestLap)) {
        bestLap = lapTime; bestTrace = curTrace.slice();
        try { localStorage.setItem("rr_f1_best_data", JSON.stringify({ best: bestLap, trace: bestTrace })); } catch (_) {}
      }
      lap++; lapTime = 0; lapInvalid = false; curTrace.fill(0);
    }
    lastS = s;

    let g = 1;
    if (vFwd < -0.5) { g = -1; rpm = 4800 + clamp(kph / 72, 0, 1) * 7200; }
    else { while (g < 8 && kph > T.GEAR_MAX_KPH[g]) g++; rpm = 4800 + clamp((kph - T.GEAR_MAX_KPH[g - 1] * 0.55) / Math.max(20, T.GEAR_MAX_KPH[g] - T.GEAR_MAX_KPH[g - 1] * 0.55), 0, 1) * 9000; }
    if (g !== lastGear) {
      if (g > lastGear && g > 1) { shiftTimer = T.SHIFT_CUT_SEC; pitchV += T.SHIFT_JOLT_PITCH * 14; }
      else if (g < lastGear && lastGear > 1 && kph > 120) yawRate += (Math.random() - 0.5) * 0.08;
      lastGear = g;
    }
    gear = g;
    const rTgt = clamp(yawRate * 0.044 + gLat * 0.006, -0.06, 0.06) + (onKerb ? Math.sin(s * 5) * 0.012 : 0) + (surfZone === 4 ? gravelJit * 1.4 : 0);
    rollV += ((rTgt - roll) * T.ROLL_STIFF - rollV * 8.4) * dt; roll += rollV * dt;
    pitchV += ((clamp(-gLong * 0.0065, -0.022, 0.036) - pitch) * T.PITCH_STIFF - pitchV * 9.0) * dt; pitch += pitchV * dt;
    return { off, onKerb, ersBoost, kph };
  };

  const step = (rawDt, inputs, track, slipstream = 0) => {
    const { thr, brk, stIn, ersBtn, racing } = inputs;
    if (!racing) {
      rpm = 4800 + thr * 7200 + Math.sin(performance.now() * 0.032) * 240;
      drsAmt *= 0.85; brakeTemp = Math.max(0, brakeTemp - rawDt * 0.25); lockF = 0; bottoming = 0;
      return { off: false, onKerb: false, ersBoost: false, kph: 0 };
    }
    accum = Math.min(0.05, accum + Math.min(0.05, rawDt));
    let out = { off: surfZone >= 3, onKerb: surfZone === 2, ersBoost: false, kph: Math.abs(vFwd) * 3.6 };
    while (accum >= FIXED_DT) { out = subStep(FIXED_DT, thr, brk, stIn, ersBtn, track, slipstream); accum -= FIXED_DT; }
    return out;
  };

  return {
    reset, step,
    state: () => ({
      x, y, z, heading, pitchTrack, s, lat, speed: Math.hypot(vFwd, vLat), kph: Math.abs(vFwd) * 3.6,
      vFwd, vLat, steer, yawRate, gear, rpm, ers, drsAmt, roll, pitch, heave, gLat, gLong,
      brakeTemp, lockF, wheelspin, bottoming, tireTemp, tireWear, lap, lapTime, bestLap, deltaSec,
      lapInvalid, surfZone, offTrack, wallTimer, wallImpact, wallScrape,
    }),
  };
}
