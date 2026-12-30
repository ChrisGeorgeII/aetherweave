# Aetherweave — Technical Architecture Blueprint

> **Goal:** A $0-cost, 100% open-source, static-hosted 3D web game that runs crisply at **4K (3840×2160)**, plays smoothly on **PC (Chrome, Opera, Edge)**, **Mac (Safari)**, **Steam Machine (Chrome)**, and **Mobile Phones** (with zero double-tap zoom), and supports **Xbox Controllers** out of the box.

---

## 1. Tech Stack (100% Free & Publicly Accessible)

| Layer | Technology | License / Cost | Why This Choice |
| :--- | :--- | :--- | :--- |
| **3D Rendering** | **Three.js** (WebGL2) | MIT / Free | Industry-standard web 3D; crisp stylized cel-shaded/low-poly visuals; rock-solid on Safari, Chrome, Opera, Edge, Steam Machine, and Mobile; zero WASM/COOP/COEP header issues on GitHub Pages. |
| **Language** | **TypeScript** | Apache 2.0 / Free | Strong typing for the Spell Pattern Scanner, element state machines, and future network message schemas. |
| **Build Tool** | **Vite** | MIT / Free | Instant local HMR dev server, tiny tree-shaken static production bundles (`dist/`), effortless GitHub Pages base-path support. |
| **UI / HUD** | **Lightweight HTML/CSS Overlay** (Vanilla TS or Preact) | MIT / Free | Crisp vector text and SVG icons at 4K (3840×2160) and phone screens; easy responsive scaling and controller focus navigation without bloating bundle size. |
| **3D Assets & Audio** | **Procedural Geometry + Blender (glTF/GLB) + Web Audio API** | Free / Open Source | Procedural stylized runes/particles + lightweight `.glb` meshes keep GitHub Pages load times under a few seconds. |
| **Hosting & CI/CD** | **GitHub Pages + GitHub Actions** | Free (Public Repo) | Automatic build & deploy on `git push` to `main`. Zero servers, zero paid plans. |

---

## 2. Clean Modular Architecture (MMO/PvP-Ready Separation)

Even though Phase 1 is solo PvE + Sandbox, separating **Simulation Logic** from **Rendering & Input** prevents costly rewrites when adding Phase 2 PvP or Phase 3 MMO networking:

```text
src/
├── core/
│   ├── engine.ts            # Fixed-timestep loop (60 Hz sim + variable render interpolation)
│   ├── eventBus.ts          # Typed pub/sub for discoveries, hits, blocks, puzzles
│   └── saveSystem.ts        # localStorage + Base64 JSON export/import save codes
├── sim/                     # Pure deterministic game logic (NO Three.js or DOM imports!)
│   ├── elements.ts          # 8 Base Elements, space costs, mana costs, archetype metadata
│   ├── recipes.ts           # Ordered Spell/Art definitions (combat + puzzle tags)
│   ├── patternScanner.ts    # Left-to-right greedy + chain-art sequence matcher
│   ├── chemistry.ts         # 2.5D tile/volume Elemental Chemistry Grid (spread, reactions, timers)
│   ├── combat.ts            # Player/Construct state, Mana-as-Guard, Perfect Block, slow-walk & cancel
│   ├── projectiles.ts       # Active spells, terrain walls, AoE zones, hitboxes
│   ├── puzzles.ts           # Persistent interactive world objects (ice gates, bridges, shrines, mirrors)
│   └── ai.ts                # Mirror-System PvE Constructs (anti-spam budgets; boss-only rare Multi-Step/Higher Arts)
├── input/
│   ├── inputManager.ts      # Unified ActionState (Move, Look, Queue1-4, Block, Cast, Clear, LockOn)
│   ├── gamepadAdapter.ts    # HTML5 Gamepad API (Xbox Standard Mapping + deadzones + Steam Input)
│   ├── keyboardMouse.ts     # Pointer Lock (optional/toggleable) + WASD + 1-4 + Mouse
│   └── touchAdapter.ts      # Multi-touch virtual joystick + element buttons + zoom prevention
├── render/
│   ├── sceneManager.ts      # Three.js WebGLRenderer, dynamic 4K DPR scaling, resize & fullscreen
│   ├── celMaterial.ts       # Custom stylized Toon/Cel-shading + crisp outline pass
│   ├── weaverRig.ts         # Low-poly Hooded Spellweaver + 3D Orbiting Element Orbs (player & AI)
│   ├── cameraRig.ts         # 3rd-person orbit + smooth Lock-On framing + collision avoidance
│   ├── vfxManager.ts        # Pooled elemental particle bursts, chemistry surface decals & clouds
│   └── worldBuilder.ts      # Elemental Sanctum courtyard, puzzle wings, sparring arena
├── ui/
│   ├── hud.ts               # Bottom-center Legaia Bar, HP/Mana, adaptive Xbox/PC/Touch prompts
│   ├── grimoire.ts          # Controller/Mouse/Touch navigable Spellbook & Loadout swapper
│   └── settings.ts          # Graphics quality (4K Native vs Performance), Fullscreen, Audio, Save Codes
└── audio/
    └── soundManager.ts      # 100% procedural Web Audio API (harmonic element chimes, parry bells, SFX)
```

### Key Algorithm 1: The Pattern Scanner (`src/sim/patternScanner.ts`)
- Maintains a prefix tree (**Trie**) or sorted recipe table of all ordered element sequences (lengths 2 to 6+).
- When **Cast** is triggered on a queued array `Q = [e_0, e_1, ..., e_n]`:
  1. Scan from index `i = 0`.
  2. Find the longest matching recipe starting at `Q[i]`.
  3. If matched: emit the named `SpellArt` into the execution timeline, check if it's newly discovered (triggering Grimoire unlock + Discovery XP), and advance `i` (allowing optional 1-element overlap for **Chain Arts** where the end of Art A seeds Art B).
  4. If no recipe matches at `Q[i]`: emit a fast `BasicPulse(Q[i])` and advance `i += 1`.
- Result: Guaranteed `O(N)` execution time (instantaneous even on a 12-space bar) and 100% deterministic for future PvP netcode.

### Key Algorithm 2: Deep Systemic Chemistry Grid (`src/sim/chemistry.ts`)
- Represents each arena or puzzle wing as a lightweight **2.5D spatial grid** (e.g., 1m × 1m cells) storing `{ surfaceState, surfaceTTL, cloudState, cloudTTL, persistentFlag }`.
- Ticks deterministically at **10 Hz** (decoupled from 60 FPS rendering) so spreading fire/vines, cooling lava into stone + steam, and freezing puddles cost near-zero CPU even on mobile browsers.
- **Combat vs. Puzzle Persistence:** Arena tiles decrement `surfaceTTL` / `cloudTTL` (default 8–15s) and fade cleanly; puzzle-wing tiles flagged `persistentFlag: true` stay active until solved or reset.
- **Rendering:** `vfxManager.ts` renders active chemistry cells via **InstancedMesh** surface decals and pooled billboarded cloud particles (1–2 draw calls total for the entire arena), keeping 4K TV and mobile frame rates locked at 60 FPS.

### Key Algorithm 3: Procedural Harmonic Audio (`src/audio/soundManager.ts`)
- Pure Web Audio API synthesizer (oscillators + filtered noise bursts + envelope shaping) — **0 KB** of external `.mp3`/`.wav` files to download from GitHub Pages.
- Maps the 8 elements to an octave-balanced harmonic scale (e.g., pentatonic/Lydian voicing) so queuing combos produces musical chords, while Perfect Block triggers a shimmering FM bell and Discovery triggers a rising arpeggio.
- Safely unlocks `AudioContext` on the first `pointerdown`, `keydown`, or gamepad button press for macOS/iOS Safari compliance.

---

## 3. Platform & Cross-Browser Compatibility Plan

### 3.1 PC (Chrome, Opera, Edge) & Steam Machine (Chrome)
- **Steam Machine (Chrome) Priority:**
  - **Controller-First Menus:** Every menu (Title, Loadout, Grimoire, Settings, Fullscreen) must be 100% navigable using D-pad/Left Stick + `A` (confirm) / `B` (back), with no mouse required.
  - **Gamepad Polling:** Poll `navigator.getGamepads()` every frame inside `requestAnimationFrame`. Map against the W3C `"standard"` layout (Xbox `A=0, B=1, X=2, Y=3, LB=4, RB=5, LT=6, RT=7, Back=8, Start=9, L3=10, R3=11, D-pad=12–15`, Axes `0–3`) with configurable stick deadzones (`0.15`) and trigger thresholds (`0.2`).
  - **Steam Input Compatibility:** Because SteamOS / Steam Machine often routes controllers through Steam Input into Chrome as a standard XInput/evdev gamepad, include a tiny **Controller Diagnostics / Button Remap** panel in Settings so your friend can verify every button works in Chrome on Steam Machine.
  - **Fullscreen:** Provide an in-game Fullscreen button and controller binding using the Fullscreen API (`document.documentElement.requestFullscreen()`).

### 3.2 Mac (Safari)
- **WebGL2 & Shaders:** Stick strictly to standard WebGL2 / GLSL ES 3.00 features supported by Three.js on Apple Metal-backed WebGL2 (avoid experimental WebGPU-only dependencies as a hard requirement).
- **Safari Fullscreen Fallback:** Check both `requestFullscreen` and `webkitRequestFullscreen` (gracefully hide the fullscreen button on iOS Safari where fullscreen API is restricted on iPhones, while keeping it active on macOS Safari and iPadOS).
- **Audio Unlock:** Safari blocks Web Audio until a user gesture (`pointerdown`, `keydown`, or gamepad button press). Resume `AudioContext` cleanly on the first interaction.

### 3.3 Mobile Phones (No Double-Tap Zoom!)
To strictly prevent accidental double-tap zooming and pinch-zoom interference on iOS and Android:
1. **Viewport Meta Tag (`index.html`):**
   ```html
   <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no, viewport-fit=cover" />
   ```
2. **CSS Touch Action:**
   - Apply `touch-action: none;` on the `<canvas>` and virtual joystick/combat controls (blocks browser pan, pinch-zoom, and double-tap zoom completely).
   - Apply `touch-action: manipulation;` globally on UI buttons (`html, body, button`) to eliminate the 300ms tap delay and disable double-tap-to-zoom on all interactive elements.
   - Add `user-select: none; -webkit-user-select: none; -webkit-touch-callout: none;` so holding the **Block** button never triggers mobile text selection or context menus.
3. **iOS Safari Gesture Guard:** Listen for `gesturestart` / `touchend` rapid-tap events on the game container and call `e.preventDefault()` where needed.
4. **Responsive Layout:** Use CSS `env(safe-area-inset-*)` so touch controls never collide with phone notches or home indicators, and auto-detect touch input to show/hide the touch HUD seamlessly.

### 3.4 4K Screen / TV (3840×2160) & Resolution Scaling
- **Crisp 4K Rendering with Smart Performance Scaling:**
  - Set renderer size to `window.innerWidth × window.innerHeight` and support a **Resolution Scale / Quality** setting in-game:
    - **Auto (Recommended):** `Math.min(window.devicePixelRatio, 2)` — razor-sharp on 4K TVs and Retina displays without melting integrated/mobile GPUs.
    - **Native 4K (100% DPR):** Full native pixel density for high-end PCs on 3840×2160 TVs.
    - **Performance (75% scale):** Smooth 60 FPS on older phones or Steam Machine integrated graphics.
- **Resolution-Independent HUD:**
  - Scale all HUD elements using CSS `clamp()` and viewport units (`vmin` / `rem`) so the Tactical Spell Bar, Mana Bar, and Grimoire remain large, readable from a couch on a 4K TV, and uncrowded on a 6-inch phone screen.

---

## 4. GitHub Pages Deployment Pipeline ($0 Cost)

1. Configure `vite.config.ts` with `base: './'` (or `base: '/<repo-name>/'`) so all JS, CSS, and `.glb` asset paths resolve cleanly on `https://<username>.github.io/<repo-name>/`.
2. Add a GitHub Actions workflow (`.github/workflows/deploy.yml`) using official free actions (`actions/checkout`, `actions/setup-node`, `actions/upload-pages-artifact`, `actions/deploy-pages`) that automatically builds `npm run build` and deploys `dist/` on every push to `main`.
3. **Zero Special Headers Required:** Because we use Three.js (WebGL2) instead of multithreaded WASM (`SharedArrayBuffer`), the game runs natively on standard GitHub Pages without COOP/COEP workarounds.

---

## 5. Future Multiplayer Architecture (Phases 2 & 3)

### Phase 2 — Free Serverless 1v1 / 2v2 PvP (GitHub Pages Compatible)
- Use **WebRTC DataChannels** (e.g., via open-source libraries like **Trystero** or **PeerJS** with free public STUN servers) so two players can join a 4-letter **Room Code** directly on GitHub Pages with **$0 backend hosting**.
- Because `src/sim/` is decoupled from Three.js, peers exchange lightweight input/spell-cast packets (`{ tick, move, block, castSequence }`) over UDP-like unreliable/ordered DataChannels.
- Ideal for testing PvP directly between your 4K PC and your friend's Steam Machine!

### Phase 3 — MMO-Scale Shared Sanctums (Optional Future)
- Move `src/sim/` onto a Node.js/TypeScript authoritative server (e.g., **Colyseus** or raw WebSockets) sharing the exact same TypeScript recipe and combat validation code, while the GitHub Pages frontend acts as the thin 3D client.

---

## 6. Suggested Build Order When Ready to Code

1. **Scaffold & Deploy Early:** Set up Vite + Three.js + TypeScript + GitHub Actions → confirm live "Hello 3D Sanctum" on GitHub Pages across PC, Mac Safari, Steam Machine Chrome, Phone, and 4K TV.
2. **Input & Camera Foundation:** Implement unified Keyboard+Mouse, Xbox Gamepad, and Touch controls (with double-tap zoom disabled) + 3rd-person orbit & Lock-On camera + Fullscreen toggle.
3. **Core Spell Bar & Pattern Scanner:** Build the 4-of-8 element loadout, Tactical Spell Bar UI, Mana + Perfect Block economy, and the Pattern Scanner with the first 10–12 dual-purpose spells.
4. **VFX & World Puzzles:** Add stylized cel-shaded visuals, elemental VFX, the Elemental Sanctum courtyard, training dummies, and the first puzzle wing.
5. **PvE AI & Grimoire Polish:** Add Sanctum Construct enemies, XP/bar growth (4 → 12 spaces), Grimoire UI, and Save Code export/import.
