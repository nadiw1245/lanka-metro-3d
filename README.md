# Lanka Metro 3D

**Real-time photorealistic Three.js & GLSL simulation of Sri Lanka Metro Transit** — featuring **Makumbura Multimodal Hub**, a hollow interactive **Foton low-floor bus (exterior & purple-seat interior)**, the **356 m Colombo Lotus Tower (*Nelum Kuluna*)**, **Colombo Fort Railway Station**, the **Indian Ocean Marine Drive seafront**, and live **Colombo Route 138 GPS** with full manual bus driving physics.

[![Live Demo](https://img.shields.io/badge/Live%20Demo-GitHub%20Pages-0047FF?style=flat-square&logo=github)](https://nadiw1245.github.io/lanka-metro-3d/)
[![Three.js](https://img.shields.io/badge/Three.js-0.187-000000?style=flat-square&logo=threedotjs)](https://threejs.org/)
[![Vite](https://img.shields.io/badge/Vite-8.x-646CFF?style=flat-square&logo=vite&logoColor=white)](https://vitejs.dev/)
[![WebGL2 & GLSL](https://img.shields.io/badge/WebGL2-GLSL%20PBR%20%2B%204x%20MSAA-0EA5E9?style=flat-square)](https://www.khronos.org/webgl/)
[![License: MIT](https://img.shields.io/badge/License-MIT-10B981?style=flat-square)](./LICENSE)

> **Live Interactive 3D Simulation:** [https://nadiw1245.github.io/lanka-metro-3d/](https://nadiw1245.github.io/lanka-metro-3d/)

![Makumbura Multimodal Hub in Golden Hour](docs/screenshots/makumbura-golden-hour.png)

---

## Visual Showcase

| Marine Drive Oceanfront (Golden Hour) | Tropical Midday Sun & Indian Ocean |
| :---: | :---: |
| ![Marine Drive Sunset](docs/screenshots/marine-drive-sunset.png) | ![Marine Drive Tropical Sun](docs/screenshots/marine-drive-tropical-sun.png) |
| **Colombo Fort & 356 m Lotus Tower** | **Night Monsoon Rain & Manual Driver Cab** |
| ![Colombo Fort & Lotus Tower](docs/screenshots/colombo-fort-lotus-tower.png) | ![Night Monsoon Manual Cab](docs/screenshots/night-monsoon-manual-cab.png) |

---

## Highlights & Engineering

### Real-Time Rendering & Custom GLSL Shaders
- **4x Hardware MSAA + 16-Bit HalfFloat HDR Pipeline:** Custom multisampled `WebGLRenderTarget` driving `EffectComposer` (`RenderPass -> GTAOPass (16 samples) -> UnrealBloomPass -> ACES Filmic OutputPass -> Perceptual sRGB Optical Film Grade`) for smooth anti-aliased railings, power lines, and highlights without banding.
- **Custom GLSL Indian Ocean (`src/shaders/indianOceanWater.js`):** 5-wave directional Gerstner swells, 4-octave animated FBM capillary ripple sparkles, Schlick Fresnel sky/cloud reflection, GGX sunset sun-glitter path, shallow tropical turquoise subsurface scattering, monsoon whitecaps, and an animated shoreline surf-foam shader ribbon.
- **Volumetric Sky & Atmospheric Lighting (`src/shaders/volumetricSky.js`):** Dual-layer perspective-projected tropical cumulus & golden cirrus clouds with directional self-shadowing, cached `PMREMGenerator` environment lighting, `4096×4096` tight-frustum `PCFSoftShadowMap`, sky/ocean ambient bounce lighting, and **Golden / Sun / Night** presets.
- **Procedural Mipmapped PBR Materials (`src/textures/pbrNoise.js`, `src/textures/proceduralTextures.js`):** Zero external texture downloads required — tileable FBM and Voronoi heightfields converted via Sobel tangent-space normal maps and linear roughness maps (`LinearMipmapLinearFilter` + 8× anisotropy) for fine-aggregate bitumen asphalt, weathered Sri Lankan plaster stucco, interlocking Makumbura concrete pavers, multi-pane reflective building windows, weathered coastal granite boulders, clay roof tiles, tree bark, and moquette bus upholstery.
- **Dynamic Natural Effects (`src/world/createNaturalEffects.js`):** GPU vertex wind sway & sun-backlit foliage translucency on palm fronds and *Mara* rain-trees, toggleable **Clear / Tropical Monsoon Rain** (2,400 rain streaks, glossy wet tarmac reflections, rear-tire water spray mist), golden-hour dust motes, and soaring tropical birds.

### Authentic Sri Lankan World & Landmarks
- **Colombo Lotus Tower (*Nelum Kuluna*) (`src/world/createColomboLandmarks.js`):** Dual inverted-trapezoid lotus-throne base podium with 8 concrete base leaves, fluted concrete shaft with panoramic glass elevator channels, green calyx collar, **16 sculpted doubly-curved pink-to-gold glass lotus petals** with animated festival LED ribs, and a red-and-white aviation-striped broadcast mast with blinking beacon.
- **Colombo Fort Railway Station & Streetscape (`src/world/createRoadwayDetails.js`):** Modeled after Colombo Fort & Olcott Mawatha — white colonial masonry facade, corrugated Victorian steel canopy with bold `FORT RAILWAY STATION` fascia and ornate cast-iron arch columns, Pettah lattice telecom tower, cycling 3-aspect traffic signals, zebra crossings, overhead green Sri Lankan highway gantries (`A4 / ROUTE 138`, `OLCOTT MAWATHA`), road manhole covers, median tree-guard cages, Victorian double-globe streetlamps, articulated commuters & walking pedestrians, and multi-vehicle Colombo traffic (tuk-tuks, Suzuki WagonR compact cars, white HiAce vans, and red SLTB regional bus).
- **One-Side Indian Ocean / One-Side Colombo City:** Paved Galle Face / Marine Drive seaside promenade, low coastal seawall, seaside benches, promenade globe lamps, sloping golden beach, granite breakwater boulders, 64 leaning beach coconut palms, traditional Sri Lankan *oruwa* outrigger fishing boats, and a distant Colombo Port container ship.

### Hollow Foton Low-Floor Bus & Full Manual Driving
- **Exterior & Interior Detail (`src/bus/createLankaMetroBus.js`):** Right-hand-drive 12 m Lanka Metro Foton bus with showroom automotive clearcoat, curved cyan-to-emerald smiling front chevron fascia, chrome circular FOTON diamond badge, 3 accessibility icons, `WP NE 5237` registration plates, articulated swan-neck side mirrors, interior round white convex mirror, animated twin windshield wipers, outward-folding left doors with air-suspension curb kneeling, 2+2 royal-purple contoured seats with overhead straps, fold-out wheelchair ramp & priority floor decal, clickable 3D yellow `STOP` buttons & tap-to-pay NFC fare validators, and a live EV digital instrument cluster.
- **Manual Driving Physics & Web Audio (`src/main.js`, `src/ui/audio.js`):** Ackermann lane steering across Route 138, curb guardrails, suspension pitch/roll, `P / R / N / D` transmission, functional front/side/rear amber turn signals & hazards, low/high beam headlights, service & air parking brakes, door safety interlock, and procedural Web Audio (EV motor hum, dual-tone Sri Lankan bus air horn, pneumatic air-brake hiss, signal relay tick, reverse chime, door chime, STOP bell, NFC beep, and rain ambience).

---

## Controls & Shortcuts

Switch between **Auto GPS** and **Manual** driving inside the **Route 138 telemetry** panel (or switch to **Driver cab** to reveal the on-screen **Driver Cockpit Deck** with touch/mouse pedals and toggles).

| Action | Keyboard | On-Screen Control |
| :--- | :--- | :--- |
| Accelerate / Brake | `W` / `S` or `↑` / `↓` | **Throttle** / **Brake** pedals |
| Steer Left / Right | `A` / `D` or `←` / `→` | **Steer L** / **Steer R** pedals |
| Transmission (`P / R / N / D`) | `1` / `2` / `3` / `4` | **P · R · N · D** gear pills |
| Turn Signals & Hazards | `Q` (Left) · `E` (Right) · `H` (Hazard) | **Left · Hazard · Right** |
| Headlights (Off / Low / High) | `L` | **Low beam / High beam** |
| Windshield Wipers (Off / Slow / Fast) | `V` | **Wiper off / slow / fast** |
| Bus Air Horn (hold) | `X` | **Horn** |
| Air Parking Brake | `Space` | **Park** |
| Open / Close Doors | `O` | **Doors** switch |
| Cabin Interior Lights | `I` | **Cabin** |
| Weather (Clear / Tropical Rain) | `T` | **Clear · Rain** top pill |
| Interactive 3D Cabin Objects | Left-click inside bus | Yellow **STOP** button & **NFC** validator |
| Jump to Any GPS Stop | Click stop on mini-map | Interactive **Route 138** GPS map |

---

## Project Structure

```text
srilanka-metro-3d/
├── .github/workflows/
│   └── deploy.yml                  # Automated GitHub Pages build & deploy
├── docs/screenshots/               # High-res live render showcase images
├── index.html                      # Airy frosted-glass HUD & Driver Cockpit Deck
├── vite.config.js                  # Relative base ('./') for local + GitHub Pages
└── src/
    ├── main.js                     # 4x MSAA HalfFloat HDR composer, GPS & manual physics
    ├── styles.css                  # Responsive frosted-glass UI (Desktop & Mobile)
    ├── bus/
    │   └── createLankaMetroBus.js  # Hollow 12m Foton RHD bus exterior & purple-seat cabin
    ├── gps/
    │   └── routeData.js            # Colombo Route 138 coordinates, stops & interpolation
    ├── shaders/
    │   ├── volumetricSky.js        # Dual-layer volumetric cloud sky & PMREM lighting
    │   ├── indianOceanWater.js     # Gerstner wave, Fresnel & sun-glitter ocean shader
    │   └── cinematicGradePass.js   # Perceptual sRGB micro-clarity, halation & film grain
    ├── textures/
    │   ├── pbrNoise.js             # Tileable FBM, Voronoi, Sobel normal & linear maps
    │   └── proceduralTextures.js   # Asphalt, stucco, pavers, windows, livery, LEDs & signs
    ├── ui/
    │   ├── audio.js                # Procedural Web Audio bus & weather sound engine
    │   └── gpsMap.js               # Interactive Route 138 live canvas mini-map
    └── world/
        ├── createStationAndWorld.js    # Makumbura MMC, road spline, lighting & world loop
        ├── createIndianOceanCoast.js   # Island terrain, beach, surf foam, palms & boats
        ├── createColomboLandmarks.js   # 356m Lotus Tower, Fort Railway Station & telecom mast
        ├── createRealisticBuildings.js # 46 Colombo shopfronts, glass mid-rises, villas & Kovil
        ├── createRealisticVegetation.js# Instanced branching rain-trees, palms, grass & stones
        ├── createRoadwayDetails.js     # Signals, crossings, gantries, street props & traffic
        └── createNaturalEffects.js     # Monsoon rain streaks, tire spray, motes & birds
```

---

## Quick Start

### Prerequisites
- [Node.js](https://nodejs.org/) 18+ and npm

### Run Locally
```bash
git clone https://github.com/nadiw1245/lanka-metro-3d.git
cd lanka-metro-3d
npm install
npm run dev
```
Open **http://127.0.0.1:8890/** in any WebGL2-capable desktop or mobile browser.

### Production Build
```bash
npm run build
npm run preview
```

### Live Hosting with GitHub Pages
This repository includes `.github/workflows/deploy.yml` and `base: './'` in `vite.config.js`. Every push to `main` automatically builds `dist/` and deploys the live 3D simulation to **[https://nadiw1245.github.io/lanka-metro-3d/](https://nadiw1245.github.io/lanka-metro-3d/)**.

---

## License

Released under the [MIT License](./LICENSE).
