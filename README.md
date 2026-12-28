# Project 212 · Bahrain Circuit (Loom + Three.js F1 Game)

Playable Formula 1 browser game built with **Loom (`index.lm` + `@mayank3333/loom-next`)** and modular Three.js widgets (`widgets/*.js`).

## Features
- Real FetchCFD `f1_car.glb` split into independent `FL`/`FR`/`RL`/`RR` steer & spin wheel pivots with matte satin `P ZERO` tires and pulsing crimson FIA rain light
- Ferrari-style carbon butterfly cockpit wheel (`rr-cockpit-kit.js`) with diagonal 2×2 carbon twill, 15-LED brow strip, live `toneMapped: false` OLED telemetry screen, yellow crest hub, color-coded rotary dials, `N`/`P`/`OV`/`BB` push-buttons, crimson Nomex gloves, IK-aimed forearms, and seated suit legs
- Bahrain International Circuit with procedural PBR asphalt maps (`map`, `normal`, `roughness`), RLE Radiance RGBE HDRI sky/PMREM reflections, `FogExp2` horizon depth, `PIRELLI` barriers, truss gantry, Sakhir Tower, grandstand, and instanced `trees9.obj` trackside trees
- Fixed-timestep `1/120s` physics (`rr-physics.js`), decoupled brake-then-turn, reverse gear, OBB wall collisions, Web Audio V6 turbo-hybrid synth, skid marks, and WebGL telemetry HUD

## Controls
- `W` / `↑`: Throttle
- `S` / `↓`: Brake / Reverse
- `A` / `D` or `←` / `→`: Steer
- `Space`: DRS / ERS boost
- `C`: Cycle cameras (`Chase` / `Cockpit` / `T-Cam` / `Nose` / `Showcase`)
- `V`: Cockpit view
- `R`: Reset car
- `M`: Toggle audio

## Run Locally
```bash
npx --yes @mayank3333/loom-next@latest dev index.lm --port 4404
```

## Build
```bash
npx --yes @mayank3333/loom-next@latest build index.lm --out dist
cp -r public dist/public
```

Live deployment: https://dist-gamma-red-83.vercel.app
