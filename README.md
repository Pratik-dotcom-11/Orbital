<div align="center">

<h1>ORBITAL — Beyond the Known</h1>

<p><strong><em>Explore the Universe. Beyond the Known.</em></strong></p>

<p>
  An immersive, interactive 3D space exploration web application built with React, Three.js, React Three Fiber, and custom GLSL shaders—bringing planetary orbits, an interactive Earth globe, observatory-sourced nebulae, a barred-spiral Milky Way model, and deep-space simulations directly to the browser.
</p>

<p>
  <a href="#overview">Overview</a> •
  <a href="#screenshots">Screenshots</a> •
  <a href="#features">Features</a> •
  <a href="#tech-stack">Tech Stack</a> •
  <a href="#architecture">Architecture</a> •
  <a href="#setup">Setup</a> •
  <a href="#creator">Creator</a>
</p>

<p>
  <img src="https://img.shields.io/badge/React-19-39CFFF?style=for-the-badge&logo=react&logoColor=03040A" alt="React 19" />
  <img src="https://img.shields.io/badge/TypeScript-7.0-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript" />
  <img src="https://img.shields.io/badge/Three.js-0.187-8057FF?style=for-the-badge&logo=threedotjs&logoColor=white" alt="Three.js" />
  <img src="https://img.shields.io/badge/Vite-8.3-646CFF?style=for-the-badge&logo=vite&logoColor=white" alt="Vite" />
  <img src="https://img.shields.io/badge/Tailwind_CSS-v4-38D9C8?style=for-the-badge&logo=tailwindcss&logoColor=03040A" alt="Tailwind CSS v4" />
  <img src="https://img.shields.io/badge/GLSL-Custom_Shaders-EC4899?style=for-the-badge" alt="GLSL Custom Shaders" />
</p>

<p>
  <a href="https://github.com/Pratik-dotcom-11">
    <img src="https://img.shields.io/badge/GitHub-Pratik--dotcom--11-181717?style=flat-square&logo=github&logoColor=white" alt="Creator GitHub" />
  </a>
  <a href="https://www.linkedin.com/in/pratik-ghosh-255b0a32b/">
    <img src="https://img.shields.io/badge/LinkedIn-Pratik_Ghosh-0A66C2?style=flat-square&logo=linkedin&logoColor=white" alt="Creator LinkedIn" />
  </a>
  <img src="https://img.shields.io/badge/Source_Control-Git_%26_GitHub-0D1117?style=flat-square&logo=git&logoColor=39CFFF" alt="Source Control: Git & GitHub" />
</p>

<br />

<img src="docs/screenshots/home.png" alt="ORBITAL Home — Low Earth Orbit 3D Hero" width="100%" />

</div>

---

<a id="overview"></a>
## 🌌 Project Overview

**ORBITAL — Beyond the Known** is an interactive 3D astronomical exploration platform designed to make space science visual, tactile, and memorable inside any modern web browser. Rather than presenting static encyclopedia entries, ORBITAL places users inside real-time WebGL environments where they can orbit planets in simulated Keplerian time, inspect geographic layers on a 3D Earth globe, travel through eight observatory-photographed nebulae, chart the structure of the Milky Way, and view relativistic deep-space visualizations.

### Goals & Design Intent
- **Interactive Learning**: Pair real-time 3D scenes directly with structured physical, orbital, and discovery telemetry drawn from publicly available astronomical references (NASA Planetary Fact Sheet, JPL Small-Body Database, Natural Earth 1:110m, NASA/ESA/Hubble, JWST, and ESO/VLT releases).
- **Spatial Intuition**: Let users zoom, rotate, switch between cinematic and scientific scale modes, and jump seamlessly from Low Earth Orbit out to intergalactic space.
- **Cinematic Craft with Honest Visualization**: Combine custom atmospheric scattering, solar corona shaders, accretion disk lensing, and ambient procedural audio while clearly distinguishing genuine observatory photography from artistic 2.5D/3D reconstructions and simplified orbital models.
- **Cross-Device Accessibility**: Provide dedicated desktop side panels and responsive mobile bottom sheets, keyboard shortcuts, reduced-motion handling for the intro sequence, adaptive resolution scaling, and four selectable rendering quality tiers.

---

## 🎯 Problem Statement

Traditional online astronomy resources often create a gap between curiosity and spatial understanding:

| Challenge | How ORBITAL Addresses It |
| :--- | :--- |
| Static images and walls of text make cosmic scale feel abstract. | Real-time 3D scenes let users orbit, zoom, and inspect worlds and structures from multiple angles. |
| Flat diagrams obscure spatial relationships between planets, moons, and galactic arms. | Heliocentric Keplerian orbits, parent-child moon systems, and a 3D barred-spiral Milky Way map connect objects visually. |
| Scientific facts often feel disconnected from visual exploration. | Selecting any planet, geographic landmark, nebula feature, galactic region, or deep-space environment opens a contextual telemetry panel alongside the camera focus. |
| Many educational viewers lack an engaging entry point into astronomy. | A scroll-driven 6-stage cinematic landing journey, guided 6-stage nebula tours, and searchable Astronomical Catalog lower the barrier to exploration. |

> **Scientific Honesty Note:** ORBITAL is an educational and visual exploration web application. It is **not** intended to replace professional planetarium software, high-precision ephemerides (such as JPL Horizons DE440), or scientific research tools.

---

<a id="screenshots"></a>
## 📸 Website Screenshots

All screenshots below are genuine `1440×900` desktop captures of the running ORBITAL application.

### 1. Animated Logo Introduction (2.5s Sequence)
<img src="docs/screenshots/intro.png" alt="ORBITAL 2.5-second animated logo intro" width="100%" />

> **Animated Intro Sequence** — A GSAP-synchronized 2.5-second opening renders deep-space nebula clouds, parallax stars, orbital dust, a luminous cyan-violet orbital ring traced by a moving comet head, and the staggered `ORBITAL — BEYOND THE KNOWN` wordmark before dissolving seamlessly into the live 3D Earth hero.

### 2. Home / Landing Page — Stage 1: Origin
<img src="docs/screenshots/home.png" alt="ORBITAL Home landing page showing 3D Earth and Moon" width="100%" />

> **Home Showcase (Low Earth Orbit)** — A native-scroll 6-stage journey layered transparently over a live 3D WebGL scene, opening on Earth and the Moon with atmospheric limb scattering, cursor-responsive parallax, navigation links, and a stage progress rail.

### 3. Home Scroll Journey — Stage 5: Sagittarius A*
<img src="docs/screenshots/stage-black-hole.png" alt="ORBITAL Stage 5 scroll showcase featuring Sagittarius A*" width="100%" />

> **Scroll-Driven Black Hole Stage** — Scrolling down the landing page flies the camera through the Solar System, a 3D gallery of all eight nebulae, the Milky Way, and directly beside Sagittarius A* with interactive feature chips (`Event Horizon`, `Accretion Disk`, `Photon Ring`, and `S2 Star Orbit`).

### 4. Solar System Explorer
<img src="docs/screenshots/solar-system.png" alt="ORBITAL Solar System interactive 3D simulator" width="100%" />

> **Interactive Solar System** — Displays the Sun with animated solar prominence loops, all eight planets, major moons, asteroid belt particles, dwarf planets, and Comet 1P/Halley orbiting with mean J2000 Keplerian elements, paired with a collapsible date/speed controller (`Cinematic` / `Scientific` scale modes).

### 5. Interactive 3D Earth Globe
<img src="docs/screenshots/earth-explorer.png" alt="ORBITAL interactive 3D Earth Explorer" width="100%" />

> **Earth Explorer** — Features Natural Earth 1:110m coastlines and country borders alongside toggleable surface layers (Natural Satellite Surface, Nighttime City Lights, Global Cloud Layer, Atmospheric Scattering, Terrain Relief Bump, Political Borders, Lat/Lon Grid & Tropics, and Elevation & Bathymetry), quick-jump landmarks, and click-to-inspect coordinates.

### 6. Nebula Explorer
<img src="docs/screenshots/nebula-explorer.png" alt="ORBITAL Nebula Explorer featuring Orion Nebula M42" width="100%" />

> **Nebula Explorer (Orion Nebula · M42 / NGC 1976)** — Combines real NASA/ESA/Hubble, JWST, and ESO/VLT imagery with multi-layered gas veils, spectral filters (`Visible`, `H-Alpha (656 nm)`, `O-III (501 nm)`, `Infrared`), brightness/density sliders, interactive astronomical feature pins, and a Guided/Free 6-stage scroll scrubber bar.

### 7. Milky Way Galaxy Map
<img src="docs/screenshots/milky-way.png" alt="ORBITAL interactive Milky Way barred spiral galaxy map" width="100%" />

> **Milky Way Structure** — A 3D barred-spiral reconstruction highlighting the central bulge and bar, Sagittarius A*, the four major spiral arms, dark dust lanes, H II star-forming complexes, halo globular clusters, and a luminous `Orion Spur (Solar System)` marker alongside detailed region telemetry.

### 8. Deep Space Exploration
<img src="docs/screenshots/deep-space.png" alt="ORBITAL Deep Space Sagittarius A* black hole simulation" width="100%" />

> **Deep Space Environments** — Relativistic visual simulation of Sagittarius A* featuring a Doppler-shifted accretion disk and gravitationally lensed upper/lower arches framing the event horizon shadow, plus direct switching across six additional deep-space destinations.

### 9. Discoveries — Astronomical Catalog
<img src="docs/screenshots/discoveries.png" alt="ORBITAL Discoveries searchable astronomical catalog" width="100%" />

> **Astronomical Catalog** — A searchable, filterable drawer (`All`, `Planets`, `Dwarfs`, `Moons`, `Nebulas`, `Deep Space`) allowing instant camera jumps to any celestial body, nebula, galactic landmark, or deep-space simulation.

### 10. Settings & Interface Controls
<img src="docs/screenshots/settings.png" alt="ORBITAL Settings panel" width="100%" />

> **Settings & Controls** — Centralizes four rendering quality presets (`Cinematic`, `High`, `Balanced`, `Performance`), unit systems (`Metric`, `Imperial`, `AU`), display toggles (orbital paths, 3D labels, minor bodies, cursor parallax), optional Web Audio ambient space soundscape controls, keyboard shortcut reference, and a button to replay the intro sequence.

---

<a id="features"></a>
## ✨ Key Features

### 🪐 Solar System Simulator (`src/scenes/SolarSystemScene.tsx`)
- **28 cataloged bodies** powered by mean Epoch J2000.0 Keplerian orbital elements (`src/data/solarSystemData.ts` & `src/utils/orbitalMechanics.ts`):
  - **1 Star**: Sun (`Sol · G2V`) with custom procedural corona and prominence shaders
  - **8 Planets**: Mercury, Venus (with toggleable cloud vs. surface view), Earth, Mars, Jupiter, Saturn (rings), Uranus (rings), Neptune
  - **5 Dwarf Planets**: Ceres, Pluto, Haumea, Makemake, Eris
  - **13 Major Moons**: Moon, Phobos, Deimos, Io, Europa, Ganymede, Callisto, Titan, Enceladus, Rhea, Titania, Oberon, Triton
  - **1 Comet**: 1P/Halley (periodic comet)
- **Additional Visuals**: Main asteroid belt, Kuiper belt toggle, shooting stars, and optional 3D labels and orbit lines.
- **Time & Scale Controls**: Play/pause orbital simulation, scrub dates directly, adjust speed presets (`-1mo`, `1d/s`, `12d/s`, `1mo/s`, `1yr/s`), and switch between **Cinematic** and **Scientific** proportional scale modes.

### 🌍 Interactive Earth Explorer (`src/scenes/EarthExplorerScene.tsx`)
- **8 Toggleable Globe Layers**:
  1. Natural Satellite Surface
  2. Nighttime City Lights
  3. Global Cloud Layer
  4. Atmospheric Scattering
  5. Terrain Relief Bump
  6. Political Borders (`110m`)
  7. Lat / Lon Grid & Tropics
  8. Elevation & Bathymetry
- **Real Vector Geography**: Coastlines and country boundaries rendered procedurally from the bundled public-domain **Natural Earth 1:110m** TopoJSON dataset (`world-atlas` + `topojson-client`).
- **Interactive Inspection**: Click anywhere on the globe to inspect latitude/longitude coordinates, regional classification, and elevation/depth estimates, or jump via quick-location shortcuts (`Pacific Ocean`, `Himalayas`, `Andes Mountains`, `Sahara Desert`, `Antarctica`, `New York City`, `London`, `Tokyo`).

### 🌫️ Nebula Explorer (`src/scenes/NebulaExplorerScene.tsx`)
Eight individually configured 2.5D/3D nebula environments grounded in genuine observatory photographs stored in `public/nebulae/`:

| # | Nebula | Designation | Constellation | Classification | Distance | Infrared Release |
| :-: | :--- | :--- | :--- | :--- | :--- | :-: |
| 1 | **Orion Nebula** | M42 · NGC 1976 | Orion | Diffuse Emission / Reflection | ~1,344 ± 20 ly | — |
| 2 | **Eagle Nebula** | M16 · NGC 6611 | Serpens | Emission Nebula & H II Region | ~5,700 ± 400 ly | Yes (`eagle-m16-ir.jpg`) |
| 3 | **Carina Nebula** | NGC 3372 · Caldwell 92 | Carina | Giant H II Complex & Emission | ~8,500 ly (approx.) | — |
| 4 | **Crab Nebula** | M1 · NGC 1952 | Taurus | Pulsar Wind Supernova Remnant | ~6,500 ± 1,600 ly | Yes (`crab-m1-ir.jpg`) |
| 5 | **Ring Nebula** | M57 · NGC 6720 | Lyra | Planetary Nebula | ~2,567 ± 120 ly | Yes (`ring-m57-ir.jpg`) |
| 6 | **Helix Nebula** | NGC 7293 · Caldwell 63 | Aquarius | Planetary Nebula | ~655 ± 13 ly | — |
| 7 | **Horsehead Nebula** | Barnard 33 · IC 434 | Orion | Dark Molecular Cloud | ~1,375 ± 70 ly | Yes (`horsehead-ic434-ir.jpg`) |
| 8 | **Lagoon Nebula** | M8 · NGC 6523 | Sagittarius | Giant Interstellar Cloud / H II | ~4,100 ± 400 ly | — |

- **Exploration Controls**: Toggle between **Guided** (6-stage scroll-synchronized journey with pause/resume scrubber) and **Free** camera modes.
- **Spectral Filters & Visual Tuning**: Switch between `Visible`, `H-Alpha (656 nm)`, `O-III (501 nm)`, and `Infrared` (uses real JWST/HST infrared plates on Eagle, Crab, Ring, and Horsehead), plus sliders for brightness, star density, and particle density.
- **Interactive Structures**: Pixel-aligned clickable feature markers reveal scientific descriptions and significance, accompanied by optional spatially panned harmonic chimes.
- *Disclaimer:* As noted inside the app metadata, the 2.5D depth relief and layered gas veils are artistic, scientifically informed approximations derived from 2D observatory photographs—not direct measured 3D volumetric scans.

### 🌀 Milky Way Galaxy (`src/scenes/MilkyWayScene.tsx`)
Interactive 3D barred-spiral reconstruction covering **10 selectable galactic regions**:
- **Milky Way Overview** (SBbc barred spiral, ~105,700 ly estimated diameter)
- **Sagittarius A\*** (supermassive black hole anchor at Galactic Centre)
- **Galactic Centre & Bar** (~27,000 ly tilted bar and nuclear bulge)
- **Orion Spur (Solar System)** (`YOU ARE HERE` marker at ~26,700 ly from center)
- **Scutum–Centaurus Arm**, **Perseus Arm**, **Sagittarius Arm**, **Norma–Outer Arm**
- **W51 Star-Forming Complex** & **Galactic Halo & Globulars**

### 🕳️ Deep Space Environments (`src/scenes/DeepSpace.tsx`)
Seven distinct deep-space visual environments:
1. **Sagittarius A\* Black Hole** — Relativistic visual simulation with Doppler-shifted accretion disk and lensed photon arches inspired by EHT (2022)
2. **Andromeda Spiral (M31)** — Nearest major spiral galaxy reconstruction
3. **TRAPPIST-1 System** — Compact M-dwarf system with seven terrestrial exoplanets on real orbital periods (1.51–18.77 days)
4. **Hercules Globular Cluster (M13 · NGC 6205)** — Dense spherical ancient star swarm
5. **Veil Supernova Remnant (NGC 6960 / 6992)** — Filamentary shock shell visualization
6. **Pleiades Open Cluster (M45)** — Young blue B-type stars embedded in reflection dust
7. **Intergalactic Deep Field** — Macroscopic vantage toward distant unresolved galaxies

### 🎛️ Interface, Controls & Engineering Polish
- **2.5-Second Cinematic Intro (`OrbitalIntro.tsx`)**: GSAP-timed canvas/DOM animation with a pop-up reveal opening, continuous orbital ring sweep, metallic sheen pass, zero duplicate instances, smooth WebGL handoff, and `prefers-reduced-motion` support.
- **Persistent Camera & Dock Controls (`BottomDock.tsx`)**: Quick toggle between Earth Globe & Solar System, Zoom In / Zoom Out, Reset View, Cinematic Orbit toggle, Fullscreen toggle, and collapsible dock.
- **Discoveries Catalog & Settings Drawers**: Instant global search and category filtering; persistent user preferences via `localStorage` (`orbital_prefs_v2`).
- **Procedural Web Audio Soundscape (`AudioSystem.tsx` & `NebulaAudioEngine.tsx`)**: 100% Web Audio API synthesized ambient space audio and feature chimes—**disabled/muted by default** until explicitly turned on by the user.
- **Performance Architecture**: Lazy-mounts only the active 3D scene inside `OrbitalCanvas.tsx`, frame-slices procedural sky and Earth texture generation during the intro, caps particle/texture budgets on mobile viewports, adapts DPR dynamically during sustained frame drift, and provides a `WebGLFallback` + React error boundary.
- **Keyboard Shortcuts**:

| Key | Action |
| :-: | :--- |
| `1` – `8` | Focus planets Mercury through Neptune (Solar System mode) |
| `E` | Toggle Earth Globe Explorer |
| `P` | Play / Pause orbital time simulation |
| `R` | Reset camera view for the active environment |
| `Space` | Toggle Cinematic Mode (outside Home) |
| `H` | Collapse / Expand bottom control dock |
| `Esc` | Dismiss intro, close open panel/drawer, or clear selection |

---

<a id="tech-stack"></a>
## 🛠️ Technology Stack

Verified directly from `package.json` and imports across `src/`:

| Layer | Technologies |
| :--- | :--- |
| **Framework & Language** | React 19 (`react`, `react-dom`), TypeScript (`typescript`) |
| **Build Tool** | Vite 8 (`vite`, `@vitejs/plugin-react`), ESBuild |
| **Styling & Icons** | Tailwind CSS v4 (`tailwindcss`, `@tailwindcss/vite`), Lucide React (`lucide-react`), Google Fonts (`Outfit`, `Plus Jakarta Sans`, `IBM Plex Mono`) |
| **3D Rendering & Shaders** | Three.js (`three`), React Three Fiber (`@react-three/fiber`), Drei (`@react-three/drei`), custom GLSL vertex/fragment shaders |
| **Animation** | GSAP (`gsap`) for intro & camera timelines, Framer Motion (`framer-motion`) for UI panels & transitions |
| **State Management** | Zustand (`zustand`) with `localStorage` preference persistence |
| **Geographic Data** | `world-atlas` (Natural Earth 1:110m TopoJSON) + `topojson-client` |
| **Audio** | Browser Web Audio API (procedural synthesis, zero external audio assets) |
| **Deployment** | Vercel static/SPA hosting (Vite production bundle) |

> *Note:* Although template entries such as `@google/genai` and `express` appear in `package.json`, the application in `src/` runs completely client-side and does not call any backend or AI APIs.

---

<a id="architecture"></a>
## 🗂️ Project Architecture

```text
ORBITAL/
├── docs/
│   └── screenshots/              # Verified desktop screenshots used in this README
├── public/
│   └── nebulae/                  # Bundled NASA/ESA/Hubble, JWST & ESO/VLT photographs
│       ├── carina-ngc3372.jpg
│       ├── crab-m1.jpg / crab-m1-ir.jpg
│       ├── eagle-m16.jpg / eagle-m16-ir.jpg
│       ├── helix-ngc7293.jpg
│       ├── horsehead-ic434.jpg / horsehead-ic434-ir.jpg
│       ├── lagoon-m8.jpg
│       ├── orion-m42.jpg
│       └── ring-m57.jpg / ring-m57-ir.jpg
├── src/
│   ├── components/
│   │   ├── controls/             # BottomDock, TimeControlBar, NebulaExplorationBar
│   │   ├── home/                 # HomeLanding (6-stage native-scroll showcase)
│   │   ├── interface/            # CosmicCursor, FilmGrainOverlay, HoverLabel
│   │   ├── loading/              # OrbitalIntro (2.5s GSAP sequence), WebGLFallback
│   │   ├── navigation/           # TopNav, MobileSectionBar, MobileSheet
│   │   └── panels/               # BodyInfoPanel, DiscoverPanel, EarthControlPanel, ModeExplorerBar, SettingsPanel
│   ├── data/                     # solarSystemData, nebulaData, galaxyData, earthGeographyData, celestialData
│   ├── milkyway/                 # Milky Way & Sagittarius A* GLSL shaders
│   ├── nebulae/                  # 8 nebula scene modules, volumetric core, markers, engine & shaders
│   ├── objects/                  # Planet, Moon, SolarSun, SolarBody, AsteroidBelt, Starfield, DeepSpaceSky, ShootingStars
│   ├── scenes/                   # OrbitalCanvas, HomeHeroScene, SolarSystemScene, EarthExplorerScene, NebulaExplorerScene, MilkyWayScene, DeepSpace
│   ├── shaders/                  # Shared atmospheric, night-light, outer glow & accretion disk GLSL shaders
│   ├── store/                    # useOrbitalStore (Zustand state & persisted prefs)
│   ├── styles/                   # colorSystem tokens
│   ├── systems/                  # CameraController, LightingSystem, AudioSystem, NebulaAudioEngine, NebulaScrollEngine
│   ├── utils/                    # orbitalMechanics, earthTextures, planetTextures, proceduralTextures, webgl, simClock, scroll states
│   ├── App.tsx                   # Root layout, scene shell & global keyboard shortcuts
│   ├── index.css                 # Tailwind v4 entry & theme tokens
│   └── main.tsx                  # React DOM mount point
├── index.html                    # Entry HTML, metadata & Google Fonts
├── metadata.json                 # Project identity metadata
├── package.json                  # Dependencies & npm scripts
├── tsconfig.json                 # TypeScript configuration
└── vite.config.ts                # Vite build & alias configuration
```

---

<a id="setup"></a>
## 💻 Installation & Local Development

### Prerequisites
- **Node.js** `18+` (or **Bun**, since `bun.lock` is included)
- A modern browser with **WebGL** support (Chrome, Edge, Firefox, or Safari)

### 1. Clone the Repository
```bash
git clone <your-orbital-github-repository-url>
cd <repository-folder>
```
*(Replace `<your-orbital-github-repository-url>` with the repository URL where you host your copy on GitHub.)*

### 2. Install Dependencies
Using **npm**:
```bash
npm install
```
Or using **Bun**:
```bash
bun install
```

### 3. Environment Variables
No API keys or secrets are required to run ORBITAL locally—the entire interactive 3D application operates client-side.

### 4. Start the Development Server
```bash
npm run dev
```
By default, Vite serves the app on **`http://localhost:3000`** (`vite --port=3000 --host=0.0.0.0`).

### 5. Type Check, Build & Preview
```bash
npm run lint      # Run TypeScript type checking (tsc --noEmit)
npm run build     # Build optimized production bundle into dist/
npm run preview   # Preview the production dist/ bundle locally
npm run clean     # Remove dist/ build output
```

---

## 🌐 Live Demo & Deployment

- **Deployment Platform:** Vercel (configured directly for the Vite SPA output in `dist/`).
- **Live Site (observed in project screenshots):** `https://space-orbital.vercel.app`

### Deploying Your Own Copy on Vercel
1. Push your repository to **GitHub**.
2. Import the repository inside [Vercel](https://vercel.com/).
3. Configure the build settings (Vercel auto-detects Vite):
   - **Framework Preset:** `Vite`
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
4. Deploy—no secret environment variables are required.

---

<a id="creator"></a>
## 👨‍💻 Creator & Developer

<div align="center">

### **Created and Developed by: Pratik Ghosh**

*Independently developed interactive 3D space exploration project focused on immersive web graphics, real-time visualization, and accessible astronomy storytelling.*

<p>
  <a href="https://github.com/Pratik-dotcom-11">
    <img src="https://img.shields.io/badge/GitHub-Pratik--dotcom--11-181717?style=for-the-badge&logo=github&logoColor=white" alt="Pratik Ghosh on GitHub" />
  </a>
  <a href="https://www.linkedin.com/in/pratik-ghosh-255b0a32b/">
    <img src="https://img.shields.io/badge/LinkedIn-Pratik_Ghosh-0A66C2?style=for-the-badge&logo=linkedin&logoColor=white" alt="Pratik Ghosh on LinkedIn" />
  </a>
</p>

</div>

---

## 🔀 Source Control & Version Management

ORBITAL uses **Git** and **GitHub** for source control and version management:
- **Centralized Hosting:** Source code is maintained inside a GitHub repository.
- **History Tracking:** Git tracks every code, shader, asset, and documentation revision over time.
- **Structured Commits:** Commits record feature additions, bug fixes, visual refinements, and performance optimizations.
- **Branching Workflow:** Feature branches allow isolated experimentation before merging changes into the main branch.

> *Note:* This workspace export does not contain a local `.git/` directory or configured remote URL, so repository-specific star, fork, commit-activity, and last-commit badges are intentionally omitted rather than fabricated.

---

## 🗺️ Future Development

### Implemented
- [x] 2.5-second GSAP-synchronized cinematic logo intro with reduced-motion fallback
- [x] 6-stage native-scroll Home showcase layered over live WebGL scenes
- [x] Solar System simulator with 28 cataloged bodies (J2000 mean Keplerian elements), asteroid & Kuiper belts, time scrubber, and Cinematic/Scientific scale toggle
- [x] Interactive 3D Earth Explorer with 8 toggleable layers and Natural Earth 1:110m vector coastlines/borders
- [x] Nebula Explorer featuring 8 real observatory-sourced nebulae, infrared views (Eagle, Crab, Ring, Horsehead), spectral filters, interactive structure pins, and 6-stage guided tours
- [x] Interactive 3D Milky Way reconstruction with 10 selectable galactic regions
- [x] 7 Deep Space environments including relativistic Sagittarius A* simulation, M31, TRAPPIST-1, M13, Veil Remnant, M45, and Intergalactic Deep Field
- [x] Searchable Discoveries catalog, Settings drawer, keyboard shortcuts, and optional Web Audio procedural soundscape
- [x] Responsive desktop panels, mobile bottom sheets, adaptive DPR governor, and WebGL error fallback

### Current Scientific / Technical Limitations
- [ ] Orbital positions use mean J2000 Keplerian elements rather than full n-body or JPL Horizons perturbation ephemerides
- [ ] 2.5D nebula relief depth and Milky Way spiral geometry are artistic, scientifically informed reconstructions rather than direct 3D volumetric scans
- [ ] Accretion disk and relativistic lensing visuals are shader approximations inspired by EHT (2022) rather than full general-relativistic ray-traced geodesics

### Planned Future Enhancements
- [ ] Add live spacecraft / mission trajectory overlays and expanded exoplanet catalog views
- [ ] Add side-by-side wavelength comparison slider for nebulae with optical + infrared plates
- [ ] Add higher-resolution optional Earth texture packs and saved custom bookmarks/tours
- [ ] Include an explicit open-source `LICENSE` file in the repository root
- [ ] Add automated visual regression checks across desktop and mobile viewports

---

## 🤝 Contributing

Contributions, bug reports, and ideas are welcome!

1. **Fork** the repository on GitHub.
2. **Create a feature branch** from `main`:
   ```bash
   git checkout -b feat/your-feature-name
   ```
3. **Make your changes**, keeping code clean and modular.
4. **Verify TypeScript and build checks**:
   ```bash
   npm run lint
   npm run build
   ```
5. **Commit** your changes with a clear message:
   ```bash
   git commit -m "feat: describe your improvement"
   ```
6. **Push** to your fork and open a **Pull Request** describing what changed and why.

---

## 📄 License & Acknowledgements

### License
No `LICENSE` file is currently present in this repository. All rights remain reserved by the creator until an explicit license file is added.

### Data, Imagery & Open-Source Acknowledgements
- **Planetary & Small-Body Data:** NASA Planetary Fact Sheet (NSSDC) & NASA/JPL Small-Body Database (Epoch J2000.0).
- **Earth Geography & Coastlines:** [Natural Earth](https://www.naturalearthdata.com/) 1:110m public-domain dataset via [`world-atlas`](https://github.com/topojson/world-atlas) and `topojson-client`.
- **Observatory Nebula Imagery (`public/nebulae/`):**
  - *Orion Nebula (M42)* — NASA, ESA, M. Robberto (STScI/ESA) & Hubble Orion Treasury Project Team (`heic0601a`)
  - *Eagle Nebula (M16)* — NASA, ESA, Hubble Heritage Team (`heic1501a`) & infrared release
  - *Carina Nebula (NGC 3372)* — NASA, ESA, CSA, STScI — JWST NIRCam Cosmic Cliffs (`weic2205a`)
  - *Crab Nebula (M1)* — NASA, ESA, J. Hester & A. Loll (ASU) — Hubble (`heic0515a`) & infrared release
  - *Ring Nebula (M57)* — NASA, ESA, Hubble Heritage Team (`heic1310a`) & infrared release
  - *Helix Nebula (NGC 7293)* — NASA, ESA, C. R. O'Dell (Vanderbilt), M. Meixner & P. McCullough (STScI) (`opo0432d`)
  - *Horsehead Nebula (Barnard 33 / IC 434)* — ESO / Very Large Telescope (`eso0202a`) & infrared release
  - *Lagoon Nebula (M8)* — NASA, ESA, STScI — Hubble 28th Anniversary (`heic1808a`)
- **Galactic & Black Hole References:** Scientific context informed by Gaia, Spitzer/2MASS, 21-cm H I surveys, and the Event Horizon Telescope (2022) Sagittarius A\* collaboration.
- **Open-Source Libraries:** React, Three.js, React Three Fiber, Drei, GSAP, Framer Motion, Zustand, Tailwind CSS, Vite, TypeScript, and Lucide Icons.

---

<div align="center">
  <sub>Built with curiosity and WebGL by <strong>Pratik Ghosh</strong> · <strong>ORBITAL — Beyond the Known</strong></sub>
</div>
