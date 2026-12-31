# Aetherweave

A real-time 3rd-person elemental spell-weaving 3D web game inspired by *Legend of Legaia* (1998), built with **Three.js**, **TypeScript**, and **Vite**.

### **[▶ Play Live on GitHub Pages](https://chrisgeorgeii.github.io/aetherweave/)**

---

## Highlights

- **Real-Time Tactical Spell Bar:** Queue elements on the fly—even while holding Block—and press Cast to unleash left-to-right chains with overlapping **Chain Arts**. Your bar capacity grows from **4 → 12 spaces** as you level up.
- **8 Elements · 4-Slot Archetype Loadouts:** Equip 4 of 8 elements (`Fire`, `Water`, `Earth`, `Air` [1 space] · `Light`, `Dark`, `Nature`, `Arcane` [2 spaces]) at the Nexus Loadout Shrine to build your archetype.
- **25 Dual-Purpose Starter Spells:** Sequence order matters (`Fire → Earth` = **Lava Bolt**, `Earth → Fire` = **Magma Wall**). Every combo serves both combat/PvP utility and Elemental Sanctum puzzle trials, tracked in your in-game **Grimoire** with portable Save Codes.
- **Mana-as-Guard & Perfect Block:** Clean 2-bar HUD (HP + Mana). Normal blocks mitigate ~80% damage using Mana; timed **Perfect Blocks** cost 0 Mana and restore a burst of Mana.
- **Deep Systemic Chemistry:** Surfaces (`Lava`, `Wet`, `Frozen`, `Burning`, `Vines`, `Shadow`) and clouds (`Steam`, `Mist`, `Ash`) spread and react dynamically across the arena.
- **Cross-Platform & 4K Ready:** Plays on PC (Chrome, Opera, Edge), Mac (Safari), Steam Machine (Chrome + Xbox Controller-first menus), Mobile Phones (Touch D-Pad, zero double-tap zoom), and 4K TVs (`3840×2160` + Fullscreen Mode) with 100% procedural Web Audio.

---

## Controls

| Action | Keyboard + Mouse (FPS Mode) | Xbox Controller | Mobile Touch |
| :--- | :--- | :--- | :--- |
| **Move / Strafe** | `W A S D` · `Arrows` · `Numpad 8 4 2 6` | Left Stick | Bottom-Left 8-Way D-Pad |
| **Aim Crosshair** | Move Mouse *(Click screen to lock)* | Right Stick | Drag Screen |
| **Queue Elements 1–4** | `1`, `2`, `3`, `4` | `A`, `B`, `X`, `Y` | 4 Element Buttons |
| **Cast Queued Bar** | Left Click *(or `Numpad 0`)* | `RT` | `CAST` Button |
| **Block / Perfect Block** | Hold Right Click or `Shift` | Hold `LT` | Hold `BLK` Button |
| **Dodge / Dash** | `Space` *(or `C` / `Ctrl`)* | `RB` | `DDG` Button |
| **Clear Spell Bar** | `Q` *(or Middle Click / `Backspace`)* | `LB` | `CLR` Button |
| **Lock-On Toggle** | `Tab` | `R3` | `LOCK` Button |
| **Interact** | `E` / `F` | `D-Pad ↑` | Tap Prompt |
| **Grimoire / Settings** | `G` *(or `Esc` to unlock mouse)* | `Start` / `Menu` | Top-Right Menu Button |
| **Fullscreen** | `F11` / Top-Right Button | `Select` / `View` | Top-Right Button |

---

## Local Development

```bash
npm install
npm test
npm run dev
```

Build for production:

```bash
npm run build
```

---

## License

MIT — see [LICENSE](LICENSE).
