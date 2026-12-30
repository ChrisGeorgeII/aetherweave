# Aetherweave — 25-Spell Starter Grimoire & Elemental Sanctum Map

> Companion design specification to [GAME_DESIGN_DOCUMENT.md](./GAME_DESIGN_DOCUMENT.md) and [TECHNICAL_ARCHITECTURE.md](./TECHNICAL_ARCHITECTURE.md).

---

## Part 1: The 25-Spell Starter Grimoire

Every starter spell below obeys our core rules:
- **Order Matters** (`Fire → Earth` ≠ `Earth → Fire`).
- **Bar Space Cost:** Primal (`Fire`, `Water`, `Earth`, `Air`) = **1 space**; Higher (`Light`, `Dark`, `Nature`, `Arcane`) = **2 spaces**.
- **Dual-Purpose:** Every spell has both a **Combat/PvP** role and a **World/Puzzle** use, plus **Deep Systemic Chemistry** interactions.
- **Zero Dead Ends on Primal Pairs:** All 12 ordered combinations of the 4 Primal elements produce a distinct spell, so Level 1 players are rewarded immediately for experimenting.

### Tier 1 — Primal Pairs (12 Spells · 2 Space · Level 1+)

| # | Sequence | Space | Mana | Spell Name | Combat / PvP Role | World / Puzzle Use | Chemistry Output |
| :-: | :--- | :-: | :-: | :--- | :--- | :--- | :--- |
| 1 | `Fire → Earth` | 2 | 20 | **Lava Bolt** | Heavy molten projectile; leaves burning lava puddle | Melts reinforced ice gates; lights braziers | `Lava` tile |
| 2 | `Earth → Fire` | 2 | 20 | **Magma Wall** | Raises a heated stone barrier that blocks projectiles & scorches melee | Blocks hazard jets; creates an elevated step | `Lava` edge + Solid Wall |
| 3 | `Water → Air` | 2 | 20 | **Frost Gale** | Chilling cone that slows foes & freezes soaked targets | Freezes water channels into walkable ice bridges | `Frozen` tile |
| 4 | `Air → Water` | 2 | 20 | **Mist Dash** | High-speed evasive dash leaving a vision-obscuring fog cloud | Slips past line-of-sight ruin sentries | `Mist` cloud |
| 5 | `Fire → Water` | 2 | 20 | **Scalding Steam** | Pressurized steam blast that pushes foes back & obscures vision | Spins ancient steam turbines & pressure valves | `Steam` cloud + `Wet` |
| 6 | `Water → Fire` | 2 | 20 | **Boiling Geyser** | Delayed ground eruption beneath target; launches & soaks | Lifts heavy stone counterweights & pressure plates | `Wet` tile + `Steam` |
| 7 | `Fire → Air` | 2 | 20 | **Ember Jet** | Fast piercing flame lance; detonates `Mist`/`Ash` clouds | Lights distant high-altitude braziers | `Burning` tile |
| 8 | `Air → Fire` | 2 | 20 | **Heatwave Surge** | Wide knockback gust that spreads `Burning` & clears `Mist`/`Frozen` | Clears ash/sand mounds covering hidden floor runes | Spreads `Burning` |
| 9 | `Earth → Water` | 2 | 20 | **Mudslide Quake** | Heavy ground wave; high Guard-Break mana drain & heavy slow | Weighs down sunken floor switches | `Wet` / Mud slow tile |
| 10 | `Water → Earth` | 2 | 20 | **Tidal Bulwark** | Curved water-stone shield that absorbs & reflects knockback | Temporarily dams/redirects flowing ruin waterfalls | `Wet` barrier |
| 11 | `Air → Earth` | 2 | 20 | **Updraft Pillar** | Launches self or nearby foes skyward on a wind-stone column | Ascends high ruin ledges & floating shrines | Elevated Pillar |
| 12 | `Earth → Air` | 2 | 20 | **Sandstorm Vortex** | Pulls nearby foes inward & strips stealth/invisibility | Strips dust off sealed monolith inscriptions | `Ash`/Dust cloud |

### Tier 2 — Higher-Element Arts (8 Spells · 3 Space · Level 1+)

| # | Sequence | Space | Mana | Spell Name | Combat / PvP Role | World / Puzzle Use | Chemistry Output |
| :-: | :--- | :-: | :-: | :--- | :--- | :--- | :--- |
| 13 | `Nature → Water` | 3 | 30 | **Bloom Bridge** | Healing-over-time zone that cleanses burns & poison | Grows persistent living vine bridges across chasms | `Vines` + `Wet` |
| 14 | `Nature → Earth` | 3 | 30 | **Bramble Snare** | Roots enemies in spreading thorn vines (ignitable with Fire!) | Anchors moving/oscillating ruin platforms | `Vines` tile (flammable) |
| 15 | `Light → Air` | 3 | 30 | **Prism Flash** | Cone flash that blinds enemies & purges stealth/darkness | Illuminates pitch-dark rune chambers | Purges `Shadow` |
| 16 | `Light → Earth` | 3 | 30 | **Radiant Ward** | Protective dome reducing damage & boosting Mana regen inside | Powers solar crystal pedestals | `Radiant Dust` |
| 17 | `Dark → Air` | 3 | 30 | **Shadow Blink** | Short-range teleport behind locked target or through projectiles | Phases through spectral ruin grates | Leaves `Shadow` tile |
| 18 | `Dark → Earth` | 3 | 30 | **Gravity Well** | Crushing vortex pulling enemies & loose projectiles inward | Pulls distant relic blocks onto floor switches | `Shadow` pull zone |
| 19 | `Arcane → Earth` | 3 | 30 | **Aegis Mirror** | Crystalline wall that reflects enemy projectiles back at full speed | Redirects ancient laser beams to unlock doors | `Arcane-Charged` mirror |
| 20 | `Arcane → Water` | 3 | 30 | **Chrono Ripple** | Expanding field slowing enemy movement, casts & projectiles | Slows fast-closing timed vault gates | `Arcane Field` |

### Tier 3 — Multi-Step & Grand Arts (5 Spells · 3–5 Space · Level 2+)

| # | Sequence | Space | Mana | Spell Name | Combat / PvP Role | World / Puzzle Use | Chemistry Output |
| :-: | :--- | :-: | :-: | :--- | :--- | :--- | :--- |
| 21 | `Fire → Earth → Air` | 3 | 35 | **Pyroclastic Surge** | Explosive shockwave + burning ash cloud; heavy Guard Break | Shatters cracked monolith walls & sealed shortcuts | `Burning` + `Ash` cloud |
| 22 | `Water → Nature → Light` | 5 | 55 | **Sanctuary Well** | Large team/self healing & rapid Mana-regen sanctuary field | Purifies corrupted shrine altars | Cleanses all hazards |
| 23 | `Dark → Fire → Arcane` | 5 | 55 | **Eclipse Rift** | Delayed void-fire detonation that shreds Guard & pulls foes | Unlocks sealed void vaults in the South Wing | `Shadow` + `Burning` |
| 24 | `Air → Arcane → Light` | 5 | 55 | **Astral Lance** | Instant piercing beam passing through walls & normal shields | Strikes aligned multi-crystal resonance targets | `Arcane-Charged` line |
| 25 | `Earth → Nature → Water → Fire` | 5 | 60 | **Primordial Caldera** | Raises a ring of vines & magma that erupts into obsidian & steam—full arena terraform | Awakens the Central **Apex Monument** in the Nexus | `Lava` + `Vines` → `Steam` + Stone |

> **Archetype Synergy Note:** Because players equip **4 of 8 elements**, no single loadout can cast all 25 spells at once. Visiting the Nexus Loadout Shrine to swap Archetypes is part of the puzzle loop—encouraging players to discover synergies across all 8 elements.

---

## Part 2: The Elemental Sanctum Map Layout (Phase 1)

### 2.1 High-Level Hub-and-Spoke Topology
The Phase 1 world is a compact, bright, stylized floating ruin cluster (~`120m × 120m` total footprint) designed so players are always **10–15 seconds** from combat, puzzles, or loadout shrines—with clear sightlines and distinct color palettes per wing so no cluttered minimap is required.

```mermaid
flowchart TD
    North["NORTH: Sparring Arena<br/>(36m × 36m Colosseum)<br/>Mirror-System PvE Constructs<br/>Chemistry Floor & Pillars"]
    Center["CENTER: The Nexus Courtyard<br/>(30m × 30m Hub)<br/>Loadout Shrine · Grimoire Stone<br/>Training Dummies · Apex Monument"]
    East["EAST: Forge & Glacier Wing<br/>(Primal Trials)<br/>Ice Bridges · Lava Gates<br/>Updraft Ledges · Cracked Monoliths"]
    West["WEST: Overgrown Abyss Wing<br/>(Nature/Water/Earth/Fire)<br/>Vine Chasms · Anchor Platforms<br/>Wildfire Briars · Corrupted Altar"]
    South["SOUTH: Twilight Prism Wing<br/>(Light/Dark/Arcane/Air)<br/>Dark Rune Hall · Spectral Grates<br/>Laser Mirrors · Timed Vault"]

    North <--> Center
    West <--> Center
    Center <--> East
    Center <--> South
```

### 2.2 Zone-by-Zone Breakdown

#### 1. Center — The Nexus Courtyard (`30m × 30m`, Warm Ivory Stone & Gold Trim)
- **Player Spawn Point:** Faces North toward the Apex Monument and Sparring Arena archway.
- **Loadout Shrine:** Interactable pedestal where you swap your **4 of 8** equipped elements and view archetype presets.
- **Training Dummies (2):**
  - *Chemistry Dummy:* Standing on a wet/dry test pad; displays floating damage numbers, spell names, and active status/surface reactions.
  - *Parry Dummy:* Periodically charges a visible orbiting orb and fires a telegraphed pulse—letting players safely master **Normal Block (Mana-as-Guard)** and **Perfect Block** timing.
- **The Apex Monument:** Displays 3 unlit Keystone sockets (East, West, South). Lighting all 3 Keystones unlocks the final puzzle prompt to cast **Primordial Caldera** (`Earth → Nature → Water → Fire`) and complete the Phase 1 Sanctum Trial.

#### 2. North — The Sparring Arena (`36m × 36m`, Sunken Circular Colosseum)
- **Arena Features:** Shallow concentric water ring (for instant `Frozen` / `Steam` / `Arcane` chemistry setups), 4 destructible/climbable stone pillars, and 2 unlit braziers.
- **Summoning Pedestal (3 Mirror-System AI Constructs — Anti-Spam Pacing):**
  - *Global AI Pacing Rule:* Regular PvE NPCs/Constructs primarily use **basic single-element pulses** and occasional **Tier 1 Primal pairs** with deliberate cooldowns—never spamming Higher-Element or Multi-Step Arts. Only **Bosses / Elite Constructs** use Higher-Element or Multi-Step Arts, and only rarely as telegraphed signature moves with clear orbiting-orb wind-ups.
  1. **Ember Sentinel (Standard · Lv. 1–2 · 4-Space Bar):** Uses `Fire` and `Earth` basic pulses, plus occasional telegraphed `Lava Bolt` or `Magma Wall`. Teaches reading orbiting orbs, dodging, and Perfect Blocking.
  2. **Mist Stalker (Standard · Lv. 3–5 · 4-Space Bar):** Uses `Water` and `Air` basic pulses with occasional `Frost Gale` or `Mist Dash` repositioning—never spams Higher-Element Arts.
  3. **Sanctum Archon (Boss · Lv. 6–9 · 6–8 Space Bar):** Uses steady Primal combos as its baseline, and **only occasionally** (on a long cooldown / phase trigger) telegraphs a Higher-Element Art (`Aegis Mirror`, `Radiant Ward`) or a Multi-Step signature Art (`Pyroclastic Surge`)—giving the player a clear window to Perfect Block, interrupt, or counter.

#### 3. East — Forge & Glacier Wing *(Primal Focus: Fire, Water, Earth, Air)*
- **Visual Theme:** Half sunlit volcanic basalt, half crystalline frost ruins.
- **Puzzle Flow:**
  1. Cross a deep canal by casting `Water → Air` (**Frost Gale**) to freeze a persistent ice bridge.
  2. Melt the reinforced ice barrier with `Fire → Earth` (**Lava Bolt**).
  3. Reach the upper shrine balcony using `Air → Earth` (**Updraft Pillar**).
  4. Shatter the cracked monolith guarding the **East Keystone** with `Fire → Earth → Air` (**Pyroclastic Surge**).

#### 4. West — Overgrown Abyss Wing *(Focus: Nature, Water, Earth, Fire)*
- **Visual Theme:** Sun-dappled mossy aqueducts and hanging vine terraces.
- **Puzzle Flow:**
  1. Bridge a broken stone span using `Nature → Water` (**Bloom Bridge**).
  2. Stop a fast-drifting stone platform by rooting it with `Nature → Earth` (**Bramble Snare**).
  3. Clear a dense wall of dry deadwood briars using a **Systemic Chemistry** `Fire` wildfire spread.
  4. Purify the **West Keystone's** corrupted altar with `Water → Nature → Light` (**Sanctuary Well**).

#### 5. South — Twilight Prism Wing *(Focus: Light, Dark, Arcane, Air)*
- **Visual Theme:** Indigo marble halls, floating mirrors, and glowing violet crystal gates.
- **Puzzle Flow:**
  1. Navigate a shadowed floor maze by revealing hidden runes with `Light → Air` (**Prism Flash**).
  2. Phase through a sealed spectral grate using `Dark → Air` (**Shadow Blink**).
  3. Place an `Arcane → Earth` (**Aegis Mirror**) to bounce an ancient beam into a locked crystal receptor.
  4. Cast `Arcane → Water` (**Chrono Ripple**) on a rapid-closing vault door to sprint through and claim the **South Keystone**.

---

## Part 3: Performance & Rendering Budget (4K TV + Mobile + Steam Machine)

- **Compact Draw-Call Budget:** The entire `120m × 120m` Sanctum uses shared stylized cel-shaded stone/foliage materials + instanced props (`InstancedMesh`), keeping total draw calls under ~80–120 for locked 60 FPS on mobile phones, Steam Machine Chrome, Mac Safari, and 4K TVs.
- **Chemistry Grid Partitioning:** Only the active zone's `36m × 36m` chemistry grid ticks at 10 Hz when combat is active; puzzle wings only evaluate chemistry on spell impact.
