import { EventBus } from './eventBus';
import { loadSave, persistSave, type SaveData } from './saveSystem';
import { ELEMENTS, type ElementId } from '../sim/elements';
import { previewSequence, type ExecutionStep } from '../sim/patternScanner';
import { ChemistryGrid } from '../sim/chemistry';
import {
  applyImpulse,
  applyIncomingDamage,
  beginCast,
  clearQueuedBar,
  createCombatEntity,
  grantXp,
  maxBarSpaceForLevel,
  queueElement,
  setBlocking,
  stepCombatEntity,
  triggerDodge,
  triggerJump,
  type CombatEntity,
} from '../sim/combat';
import {
  spawnBasicPulse,
  spawnRecipeProjectile,
  type ActiveProjectile,
} from '../sim/projectiles';
import {
  createSanctumPuzzles,
  getZoneNameAt,
  trySolvePuzzleAt,
  type SanctumPuzzle,
} from '../sim/puzzles';
import {
  createConstructAI,
  stepConstructAI,
  type ConstructAI,
  type ConstructArchetype,
} from '../sim/ai';
import { InputManager } from '../input/inputManager';
import { SceneManager, toggleFullscreen } from '../render/sceneManager';
import { WeaverRig } from '../render/weaverRig';
import { CameraRig } from '../render/cameraRig';
import { VfxManager } from '../render/vfxManager';
import { WorldBuilder, type WorldInteractable } from '../render/worldBuilder';
import { Hud } from '../ui/hud';
import { GrimoireModal } from '../ui/grimoire';
import { SoundManager } from '../audio/soundManager';

export class AetherweaveEngine {
  private events = new EventBus();
  private save: SaveData;
  private sceneManager: SceneManager;
  private cameraRig = new CameraRig();
  private vfx: VfxManager;
  private world: WorldBuilder;
  private sound: SoundManager;
  private hud: Hud;
  private modal: GrimoireModal;
  private input: InputManager;

  private chemistry = new ChemistryGrid(2);
  private puzzles: SanctumPuzzle[];
  private player: CombatEntity;
  private playerRig: WeaverRig;

  private constructs: Array<{ ai: ConstructAI; rig: WeaverRig }> = [];
  private projectiles: ActiveProjectile[] = [];
  private lockedTargetId: string | null = null;
  private nearbyInteractable: WorldInteractable | null = null;

  private simTime = 0;
  private lastFrameMs = 0;
  private hudThrottle = 0;

  constructor(canvas: HTMLCanvasElement, hudRoot: HTMLElement, modalRoot: HTMLElement) {
    this.save = loadSave();
    this.sound = new SoundManager(this.save.volume);
    this.sceneManager = new SceneManager(canvas, this.save.quality);
    this.vfx = new VfxManager(this.sceneManager.scene);
    this.puzzles = createSanctumPuzzles(this.save.solvedPuzzles);
    this.world = new WorldBuilder(this.sceneManager.scene, this.puzzles);

    // Initialize Player Weaver
    this.player = createCombatEntity({
      id: 'player',
      name: 'Spellweaver',
      isPlayer: true,
      x: 0,
      z: 6,
      level: this.save.level,
      loadout: this.save.loadout,
    });
    this.player.xp = this.save.xp;
    this.player.maxBarSpace = maxBarSpaceForLevel(this.save.level);
    this.playerRig = new WeaverRig(0x1e3a8a, 0xfbbf24, 1.0);
    this.sceneManager.scene.add(this.playerRig.group);

    // Spawn Nexus Parry Dummy & initial Sparring Arena Construct
    this.spawnConstruct('parry_dummy', 8, 2, 0x64748b, 0x38bdf8, 1.0);
    this.spawnConstruct('ember_sentinel', 0, -36, 0x7c2d12, 0xf97316, 1.15);

    // Seed shallow water ring in North Arena for instant Systemic Chemistry fun
    this.chemistry.applyEffect(0, -34, 4, { surface: 'wet', persistent: true });

    // UI
    this.hud = new Hud(hudRoot, {
      onOpenMenu: () => this.toggleModal('grimoire'),
      onToggleFullscreen: () => void toggleFullscreen(),
      onInteractClick: () => this.triggerNearbyInteractable(),
      onElementChipClick: (slotIdx) => this.tryQueuePlayerSlot(slotIdx),
    });

    this.modal = new GrimoireModal(modalRoot, {
      onClose: () => {
        this.input.setModalOpen(false);
      },
      onUpdateLoadout: (loadout) => {
        this.player.loadout = loadout;
        this.save.loadout = loadout;
        this.input.touch.updateLoadoutLabels(loadout);
        persistSave(this.save);
        this.hud.showToast(`Loadout Updated: ${loadout.map((e) => ELEMENTS[e].name).join(' · ')}`);
      },
      onSetQuality: (q) => {
        this.save.quality = q;
        this.sceneManager.setQuality(q);
        persistSave(this.save);
      },
      onSetVolume: (v) => {
        this.save.volume = v;
        this.sound.setVolume(v);
        persistSave(this.save);
      },
      onSetSensitivity: (s) => {
        this.save.sensitivity = s;
        persistSave(this.save);
      },
      onToggleFullscreen: () => void toggleFullscreen(),
      onImportSave: (data) => {
        this.save = data;
        this.player.level = data.level;
        this.player.xp = data.xp;
        this.player.maxBarSpace = maxBarSpaceForLevel(data.level);
        this.player.loadout = [...data.loadout] as [ElementId, ElementId, ElementId, ElementId];
        this.puzzles = createSanctumPuzzles(data.solvedPuzzles);
        this.input.touch.updateLoadoutLabels(this.player.loadout);
        persistSave(this.save);
        this.hud.showToast('Save Code Imported!');
      },
    });

    this.input = new InputManager(canvas, this.hud.touchContainer, () => {
      this.sound.unlock();
    });
    this.input.touch.updateLoadoutLabels(this.player.loadout);

    // Event Hooks
    this.events.on('toast:show', ({ message, variant }) => this.hud.showToast(message, variant));
  }

  private spawnConstruct(
    archetype: ConstructArchetype,
    x: number,
    z: number,
    cloakColor: number,
    trimColor: number,
    scale: number
  ): void {
    // Replace existing non-dummy construct in North Arena so only 1 sparring boss/construct is active
    if (archetype !== 'parry_dummy') {
      for (let i = this.constructs.length - 1; i >= 0; i--) {
        if (this.constructs[i].ai.archetype !== 'parry_dummy') {
          this.sceneManager.scene.remove(this.constructs[i].rig.group);
          this.constructs.splice(i, 1);
        }
      }
    }

    const ai = createConstructAI(archetype, x, z);
    const rig = new WeaverRig(cloakColor, trimColor, scale);
    this.sceneManager.scene.add(rig.group);
    this.constructs.push({ ai, rig });
  }

  private toggleModal(tab: 'grimoire' | 'loadout' | 'settings'): void {
    if (this.modal.isOpen) {
      this.modal.close();
      this.input.setModalOpen(false);
    } else {
      this.input.setModalOpen(true);
      this.modal.open(tab, this.save, this.input.getGamepadDiagnostics());
    }
  }

  private tryQueuePlayerSlot(slotIdx: number): void {
    const el = this.player.loadout[slotIdx];
    if (!el) return;
    const ok = queueElement(this.player, el);
    if (ok) {
      const { matchedIndices } = previewSequence(this.player.queuedElements);
      const isMatch = matchedIndices.has(this.player.queuedElements.length - 1);
      this.sound.playElementQueue(el, isMatch);
    }
  }

  private triggerNearbyInteractable(): void {
    if (!this.nearbyInteractable) return;
    const action = this.nearbyInteractable.action;
    if (action === 'loadout') {
      this.toggleModal('loadout');
    } else if (action === 'summon_ember') {
      this.spawnConstruct('ember_sentinel', 0, -36, 0x7c2d12, 0xf97316, 1.15);
      this.hud.showToast('Summoned Ember Sentinel (Standard)');
    } else if (action === 'summon_mist') {
      this.spawnConstruct('mist_stalker', 0, -36, 0x0c4a6e, 0x38bdf8, 1.1);
      this.hud.showToast('Summoned Mist Stalker (Standard)');
    } else if (action === 'summon_archon') {
      this.spawnConstruct('sanctum_archon', 0, -36, 0x4c1d95, 0xfbbf24, 1.35);
      this.hud.showToast('Summoned Sanctum Archon (Boss)!');
    }
  }

  private getLockedTarget(): CombatEntity | null {
    if (!this.lockedTargetId) return null;
    const found = this.constructs.find(
      (c) => c.ai.entity.id === this.lockedTargetId && c.ai.entity.hp > 0
    );
    if (!found) {
      this.lockedTargetId = null;
      return null;
    }
    return found.ai.entity;
  }

  private toggleLockOn(): void {
    if (this.lockedTargetId) {
      this.lockedTargetId = null;
      return;
    }
    let best: CombatEntity | null = null;
    let bestDist = 26;
    for (const c of this.constructs) {
      if (c.ai.entity.hp <= 0) continue;
      const d = Math.hypot(c.ai.entity.x - this.player.x, c.ai.entity.z - this.player.z);
      if (d < bestDist) {
        bestDist = d;
        best = c.ai.entity;
      }
    }
    this.lockedTargetId = best ? best.id : null;
  }

  private executeSpellStep(caster: CombatEntity, step: ExecutionStep): void {
    const dirX = Math.sin(caster.facingYaw);
    const dirZ = Math.cos(caster.facingYaw);

    if (step.kind === 'recipe') {
      const r = step.recipe;
      if (caster.isPlayer) {
        this.sound.playCast(true);
        if (!this.save.discoveredSpells.includes(r.id)) {
          this.save.discoveredSpells.push(r.id);
          const leveled = grantXp(this.player, 60);
          this.save.level = this.player.level;
          this.save.xp = this.player.xp;
          persistSave(this.save);
          this.sound.playDiscoveryFanfare();
          this.hud.showToast(`✦ Discovered: ${r.name}! (+60 XP)`);
          if (leveled) {
            this.hud.showToast(`★ Level ${this.player.level}! Bar Space → ${this.player.maxBarSpace}`);
          }
        }
      }

      if (r.heal) {
        caster.hp = Math.min(caster.maxHp, caster.hp + r.heal);
        this.hud.spawnFloatingText(caster.x, caster.y + 2.1, caster.z, `+${r.heal} HP`, '#4ade80', 'heal');
      }
      if (r.delivery === 'self_ward') {
        caster.wardTimer = 6.0;
        this.hud.spawnFloatingText(caster.x, caster.y + 2.4, caster.z, 'WARD UP', '#fde047', 'status');
      }
      if (r.delivery === 'dash') {
        caster.x += dirX * 7.5;
        caster.z += dirZ * 7.5;
      }
      if (r.delivery === 'pillar') {
        caster.vy = 9.5; // Updraft vertical launch!
      }

      const proj = spawnRecipeProjectile({
        casterId: caster.id,
        recipe: r,
        x: caster.x,
        y: caster.y,
        z: caster.z,
        dirX,
        dirZ,
      });
      this.projectiles.push(proj);
      this.vfx.spawnBurst(proj.x, proj.y, proj.z, r.colorHex, 10);
    } else {
      if (caster.isPlayer) this.sound.playCast(false);
      const def = ELEMENTS[step.element];
      const proj = spawnBasicPulse({
        casterId: caster.id,
        element: step.element,
        colorHex: def.hex,
        damage: step.damage,
        guardDamage: step.guardDamage,
        x: caster.x,
        y: caster.y,
        z: caster.z,
        dirX,
        dirZ,
      });
      this.projectiles.push(proj);
    }
  }

  private stepSimulation(dt: number): void {
    this.simTime += dt;
    const input = this.input.poll();

    if (input.fullscreenPressed) {
      void toggleFullscreen();
    }

    if (input.menuPressed) {
      this.toggleModal('grimoire');
      return;
    }

    if (this.modal.isOpen) {
      this.modal.handleGamepadNav(input, this.save, this.input.getGamepadDiagnostics());
      return;
    }

    // Camera look (FPS Mouse Pointer Lock + Xbox Right Stick + Touch Drag)
    this.cameraRig.applyLookInput(
      input.mouseLookX,
      input.mouseLookY,
      input.stickLookX,
      input.stickLookY,
      this.save.sensitivity,
      dt
    );

    if (input.lockOnPressed) {
      this.toggleLockOn();
    }

    // Element Queueing (Works even while holding Block!)
    for (let i = 0; i < 4; i++) {
      if (input.queueSlot[i]) {
        this.tryQueuePlayerSlot(i);
      }
    }

    // Block / Perfect Block
    setBlocking(this.player, input.blockHeld, this.simTime);

    // Clear Bar
    if (input.clearPressed) {
      const refunded = clearQueuedBar(this.player);
      if (refunded > 0) this.sound.playClear();
    }

    // Cast Bar
    if (input.castPressed) {
      beginCast(this.player);
    }

    // FPS Strafing relative to crosshair forward/right
    const fwd = this.cameraRig.getForwardXZ();
    const right = this.cameraRig.getRightXZ();
    const moveWorldX = right.x * input.moveX - fwd.x * input.moveY;
    const moveWorldZ = right.z * input.moveX - fwd.z * input.moveY;
    const moveMag = Math.hypot(moveWorldX, moveWorldZ);

    const supportY = this.getSupportHeight(this.player.x, this.player.z, this.player.y);

    if (input.jumpPressed) {
      if (triggerJump(this.player, supportY)) {
        this.sound.playJump();
      }
    }

    if (input.dodgePressed) {
      const dx = moveMag > 0.1 ? moveWorldX : fwd.x;
      const dz = moveMag > 0.1 ? moveWorldZ : fwd.z;
      triggerDodge(this.player, dx, dz);
    }

    if (this.player.dodgeTimer > 0) {
      this.player.x += this.player.vx * dt;
      this.player.z += this.player.vz * dt;
    } else if (this.player.guardBreakTimer <= 0 && this.player.rootTimer <= 0 && moveMag > 0.05) {
      // Slow-walk while casting, blocking, or slowed
      const baseSpeed = this.player.activeCast ? 3.2 : this.player.isBlocking ? 4.4 : 8.5;
      const speed = this.player.slowTimer > 0 ? baseSpeed * 0.55 : baseSpeed;
      const nx = moveWorldX / moveMag;
      const nz = moveWorldZ / moveMag;
      this.player.x += nx * speed * dt;
      this.player.z += nz * speed * dt;
    }

    // Always face crosshair (or locked target) for crisp FPS strafe-aiming
    const lockedTarget = this.getLockedTarget();
    if (lockedTarget) {
      this.player.facingYaw = Math.atan2(lockedTarget.x - this.player.x, lockedTarget.z - this.player.z);
    } else {
      this.player.facingYaw = this.cameraRig.getFacingYaw();
    }

    // Vertical physics (Jump, Updraft Pillar, and landing on Magma Walls / Pillars)
    const groundY = this.getSupportHeight(this.player.x, this.player.z, this.player.y);
    if (this.player.y > groundY || this.player.vy !== 0) {
      this.player.y += this.player.vy * dt;
      this.player.vy -= 22 * dt;
      if (this.player.y <= groundY) {
        this.player.y = groundY;
        this.player.vy = 0;
      }
    }

    // Clamp to Sanctum bounds (120m x 120m cross)
    this.player.x = Math.max(-50, Math.min(50, this.player.x));
    this.player.z = Math.max(-50, Math.min(50, this.player.z));

    // Nearby Interactable check
    this.nearbyInteractable = null;
    for (const item of this.world.interactables) {
      if (Math.hypot(item.x - this.player.x, item.z - this.player.z) <= item.radius) {
        this.nearbyInteractable = item;
        break;
      }
    }
    if (input.interactPressed && this.nearbyInteractable) {
      this.triggerNearbyInteractable();
    }

    // Step Player Combat & Active Cast
    stepCombatEntity(this.player, dt, (step) => this.executeSpellStep(this.player, step));

    // Step AI Constructs
    for (const c of this.constructs) {
      stepConstructAI(c.ai, this.player, dt);
      stepCombatEntity(c.ai.entity, dt, (step) => this.executeSpellStep(c.ai.entity, step));
      // Vertical physics for launched constructs (Boiling Geyser / Updraft Pillar)
      if (c.ai.entity.y > 0 || c.ai.entity.vy !== 0) {
        c.ai.entity.y += c.ai.entity.vy * dt;
        c.ai.entity.vy -= 22 * dt;
        if (c.ai.entity.y <= 0) {
          c.ai.entity.y = 0;
          c.ai.entity.vy = 0;
        }
      }
      c.ai.entity.x = Math.max(-50, Math.min(50, c.ai.entity.x));
      c.ai.entity.z = Math.max(-50, Math.min(50, c.ai.entity.z));
      c.rig.setLockedOn(c.ai.entity.id === this.lockedTargetId);
      c.rig.sync(c.ai.entity, this.simTime);
    }

    // Ground Hazard DoT (Lava / Burning tiles — jumping hops safely over them!)
    this.stepGroundHazards();

    // Step Projectiles, Chemistry & Puzzle Triggers
    this.stepProjectiles(dt);
    const chemReactions = this.chemistry.step(dt);
    for (const r of chemReactions) {
      this.vfx.spawnBurst(r.x, 0.5, r.z, 0xfbbf24, 6);
    }

    // Sync Visuals
    this.playerRig.sync(this.player, this.simTime);
    this.vfx.syncProjectiles(this.projectiles);
    this.vfx.syncChemistry(this.chemistry, this.simTime);
    this.vfx.stepBursts(dt);
    this.world.syncPuzzles(this.puzzles, this.simTime);
    this.cameraRig.update(this.sceneManager.camera, this.player, lockedTarget, dt);
    this.hud.updateWorldOverlays(
      this.sceneManager.camera,
      this.constructs.map((c) => c.ai.entity),
      dt
    );

    // Respawn player cleanly if HP reaches 0
    if (this.player.hp <= 0) {
      this.player.hp = this.player.maxHp;
      this.player.mana = this.player.maxMana;
      this.player.x = 0;
      this.player.z = 6;
      this.hud.showToast('Restored at the Nexus Courtyard');
    }

    // Throttled HUD update (~20 Hz)
    this.hudThrottle += dt;
    if (this.hudThrottle >= 0.05) {
      this.hudThrottle = 0;
      const zone = getZoneNameAt(this.player.x, this.player.z);
      this.hud.update({
        player: this.player,
        zoneLabel: zone.label,
        discoveredCount: this.save.discoveredSpells.length,
        solvedPuzzlesCount: this.puzzles.filter((p) => p.solved).length,
        totalPuzzles: this.puzzles.length,
        lockTarget: lockedTarget,
        interactLabel: this.nearbyInteractable?.label ?? null,
        device: this.input.activeDevice,
        isPointerLocked: this.input.isPointerLocked(),
      });
    }
  }

  private stepProjectiles(dt: number): void {
    const allTargets: CombatEntity[] = [
      this.player,
      ...this.constructs.map((c) => c.ai.entity),
    ];

    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.ttl -= dt;
      p.x += p.vx * dt;
      p.z += p.vz * dt;

      // Puzzle Interaction Check (Player spells only)
      if (p.casterId === 'player' && p.puzzleTag) {
        const solved = trySolvePuzzleAt(this.puzzles, p.x, p.z, p.puzzleTag);
        if (solved) {
          if (!this.save.solvedPuzzles.includes(solved.id)) {
            this.save.solvedPuzzles.push(solved.id);
          }
          const leveled = grantXp(this.player, solved.xpReward);
          this.save.level = this.player.level;
          this.save.xp = this.player.xp;
          persistSave(this.save);
          this.sound.playDiscoveryFanfare();
          this.vfx.spawnBurst(solved.x, 1.8, solved.z, 0x4ade80, 14);
          this.hud.showToast(`✓ Trial Solved: ${solved.title} (+${solved.xpReward} XP)`);
          if (leveled) {
            this.hud.showToast(`★ Level ${this.player.level}! Bar Space → ${this.player.maxBarSpace}`);
          }
          // Persistent chemistry surface on solved puzzle spot
          if (p.surfaceOut) {
            this.chemistry.applyEffect(solved.x, solved.z, 3, {
              surface: p.surfaceOut,
              persistent: true,
            });
          }
        }
      }

      // Apply Chemistry on AoE/Wall or expiry
      if ((p.ttl <= 0 || p.delivery === 'aoe') && (p.surfaceOut || p.cloudOut || p.purgeShadow)) {
        const reactions = this.chemistry.applyEffect(p.x, p.z, p.radius, {
          surface: p.surfaceOut,
          cloud: p.cloudOut,
          purgeShadow: p.purgeShadow,
        });
        for (const r of reactions) {
          this.hud.showToast(`⚡ Chemistry: ${r.label}`);
        }
      }

      // Projectile Reflection via Aegis Mirror
      if (p.delivery === 'projectile' || p.delivery === 'cone') {
        for (const wall of this.projectiles) {
          if (!wall.reflectsProjectiles || wall.casterId === p.casterId) continue;
          const wallDist = Math.hypot(wall.x - p.x, wall.z - p.z);
          if (wallDist <= wall.radius + 0.6) {
            p.vx = -p.vx;
            p.vz = -p.vz;
            p.casterId = wall.casterId;
            p.hitEntityIds.clear();
            p.ttl = Math.max(p.ttl, 1.1);
            this.vfx.spawnBurst(p.x, p.y, p.z, 0x3b82f6, 8);
            this.hud.spawnFloatingText(p.x, p.y + 1.0, p.z, 'REFLECTED!', '#60a5fa', 'status');
            break;
          }
        }
      }

      // Combat Hit Detection
      if (p.damage > 0) {
        for (const target of allTargets) {
          if (target.id === p.casterId || target.hp <= 0 || p.hitEntityIds.has(target.id)) continue;
          const dist = Math.hypot(target.x - p.x, target.z - p.z);
          if (dist <= p.radius + 0.9) {
            p.hitEntityIds.add(target.id);
            const res = applyIncomingDamage(target, p.damage, p.guardDamage, this.simTime);
            this.vfx.spawnBurst(target.x, target.y + 1.3, target.z, p.colorHex, 8);

            const hexColor = `#${p.colorHex.toString(16).padStart(6, '0')}`;
            if (p.casterId === 'player' && (res.actualDamage > 0 || res.blocked)) {
              this.hud.triggerHitmarker(res.blocked);
            }

            if (res.perfectBlocked) {
              this.sound.playPerfectBlock();
              this.hud.showToast(`✦ PERFECT BLOCK! (+${res.manaRestored} MP)`, 'parry');
              this.hud.spawnFloatingText(
                target.x,
                target.y + 2.2,
                target.z,
                `PERFECT BLOCK +${res.manaRestored} MP`,
                '#38bdf8',
                'status'
              );
            } else if (res.guardBroken) {
              this.sound.playGuardBreak();
              if (target.isPlayer) {
                this.hud.showToast('⚠ GUARD BROKEN! (Mana Depleted)');
              }
              this.hud.spawnFloatingText(target.x, target.y + 2.3, target.z, 'GUARD BREAK!', '#f87171', 'status');
              if (res.actualDamage > 0) {
                this.hud.spawnFloatingText(target.x, target.y + 1.8, target.z, `-${res.actualDamage}`, hexColor, 'damage');
              }
            } else if (res.blocked) {
              this.sound.playHit(true);
              this.hud.spawnFloatingText(
                target.x,
                target.y + 1.9,
                target.z,
                res.actualDamage > 0 ? `-${res.actualDamage} BLOCKED` : 'BLOCKED',
                '#94a3b8',
                'status'
              );
            } else if (res.actualDamage > 0) {
              this.sound.playHit(false);
              this.hud.spawnFloatingText(target.x, target.y + 1.85, target.z, `-${res.actualDamage}`, hexColor, 'damage');

              // Apply spell physics & status effects on unblocked hit
              if (p.knockback) {
                const dx = target.x - p.x;
                const dz = target.z - p.z;
                const d = Math.hypot(dx, dz) || 1;
                const dirX = p.knockback > 0 && Math.hypot(p.vx, p.vz) > 0.1 ? p.vx / Math.hypot(p.vx, p.vz) : dx / d;
                const dirZ = p.knockback > 0 && Math.hypot(p.vx, p.vz) > 0.1 ? p.vz / Math.hypot(p.vx, p.vz) : dz / d;
                applyImpulse(target, dirX * p.knockback, dirZ * p.knockback, 0);
                this.hud.spawnFloatingText(
                  target.x,
                  target.y + 2.3,
                  target.z,
                  p.knockback > 0 ? 'KNOCKBACK' : 'PULLED',
                  '#fbbf24',
                  'status'
                );
              }
              if (p.launchUp) {
                applyImpulse(target, 0, 0, p.launchUp);
                this.hud.spawnFloatingText(target.x, target.y + 2.3, target.z, 'LAUNCHED', '#7dd3fc', 'status');
              }
              if (p.slowDuration) {
                target.slowTimer = Math.max(target.slowTimer, p.slowDuration);
                this.hud.spawnFloatingText(target.x, target.y + 2.35, target.z, 'SLOWED', '#7dd3fc', 'status');
              }
              if (p.rootDuration) {
                target.rootTimer = Math.max(target.rootTimer, p.rootDuration);
                this.hud.spawnFloatingText(target.x, target.y + 2.35, target.z, 'ROOTED', '#4ade80', 'status');
              }
            }

            if (!target.isPlayer && target.hp <= 0) {
              this.handleConstructDefeated(target);
            }

            if (p.delivery === 'projectile') {
              p.ttl = 0;
              break;
            }
          }
        }
      }

      if (p.ttl <= 0) {
        this.projectiles.splice(i, 1);
      }
    }
  }

  private getSupportHeight(x: number, z: number, currentY: number): number {
    let support = 0;
    for (const p of this.projectiles) {
      if (p.platformTopY === undefined) continue;
      const dist = Math.hypot(x - p.x, z - p.z);
      if (dist <= p.radius + 0.55 && currentY >= p.platformTopY - 0.7) {
        support = Math.max(support, p.platformTopY);
      }
    }
    return support;
  }

  private stepGroundHazards(): void {
    const entities: CombatEntity[] = [
      this.player,
      ...this.constructs.map((c) => c.ai.entity),
    ];

    for (const entity of entities) {
      if (entity.hp <= 0 || entity.y > 0.15 || entity.hazardTickTimer > 0) continue;
      const cell = this.chemistry.getCellAtWorld(entity.x, entity.z);
      if (!cell) continue;
      if (cell.surface === 'lava' || cell.surface === 'burning') {
        const dmg = cell.surface === 'lava' ? 8 : 5;
        const color = cell.surface === 'lava' ? '#ef4444' : '#fb923c';
        entity.hazardTickTimer = 0.75;
        const res = applyIncomingDamage(entity, dmg, 4, this.simTime);
        if (res.actualDamage > 0) {
          this.hud.spawnFloatingText(entity.x, entity.y + 1.75, entity.z, `-${res.actualDamage}`, color, 'damage');
          this.hud.spawnFloatingText(entity.x, entity.y + 2.25, entity.z, 'BURNING', color, 'status');
          if (!entity.isPlayer && entity.hp <= 0) {
            this.handleConstructDefeated(entity);
          }
        }
      }
    }
  }

  private handleConstructDefeated(target: CombatEntity): void {
    const xp = target.isBoss ? 120 : 50;
    const leveled = grantXp(this.player, xp);
    this.save.level = this.player.level;
    this.save.xp = this.player.xp;
    persistSave(this.save);
    this.hud.showToast(`Defeated ${target.name}! (+${xp} XP)`);
    if (leveled) {
      this.hud.showToast(`★ Level ${this.player.level}! Bar Space → ${this.player.maxBarSpace}`);
    }
  }

  start(): void {
    this.lastFrameMs = performance.now();
    const loop = (nowMs: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (nowMs - this.lastFrameMs) / 1000));
      this.lastFrameMs = nowMs;
      this.stepSimulation(dt);
      this.sceneManager.render();
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }
}
