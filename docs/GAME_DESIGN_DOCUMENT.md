# Aetherweave — Game Design Document (GDD)

> **Working Title:** *Aetherweave* (alt: *Legaia: Spellweave*)  
> **Genre:** Real-Time 3rd-Person Elemental Action-RPG / Spell-Weaving Puzzle-Combat  
> **Inspiration:** *Legend of Legaia* (1998) Tactical Arts Bar × Real-Time 3rd-Person Action  
> **Setting:** Elemental Sanctum & Ancient Ruins  
> **Target Platforms:** Web (GitHub Pages) — PC (Chrome, Opera, Edge), Mac (Safari), Steam Machine (Chrome), Mobile Phones (iOS/Android), 4K TV (3840×2160)  
> **Budget / Licensing:** 100% Free, Open-Source, Publicly Accessible Stack ($0 Hosting)

---

## 1. High-Concept Vision

*Aetherweave* reimagines the iconic tactical combo bar of *Legend of Legaia* (1998) for real-time 3rd-person action. Instead of queuing physical punches and kicks in a turn-based menu, players equip **4 of 8 elemental essences** and weave them in sequence into a growing **Tactical Spell Bar** while moving, dodging, and blocking in real time.

Discovering new elemental combinations, hidden multi-step **Grand Arts**, and clever non-aggressive uses for spells is the core puzzle of the game. Every spell is **dual-purpose**: it serves both as a tactical tool in PvE/PvP combat (offense, defense, terrain control, mobility, healing) and as a key to solving environmental puzzles in the Ancient Ruins.

---

## 2. Core Combat & Spell-Weaving Loop

### 2.1 The Tactical Spell Bar (Free-Queue + Cast)
- **Always-Accessible Queue:** Players can tap their 4 equipped element buttons at any time—while running, strafing, or **holding Block**—to append elements left-to-right into their Tactical Spell Bar.
- **Bar Capacity (Space):** Starts at **4 spaces** at Level 1 and grows up to **12 spaces** at Max Level.
- **Cast Trigger & Casting Commitment:** Pressing **Cast** locks in the current sequence and executes it left-to-right. While executing a chain, your character enters a **slow-walk cast state** (creating real risk/reward for long 6–12 space chains), and you can tap **Dodge** or **Block** to **cancel/abort** mid-chain if an enemy swings at you.
- **Clear / Cancel:** Pressing **Clear** empties the queued bar before casting, refunding a portion (e.g., 75–85%) of the reserved mana so players can adapt to sudden enemy threats without heavy punishment.

### 2.2 Mana-as-Guard & Blocking Economy (Clean 2-Bar HUD)
- **Clean 2-Resource System:** Only **HP** and **Mana** (plus the Tactical Spell Bar)—no separate stamina meter cluttering phone or 4K TV screens.
- **Mana Cost:** Every element queued into the bar reserves/spends Mana (Primal elements cost less; Higher elements cost more). Players cannot queue an element if they lack the Mana or Bar Space.
- **Steady Passive Regeneration:** Mana regenerates smoothly over time (slightly slower while holding Block to discourage passive turtling).
- **Normal Block (Mana-as-Guard):** Holding the dedicated **Block** button raises a directional elemental ward that mitigates **~80% incoming damage** and drains a chunk of **Mana** on impact (heavy Earth/Lava spells drain more). Because queuing a massive combo reserves Mana, players must balance offensive greed against defensive reserves. Running out of Mana while blocking triggers a brief **Guard Break** stagger.
- **Perfect Block (Parry):** Timing Block right as an incoming attack lands costs **0 Mana**, negates 100% damage, staggers close attackers, and restores a **burst of Mana**—immediately funding your counter-combo.

---

## 3. The 8 Elements & 4-Slot Archetype Loadout

Players choose **4 of 8 base elements** to equip into their active loadout (mapping 1-to-1 to Xbox `A / B / X / Y`, Keyboard `1 / 2 / 3 / 4`, and 4 Mobile touch buttons). Loadouts can be swapped at Sanctum Shrines or between matches, encouraging distinct **Archetypes** and buildcraft.

### 3.1 Element Roster & Bar Space Cost

| Tier | Element | Bar Space | Mana Cost (Base) | Core Identity & Archetype Flavor |
| :--- | :--- | :---: | :---: | :--- |
| **Primal** | **Fire** | 1 | 10 | Ignition, burst damage, melting, heat propulsion |
| **Primal** | **Water** | 1 | 10 | Flow, knockback/push, cleansing, cooling/freezing |
| **Primal** | **Earth** | 1 | 10 | Barriers, heavy impact, armor, terrain pillars |
| **Primal** | **Air** | 1 | 10 | Speed, dashes, launches, projectiles, deflection |
| **Higher** | **Light** | 2 | 20 | Wards, revelation, beams, blinding, purification |
| **Higher** | **Dark** | 2 | 20 | Stealth, gravity pull, curses, life-drain, shadow blink |
| **Higher** | **Nature** | 2 | 20 | Healing, vines/roots, bridges, regeneration, thorns |
| **Higher** | **Arcane** | 2 | 20 | Time-slow, portals, spell reflection, mana manipulation |

### 3.2 Example Archetypes (4-of-8 Loadouts)
- **Magma Warden** *(Fire, Earth, Water, Light)* — High defense, lava terrain denial, steam screens, and radiant shields.
- **Tempest Weaver** *(Air, Water, Fire, Arcane)* — High mobility, lightning/frost combos, rapid low-space chains, and spell reflection.
- **Twilight Druid** *(Nature, Dark, Earth, Water)* — Sustain, root traps, poison/blight zones, stealth repositioning, and vine traversal.
- **Chrono-Pyromancer** *(Fire, Air, Light, Arcane)* — Glass-cannon bursts, time-slow setups, solar flares, and long-range beams.

---

## 4. Sequential Combination Rules & Pattern Scanner

### 4.1 Order Matters (*Legend of Legaia* Style)
The exact **sequence** of elements determines the resulting Spell/Art:
- `Fire → Earth` = **Lava Bolt** (Fire leads aggressively, Earth gives molten mass).
- `Earth → Fire` = **Magma Wall** (Earth leads defensively, Fire superheats the barrier to burn attackers).
- `Water → Air` = **Frost Gale** (Chilling cone that slows enemies and freezes water surfaces).
- `Air → Water` = **Mist Dash** (High-speed evasive dash leaving a vision-obscuring fog cloud).

### 4.2 Pattern Scanner & Combo Chaining
When the player presses **Cast** on a queued sequence (up to 12 spaces):
1. The **Pattern Scanner** reads the bar left-to-right, greedily matching the longest known **Spell / Art** recipes (and supporting overlapping *Legaia*-style **Chain Arts** where the tail element of one Art can bridge into the start of the next!).
2. **Discovery Moment:** If the player executes an undiscovered valid recipe for the first time, the HUD flashes the newly unlocked Spell Name, plays a resonant chime, awards **Discovery XP**, and permanently records the recipe in the player's **Grimoire**.
3. **No Wasted Casts:** Any leftover elements that do not match a named recipe still fire as quick **Basic Elemental Pulses** (e.g., Fire Spark, Water Jet, Pebble Shot, Wind Gust), ensuring experimentation always feels responsive.

### 4.3 Sample Dual-Purpose Spell Matrix (Combat + World Puzzles)

| Sequence | Space | Spell Name | Combat / PvP Use | World / Puzzle Use |
| :--- | :---: | :--- | :--- | :--- |
| `Fire → Earth` | 2 | **Lava Bolt** | High-damage molten projectile; leaves brief burn puddle | Melts reinforced ice gates & lights braziers |
| `Earth → Fire` | 2 | **Magma Wall** | Raises a burning barrier that blocks projectiles & damages melee | Blocks hazard jets; creates a heated step |
| `Water → Air` | 2 | **Frost Gale** | Cone attack that chills & slows enemies | Freezes water pools into walkable ice bridges |
| `Air → Earth` | 2 | **Updraft Pillar** | Launches self or nearby foes skyward | Reaches high ruin ledges & floating shrines |
| `Nature → Water` | 3 | **Bloom Bridge** | Heals over time in a small zone & cleanses burns | Grows living vine bridges across chasms |
| `Light → Air` | 3 | **Prism Flash** | Blinds opponents in a cone & reveals stealthed foes | Illuminates shadow-locked ruins & hidden runes |
| `Dark → Air` | 3 | **Shadow Blink** | Short-range teleport behind target / through attacks | Phases through spectral grates |
| `Arcane → Earth` | 3 | **Aegis Mirror** | Temporary barrier that reflects incoming projectiles | Redirects ancient laser beams to unlock doors |
| `Fire → Earth → Air` | 3 | **Pyroclastic Surge** *(3-Step Art)* | Explosive shockwave pushing foes back through burning ash | Shatters cracked monolith walls |
| `Water → Nature → Light` | 5 | **Sanctuary Well** *(Grand Art)* | Large healing & mana-regen sanctuary field for allies | Purifies corrupted shrine altars |

> **Future Design Note (Post-v1 / Advanced Mode):** A layered "Encapsulation" system (inspired by IP packet encapsulation—wrapping a core elemental payload inside a delivery shell and an outer trigger header) is noted as a potential high-tier mechanic or sequel/expansion mode once the core sequential Arts system is proven.

### 4.4 Deep Systemic Chemistry (World Surface & Cloud Reactions)
Beyond combining elements inside the Tactical Spell Bar, spells also react dynamically **in the 3D world** (inspired by *Divinity: Original Sin* and *Zelda: Breath of the Wild*):
- **Surface States:** `Dry`, `Wet`, `Burning`, `Frozen`, `Lava`, `Vines`, `Shadow`, `Arcane-Charged`
- **Air / Cloud States:** `Steam`, `Mist`, `Ash`, `Radiant Dust`, `Arcane Field`
- **Key Reactions:**
  - `Water` on `Lava` → Solidifies into walkable **Obsidian/Stone** + erupts into a blinding **Steam Cloud**.
  - `Fire` on `Vines` → Ignites into spreading **Wildfire** across connected vine tiles.
  - `Air` on `Fire` / `Mist` / `Steam` → Pushes and expands the hazard across the arena.
  - `Water` + `Air` (or `Frost`) on `Wet` targets/tiles → **Freezes** surfaces into slippery/walkable ice and slows/chills enemies.
  - `Light` on `Shadow` → **Purges** stealth/darkness in a radiant flash burst.
  - `Arcane` on `Wet` / `Burning` → Amplifies or supercharges the surface (e.g., Arcane-charged water arcs damage across connected puddles).
- **Persistence Rules:**
  - **In Combat Arenas (PvE & PvP):** Cast surfaces and clouds dynamically spread and react for **8–15 seconds** before fading naturally—keeping arenas tactical and readable without permanent clutter.
  - **In Puzzle Wings:** Environmental states (frozen bridges, grown vine bridges, lit braziers, melted ice gates) **persist** until solved or reset.

---

## 5. Progression, Leveling & The Grimoire

### 5.1 Bar Growth Curve (4 → 12 Spaces)
Players earn **XP** from three sources:
- **Discovery XP** (large one-time bonus for every new Spell/Art uncovered).
- **Puzzle XP** (activating Sanctum shrines, unlocking ruin shortcuts, solving elemental trials).
- **Combat XP** (defeating PvE guardians, training constructs, and later PvP matches).

| Level | Max Bar Space | Milestone Unlocked |
| :---: | :---: | :--- |
| 1 | **4** | Basic 2-step & 3-step Primal Arts; 1 Higher + 2 Primal combos |
| 2 | **5** | First 5-space Grand Arts (e.g., `Water → Nature → Light`) |
| 3 | **6** | Dual 3-space combos or 3× Higher-element sequences |
| 4 | **7** | Chain overlapping 2- and 3-step Arts |
| 5 | **8** | Heavy mid-tier chains & multi-utility setups |
| 6 | **9** | Classic *Legend of Legaia* full-bar feel |
| 7 | **10** | Extended chains with defensive + offensive weaves |
| 8 | **11** | High-mastery sequence chaining |
| 9 (Max) | **12** | Full **Miracle / Grand Weave** capacity |

### 5.2 Interactive Grimoire & Portable Saves
- **Grimoire UI:** Accessible via Pause/Menu (fully navigable with Xbox Controller, Keyboard, or Touch). Lists all discovered spells with their exact sequence, space cost, mana cost, combat effect, and puzzle utility. Undiscovered spells appear as **silhouetted hints** (e.g., `[Fire] → [?] — "Molten defense"`) to guide experimentation without spoiling the puzzle.
- **Portable Saves ($0 Cost):** Progress auto-saves to browser storage (`localStorage` / `IndexedDB`). Players can also copy/paste a compact **Save Code (Base64/JSON)** to carry their Grimoire and level between PC, Steam Machine, Mac, and Phone with zero account server needed.

---

## 6. World Setting & Phase 1 Scope (Elemental Sanctum)

Phase 1 focuses on a rich, replayable **Solo 3D Sandbox + PvE Combat** vertical slice set in the **Elemental Sanctum**—bright, stylized ancient floating ruins surrounded by sky and clouds:
1. **Central Courtyard (Loadout Shrine):** Swap your 4-of-8 equipped elements at any time, inspect your Grimoire, and practice on responsive **Elemental Training Dummies** (which display damage, status effects, and Perfect Block timing attacks).
2. **The Trial Wings (4 Mini-Zones):** Small, interconnected ruin wings containing environmental puzzles (frozen gates, chasm gaps, dark rune chambers, laser mirrors) designed to nudge players toward discovering utility combos.
3. **The Sparring Arena (PvE Combat — Mirror-System Constructs):** Summon AI **Sanctum Constructs** that use the **exact same orbiting-orb elemental weaving system** as the player. Standard Constructs stick to basic elemental pulses and occasional Primal pairs (no spam), while **Boss Constructs** reserve Higher-Element and Multi-Step Arts for rare, clearly telegraphed signature attacks. Because enemies visibly charge their elements in 3D before casting, players learn to read incoming combos, time **Perfect Blocks** for Mana bursts, and counter enemy casts with **Systemic Chemistry**—making Phase 1 PvE natural training for Phase 2 PvP!

---

## 7. Character Visuals, HUD & Audio Feel

### 7.1 Avatar & Diegetic 3D Readability
- **Player Character:** A stylized low-poly **Hooded Spellweaver** (crisp silhouettes at 4K, lightweight for mobile).
- **Orbiting Element Orbs:** As you queue elements into your Tactical Spell Bar, glowing elemental orbs literally appear and orbit behind your weaver's shoulders/hands in 3D—giving immediate visual feedback and allowing future PvP opponents to read (or be baited by!) your active weave.

### 7.2 HUD Layout (4K TV Couch & Mobile Friendly)
- **Bottom-Center Legaia Bar:** Horizontal Tactical Spell Bar anchored at bottom-center (lighting up and pulsing as valid recipes match), with **HP** and **Mana** bars cleanly tucked beneath it.
- **Adaptive Input Prompts:** Your 4 equipped elements display as an Xbox-style diamond (`A/B/X/Y`) on Controller, a 4-button touch cluster on Mobile, or a `1–4` horizontal strip on Keyboard+Mouse.

### 7.3 Procedural Musical Audio (100% Web Audio API)
- **Harmonic Element Chimes:** Each of the 8 elements plays a distinct musical pitch/timbre on a harmonious scale when queued into the bar—so queuing a valid recipe forms a satisfying musical chord!
- **Synthesized Game Feel:** Procedural elemental whooshes, crystalline **Perfect Block** parry bells, Guard Break cracks, and a resonant **Discovery Fanfare** when unlocking a new Grimoire spell—all generated via Web Audio API with zero external audio file bloat.

---

## 8. 3rd-Person Camera & Cross-Device Control Scheme

### 7.1 Hybrid Lock-On + Free-Aim
- **Locked-On:** Camera frames both the player and target; movement orbits the target cleanly so players can strafe, block, and queue combos comfortably on controller or phone.
- **Free-Aim:** Camera orbits freely behind the character; spells aim forward along the camera/reticle direction—ideal for placing Magma Walls, aiming Updraft Pillars, or solving world puzzles.

### 7.2 Unified Control Mapping

| Action | Xbox Controller (Standard) | Keyboard + Mouse | Mobile Touch |
| :--- | :--- | :--- | :--- |
| **Move** | Left Stick | `W A S D` | Left Virtual Thumbstick |
| **Camera** | Right Stick | Mouse Move | Right-side Drag |
| **Lock-On Toggle** | `R3` (Right Stick Click) | `Tab` / Middle Click | Tap Target / Lock Button |
| **Element Slots 1–4** | `A`, `B`, `X`, `Y` | `1`, `2`, `3`, `4` | 4 Bottom-Right Element Buttons |
| **Block / Perfect Block** | `LT` (Hold) | `Shift` or Right Click | Dedicated Hold-Block Button |
| **Cast Queued Bar** | `RT` | Left Click or `Space` | Dedicated Cast Button |
| **Clear / Cancel Bar** | `LB` | `Q` or `Backspace` | Clear (`×`) Button beside Bar |
| **Dodge / Sprint** | `RB` | `Ctrl` / `Alt` | Dodge Button |
| **Grimoire / Menu** | `Start` / `Menu` | `Esc` / `G` | Top-Right Menu Icon |
| **Fullscreen Toggle** | Menu option + `Select` | `F11` / Top-Right Button | Top-Right Fullscreen Icon |

---

## 9. Phased Roadmap

- **Phase 1 — Solo 3D Sandbox + PvE Combat (Current Focus):** Core 3rd-person controller, Tactical Spell Bar, Mana + Perfect Block, 8 Elements (4 equipped), ~25–35 dual-purpose spells, Grimoire + Save Codes, Sanctum Ruins + Puzzle Wing + PvE AI Arena, full GitHub Pages deployment, Xbox Controller / Steam Machine / Safari / Mobile / 4K TV polish.
- **Phase 2 — Serverless 1v1 / 2v2 PvP ($0 Cost):** Peer-to-peer WebRTC room-code duels running directly from GitHub Pages (so friends on Steam Machine, PC, Mac, or Phone can spar together with zero server fees).
- **Phase 3 — MMO-Ready Expansion:** Leverage the clean simulation/rendering separation to plug into a dedicated authoritative server (WebSockets) if the project grows into persistent shared sanctums.
