# Aetherweave

> Real-time 3rd-person elemental spell-weaving 3D web game inspired by *Legend of Legaia* (1998), built with **Three.js + TypeScript + Vite** and hosted free on **GitHub Pages**.

**Live Playable Build (GitHub Pages):** https://chrisgeorgeii.github.io/aetherweave/

## Core Features (Phase 1)
- **Legend of Legaia-Style Tactical Spell Bar:** Queue elements in real time (even while holding Block), press Cast to unleash left-to-right chains with overlapping Chain Arts, and grow your bar from **4 → 12 spaces** as you level up.
- **8 Base Elements / 4-Slot Archetype Loadout:** Equip 4 of 8 elements (`Fire`, `Water`, `Earth`, `Air` [1 space] + `Light`, `Dark`, `Nature`, `Arcane` [2 spaces]) mapped 1-to-1 to Xbox `A/B/X/Y`, PC `1–4`, and 4 Mobile touch buttons.
- **25 Dual-Purpose Starter Spells:** Order matters (`Fire → Earth` = **Lava Bolt**, `Earth → Fire` = **Magma Wall**). Every combo has both Combat/PvP utility and Elemental Sanctum puzzle uses.
- **Mana-as-Guard & Perfect Block:** Clean 2-bar HUD (HP + Mana). Normal blocks mitigate ~80% damage using Mana; timed **Perfect Blocks** cost 0 Mana and restore a burst of Mana.
- **Deep Systemic Chemistry:** Cast surfaces (`Lava`, `Wet`, `Frozen`, `Burning`, `Vines`, `Shadow`) and clouds (`Steam`, `Mist`, `Ash`) dynamically spread and react across the arena.
- **Cross-Platform & 4K Ready:** Playable on PC (Chrome, Opera, Edge), Mac (Safari), Steam Machine (Chrome + Xbox Controller-first menus), Mobile Phones (strict double-tap zoom disabled), and 4K TVs (`3840×2160` + Fullscreen Mode).
- **100% Procedural Web Audio:** Harmonic element chimes, parry bells, and discovery fanfares with zero external audio files.

## Design Documentation
- [Game Design Document](docs/GAME_DESIGN_DOCUMENT.md)
- [Technical Architecture Blueprint](docs/TECHNICAL_ARCHITECTURE.md)
- [25-Spell Grimoire & Elemental Sanctum Map](docs/GRIMOIRE_AND_SANCTUM_DESIGN.md)

## Local Development
```bash
npm install
npm test
npm run dev
```
