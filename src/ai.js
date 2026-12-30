import * as THREE from 'three';
import { createBanditModel, createArrowMesh } from './models.js';
import { getTerrainHeight, LANDMARKS, disposeObject3D } from './world.js';

const MAX_ACTIVE_BANDITS = 10;
const MAX_ENEMY_ARROWS = 16;

export class BanditManager {
  constructor(scene, world, sound, onFeed, onPlayerDamage) {
    this.scene = scene;
    this.world = world;
    this.sound = sound;
    this.onFeed = onFeed;
    this.onPlayerDamage = onPlayerDamage;

    this.bandits = [];
    this.enemyArrows = [];
    this.damageScale = 1.0;
    this.raycaster = new THREE.Raycaster();
    this.cloakBlend = 0; // 0..1 smooth environmental cloak camouflage
    this.smoothedExposure = 0.22; // 0..1 baseline environmental visibility
    this.alertsTriggered = 0;
    this.spawnGraceTimer = 0;
  }

  setSpawnGrace(seconds = 3.5) {
    this.spawnGraceTimer = Math.max(0, Number(seconds) || 0);
  }

  isInSpawnGrace() {
    return this.spawnGraceTimer > 0;
  }

  clearAll() {
    for (const b of this.bandits) {
      this.scene.remove(b.model.root);
      disposeObject3D(b.model.root, this.world.textures);
    }
    for (const a of this.enemyArrows) {
      this.scene.remove(a.mesh);
      disposeObject3D(a.mesh, this.world.textures);
    }
    this.bandits = [];
    this.enemyArrows = [];
    this.alertsTriggered = 0;
    this.spawnGraceTimer = 0;
  }

  spawnSquad(specs) {
    const prevGrace = this.spawnGraceTimer;
    this.clearAll();
    this.spawnGraceTimer = prevGrace;
    const safeSpecs = Array.isArray(specs) ? specs.slice(0, MAX_ACTIVE_BANDITS) : [];

    for (const s of safeSpecs) {
      const model = createBanditModel({
        isArcher: Boolean(s.isArcher),
        isLanternBearer: Boolean(s.isLanternBearer),
        isFlanker: Boolean(s.isFlanker),
        isBoss: Boolean(s.isBoss),
        isMounted: Boolean(s.isMounted)
      });
      const spawnRad = s.isMounted ? 0.9 : 0.65;
      const safeXZ = this.world.findSafeSpawn(s.x, s.z, spawnRad);
      const groundY = getTerrainHeight(safeXZ.x, safeXZ.z);
      const clampedFixedY =
        s.fixedY !== undefined && Number.isFinite(s.fixedY)
          ? Math.max(groundY, Math.min(groundY + 1.5, s.fixedY))
          : undefined;
      const baseY = clampedFixedY !== undefined ? clampedFixedY : groundY;
      const pos = new THREE.Vector3(safeXZ.x, baseY, safeXZ.z);
      model.root.position.copy(pos);
      model.root.rotation.y = s.yaw || 0;
      this.scene.add(model.root);

      const groundedPatrol =
        Array.isArray(s.patrol) && s.patrol.length > 0
          ? s.patrol.map((wp) => {
              const swp = this.world.findSafeSpawn(wp.x, wp.z, spawnRad);
              return new THREE.Vector3(swp.x, getTerrainHeight(swp.x, swp.z), swp.z);
            })
          : null;

      const hp = s.hp || (s.isBoss ? 320 : s.isFlanker ? 55 : s.isMounted ? 65 : 80);

      this.bandits.push({
        mapId: this.world.mapId,
        name: s.name || 'Bandit',
        tag: s.tag || '',
        isArcher: Boolean(s.isArcher),
        isLanternBearer: Boolean(s.isLanternBearer),
        isFlanker: Boolean(s.isFlanker),
        isBoss: Boolean(s.isBoss),
        isMounted: Boolean(s.isMounted),
        alwaysAggro: Boolean(s.alwaysAggro),
        maxSpeed: Number.isFinite(s.maxSpeed) ? s.maxSpeed : null,
        fixedY: clampedFixedY,
        model,
        pos,
        homePos: pos.clone(),
        homeYaw: s.yaw || 0,
        yaw: s.yaw || 0,
        hp,
        maxHp: hp,
        alive: true,
        state: s.startAlert ? 'ALERT' : 'IDLE',
        awareness: s.startAlert ? 1 : 0,
        patrol: groundedPatrol,
        patrolIndex: 0,
        waitTimer: 0,
        investigatePos: null,
        investigateTimer: 0,
        attackCooldown: s.startAlert ? 1.6 : 0,
        beaconLightTimer: 0,
        hornTimer: 0,
        hornWarned: false,
        hornGraceSeconds: Number.isFinite(s.hornGraceSeconds) ? s.hornGraceSeconds : 5.5,
        hornBlown: false,
        fenceTarget: s.fenceTarget || null,
        stuckTime: 0,
        totalStuckTime: 0,
        farTime: 0,
        pulseBeacon: null,
        trackTimer: 0,
        fallAnim: 0,
        passedCooldown: 0,
        stuckMeshes: []
      });
    }
    this.cloakBlend = 0;
    this.smoothedExposure = 0.22;
  }

  /**
   * Always reconciles hp <= 0, map-mismatch, or fallen/out-of-bounds enemies so remaining counts can NEVER stall!
   */
  getAliveBandits(filterFn = null) {
    const activeMapId = this.world.mapId;
    const out = [];
    for (const b of this.bandits) {
      if (b.mapId && b.mapId !== activeMapId) {
        if (b.model?.root) b.model.root.visible = false;
        continue;
      }
      if (
        b.alive &&
        (b.hp <= 0 ||
          !Number.isFinite(b.pos.x) ||
          !Number.isFinite(b.pos.y) ||
          !Number.isFinite(b.pos.z) ||
          b.pos.y < -15 ||
          Math.hypot(b.pos.x, b.pos.z) > 85)
      ) {
        b.alive = false;
        b.hp = 0;
        b.state = 'DEAD';
        b.awareness = 0;
        b.model.setStatusIcon(null);
        if (b.model.lanternLight) b.model.lanternLight.intensity = 0;
        if (b.pulseBeacon) b.pulseBeacon.visible = false;
      }
      if (b.alive && (!filterFn || filterFn(b))) {
        out.push(b);
      }
    }
    return out;
  }

  getAliveCount(filterFn = null) {
    return this.getAliveBandits(filterFn).length;
  }

  spawnAll() {
    const c = LANDMARKS.camp;
    this.spawnSquad([
      {
        name: 'Road Patrol',
        x: 6,
        z: -1,
        yaw: 2.3,
        patrol: [
          new THREE.Vector3(-4, 0, 7),
          new THREE.Vector3(12, 0, -5),
          new THREE.Vector3(24, 0, -17),
          new THREE.Vector3(10, 0, -4)
        ]
      },
      {
        name: 'Camp Scout',
        isArcher: true,
        x: 27,
        z: -26,
        yaw: 1.9,
        patrol: [
          new THREE.Vector3(22, 0, -21),
          new THREE.Vector3(31, 0, -28),
          new THREE.Vector3(28, 0, -40),
          new THREE.Vector3(19, 0, -32)
        ]
      },
      { name: 'Gate Sentry', x: c.x - 10.5, z: c.z + 8.5, yaw: 2.4 },
      { name: 'Bandit Marauder', x: c.x - 3.5, z: c.z + 2.5, yaw: -0.9 },
      { name: 'Bandit Archer', isArcher: true, x: c.x + 3.2, z: c.z + 3.6, yaw: 2.8 },
      {
        name: 'Camp Captain',
        hp: 120,
        x: c.x + 1.5,
        z: c.z - 5.2,
        yaw: 0.35,
        patrol: [
          new THREE.Vector3(c.x - 2, 0, c.z - 5.5),
          new THREE.Vector3(c.x + 5.5, 0, c.z - 4.5)
        ]
      },
      { name: 'Ridge Bowman', isArcher: true, x: c.x + 9.0, z: c.z - 0.5, yaw: -1.4 }
    ]);
  }

  /**
   * Lures nearby unalerted bandits to inspect a knife clink or suspicious noise.
   */
  notifySound(soundPos, radius = 16, isDistraction = true) {
    let closest = null;
    let closestDist = radius;

    for (const b of this.bandits) {
      if (!b.alive || b.state === 'ALERT') continue;
      const d = b.pos.distanceTo(soundPos);
      if (d < closestDist) {
        closestDist = d;
        closest = b;
      }
    }

    if (closest) {
      closest.state = 'INVESTIGATE';
      closest.investigatePos = soundPos.clone();
      closest.investigateTimer = 7.5;
      closest.awareness = Math.max(closest.awareness, 0.52);
      this.sound.playAlert('suspicious');
      if (isDistraction) {
        this.onFeed(`${closest.name} heard the distraction and is investigating`, 'gold');
      }
    }
  }

  /**
   * Applies damage from Will's Longbow arrow or Saxe Knife.
   */
  damageBandit(bandit, amount, isHeadshot, isStealth, hitOrigin) {
    if (!bandit.alive) return { killed: false };

    bandit.hp -= amount;
    if (bandit.hp <= 0) {
      bandit.hp = 0;
      bandit.alive = false;
      bandit.state = 'DEAD';
      bandit.awareness = 0;
      bandit.hornTimer = 0;
      bandit.model.setStatusIcon(null);
      if (bandit.model.lanternLight) bandit.model.lanternLight.intensity = 0;
      if (bandit.pulseBeacon) bandit.pulseBeacon.visible = false;
      return { killed: true };
    }

    // Hitting a horn scout interrupts any horn blow wind-up cleanly
    if (bandit.tag === 'horn_scout') {
      bandit.hornTimer = 0;
    }

    // Survived hit -> immediately Alerted (red eye), draws weapon & calls nearby patrol/camp allies!
    if (bandit.state !== 'ALERT') {
      bandit.state = 'ALERT';
      bandit.awareness = 1;
      this.alertsTriggered++;
      this.sound.playAlert('spotted');
      this.onFeed(`${bandit.name} is ALERTED and calling patrol members!`, 'warn');
      this._callNearbyPatrols(bandit, bandit.tag === 'horn_scout' ? 11 : 24);
    }
    if (hitOrigin) {
      const dx = hitOrigin.x - bandit.pos.x;
      const dz = hitOrigin.z - bandit.pos.z;
      bandit.yaw = Math.atan2(dx, dz);
    }
    return { killed: false };
  }

  _callNearbyPatrols(caller, radius = 24) {
    let called = 0;
    for (const ally of this.bandits) {
      if (ally !== caller && ally.alive && ally.state !== 'ALERT') {
        const d = ally.pos.distanceTo(caller.pos);
        if (d < radius) {
          ally.state = 'ALERT';
          ally.awareness = 1;
          called++;
        } else if (d < radius + 12 && ally.state === 'IDLE') {
          ally.state = 'INVESTIGATE';
          ally.investigatePos = caller.pos.clone();
          ally.investigateTimer = 8;
          ally.awareness = Math.max(ally.awareness, 0.62);
        }
      }
    }
    return called;
  }

  _hasLineOfSight(fromPos, toPos) {
    const start = fromPos.clone().add(new THREE.Vector3(0, 1.65, 0));
    const end = toPos.clone().add(new THREE.Vector3(0, 1.1, 0));
    const dir = end.clone().sub(start);
    const dist = dir.length();
    if (dist < 0.2) return true;
    dir.divideScalar(dist);

    this.raycaster.set(start, dir);
    this.raycaster.far = dist - 0.35;
    const hits = this.raycaster.intersectObjects(this.world.worldSolidMeshes, false);
    if (hits.length > 0) return false;

    // Widened foliage / brush / snowdrift / alcove cover occlusion check
    const horizDist = Math.hypot(toPos.x - fromPos.x, toPos.z - fromPos.z);
    if (horizDist > 4.5 && Array.isArray(this.world.stealthBushes)) {
      const segX = toPos.x - fromPos.x;
      const segZ = toPos.z - fromPos.z;
      const segLenSq = segX * segX + segZ * segZ;
      for (const bush of this.world.stealthBushes) {
        const bx = bush.x - fromPos.x;
        const bz = bush.z - fromPos.z;
        const t = Math.max(0, Math.min(1, (bx * segX + bz * segZ) / segLenSq));
        if (t < 0.12) continue; // Ignore bush immediately behind the enemy
        const nearX = fromPos.x + segX * t;
        const nearZ = fromPos.z + segZ * t;
        if (Math.hypot(bush.x - nearX, bush.z - nearZ) < bush.r * 0.92) {
          return false;
        }
      }
    }
    return true;
  }

  /**
   * Serializes bandit positions/states for Co-op Host -> Guest synchronization.
   */
  serializeSnapshot() {
    return this.bandits.map((b) => ({
      name: b.name,
      isArcher: b.isArcher,
      isFlanker: b.isFlanker,
      isBoss: b.isBoss,
      isMounted: b.isMounted,
      x: +b.pos.x.toFixed(2),
      y: +b.pos.y.toFixed(2),
      z: +b.pos.z.toFixed(2),
      yaw: +b.yaw.toFixed(2),
      hp: Math.round(b.hp),
      maxHp: Math.round(b.maxHp),
      alive: b.alive,
      state: b.state,
      aw: +b.awareness.toFixed(2)
    }));
  }

  /**
   * Applies authoritative Host bandit snapshot on the Co-op Guest client.
   * Rebuilds guest squad automatically when Host transitions waves/phases!
   */
  applyNetworkSnapshot(list, dt, elapsed) {
    if (!Array.isArray(list)) return;
    const needsRebuild =
      list.length !== this.bandits.length ||
      list.some((s, i) => !this.bandits[i] || Boolean(s.isBoss) !== Boolean(this.bandits[i].isBoss) || s.name !== this.bandits[i].name);
    if (needsRebuild) {
      this.spawnSquad(
        list.map((s) => ({
          name: s.name || 'Bandit',
          isArcher: Boolean(s.isArcher),
          isFlanker: Boolean(s.isFlanker),
          isBoss: Boolean(s.isBoss),
          isMounted: Boolean(s.isMounted),
          hp: s.maxHp || s.hp || 80,
          x: s.x,
          z: s.z,
          yaw: s.yaw || 0
        }))
      );
    }
    for (let i = 0; i < Math.min(list.length, this.bandits.length); i++) {
      const s = list[i];
      const b = this.bandits[i];
      const prevX = b.pos.x;
      const prevZ = b.pos.z;

      b.pos.lerp(new THREE.Vector3(s.x, s.y, s.z), Math.min(1, dt * 14));
      let dYaw = s.yaw - b.yaw;
      while (dYaw > Math.PI) dYaw -= Math.PI * 2;
      while (dYaw < -Math.PI) dYaw += Math.PI * 2;
      b.yaw += dYaw * Math.min(1, dt * 14);

      b.hp = s.hp;
      b.alive = s.alive;
      b.state = s.state;
      b.awareness = s.aw;

      b.model.root.position.copy(b.pos);
      b.model.root.rotation.y = b.yaw;

      if (!b.alive) {
        if (b.fallAnim < 1) {
          b.fallAnim = Math.min(1, b.fallAnim + dt * 3.8);
          b.model.rig.rotation.x = -b.fallAnim * (Math.PI * 0.48);
          b.model.rig.position.y = b.fallAnim * 0.16;
        }
        b.model.setStatusIcon(null);
        if (b.model.lanternLight) b.model.lanternLight.intensity = 0;
        continue;
      }

      if (b.state === 'ALERT') b.model.setStatusIcon('alerted', 1);
      else if (b.state === 'INVESTIGATE' || b.awareness > 0.14) {
        b.model.setStatusIcon('suspicious', Math.max(0.35, b.awareness));
      } else {
        b.model.setStatusIcon(null);
      }

      const moved = Math.hypot(b.pos.x - prevX, b.pos.z - prevZ) / Math.max(0.001, dt);
      if (b.model.horseRig) {
        const hLegs = b.model.horseRig.userData.legs;
        const gSwing = moved > 0.8 ? Math.sin(elapsed * 13) * 0.65 : 0;
        hLegs[0].rotation.x = gSwing;
        hLegs[1].rotation.x = gSwing * 0.9;
        hLegs[2].rotation.x = -gSwing;
        hLegs[3].rotation.x = -gSwing * 0.9;
      } else {
        const stride = moved > 0.35 ? Math.sin(elapsed * (moved > 3.5 ? 11 : 6.5)) * 0.55 : 0;
        b.model.leftLeg.rotation.x = stride;
        b.model.rightLeg.rotation.x = -stride;
      }
      const armPose = b.state === 'ALERT' ? (b.isArcher || b.isMounted ? -1.15 : -0.85) : b.state === 'INVESTIGATE' ? -0.35 : 0;
      b.model.rightArm.rotation.x += (armPose - b.model.rightArm.rotation.x) * Math.min(1, dt * 8);
    }
  }

  /**
   * Computes local Ranger Cloak stealth & environmental visibility (used on both Host and Co-op Guest!).
   */
  computeLocalStealth(dt, playerState) {
    const { pos: playerPos, crouched, hoodUp = true, mounted, speed: playerSpeed, sprinting } = playerState;
    const env = this.world.getEnvironmentStealth(playerPos.x, playerPos.z);
    const isStill = playerSpeed < 0.25;
    const isMovingSlow = playerSpeed < 3.4;

    let targetBlend = 0;
    const hoodMult = hoodUp ? 1.0 : 0.72;
    if (!mounted && !sprinting && env.torchlight < 0.45) {
      if (env.inThickBrush && (crouched || isStill)) {
        targetBlend = (isStill ? 1.0 : 0.85) * hoodMult;
      } else if (env.hasCover && (crouched || isStill)) {
        targetBlend = (isStill ? 0.88 : 0.72) * hoodMult;
      } else if (env.inShadow && (crouched || isStill)) {
        targetBlend = (isStill ? 0.78 : 0.62) * hoodMult;
      } else if (crouched && isMovingSlow) {
        targetBlend = 0.42 * hoodMult;
      }
    }

    const blendRate = targetBlend > this.cloakBlend ? 3.8 : (sprinting || env.torchlight > 0.5 ? 6.5 : 3.2);
    this.cloakBlend += (targetBlend - this.cloakBlend) * Math.min(1, dt * blendRate);

    let targetExposure = 0.24;
    if (crouched) targetExposure -= 0.12;
    if (hoodUp) targetExposure -= 0.05;
    else targetExposure += 0.06;
    if (isStill) targetExposure -= 0.08;
    if (env.inThickBrush) targetExposure -= 0.22;
    else if (env.nearTree || env.nearRockOrRuin) targetExposure -= 0.14;
    if (env.inShadow) targetExposure -= 0.12;

    if (sprinting) targetExposure += 0.36;
    else if (playerSpeed > 4.2) targetExposure += 0.16;
    if (mounted) targetExposure += 0.22;
    if (env.openSunlight > 0.2 && !crouched) targetExposure += env.openSunlight * 0.22;
    else if (env.openSunlight > 0.2) targetExposure += env.openSunlight * 0.08;
    if (env.torchlight > 0.1) targetExposure += env.torchlight * 0.42;

    targetExposure *= 1 - this.cloakBlend * 0.88;
    targetExposure = Math.max(0, Math.min(0.78, targetExposure));

    const expRate = targetExposure < this.smoothedExposure ? 3.6 : 4.8;
    this.smoothedExposure += (targetExposure - this.smoothedExposure) * Math.min(1, dt * expRate);

    const deepBrushGhost =
      !mounted &&
      env.inThickBrush &&
      isStill &&
      this.cloakBlend > 0.68 &&
      env.torchlight < 0.35;

    const mapId = this.world.mapId || 'forest';
    let coverLabel = 'Open Ground';
    if (env.torchlight > 0.35) coverLabel = 'Torchlight Exposed';
    else if (deepBrushGhost) {
      coverLabel =
        mapId === 'castle'
          ? 'Stone Alcove · Invisible'
          : mapId === 'outpost'
          ? 'Outpost Brush · Invisible'
          : mapId === 'skandia'
          ? 'Snow Blind · Invisible'
          : 'Deep Brush · Invisible';
    } else if (env.inThickBrush && this.cloakBlend > 0.45) {
      coverLabel =
        mapId === 'castle'
          ? 'Cloak Blended · Stone Alcove'
          : mapId === 'outpost'
          ? 'Cloak Blended · Outpost Pines'
          : mapId === 'skandia'
          ? 'Cloak Blended · Snow Pines'
          : 'Cloak Blended · Brush';
    } else if (env.nearRockOrRuin && this.cloakBlend > 0.45) {
      coverLabel =
        mapId === 'castle'
          ? 'Cloak Blended · Fortress Wall'
          : mapId === 'outpost'
          ? 'Cloak Blended · Outpost Wall'
          : mapId === 'wargal'
          ? 'Cloak Blended · Canyon Rock'
          : 'Cloak Blended · Stone';
    } else if (env.nearTree && this.cloakBlend > 0.45) {
      coverLabel = mapId === 'skandia' ? 'Cloak Blended · Frosted Pines' : 'Cloak Blended · Pines';
    } else if (env.inShadow) {
      coverLabel =
        mapId === 'castle'
          ? 'Fortress Shadow'
          : mapId === 'outpost'
          ? 'Outpost Shadow'
          : mapId === 'wargal'
          ? 'Canyon Shadow'
          : 'Forest Shadow';
    } else if (env.openSunlight > 0.45) {
      coverLabel = mapId === 'skandia' ? 'Open Snowfield' : 'Open Sunlight';
    }

    let maxAwareness = 0;
    let anyAlerted = false;
    let anySuspicious = false;
    for (const b of this.bandits) {
      if (!b.alive) continue;
      maxAwareness = Math.max(maxAwareness, b.awareness);
      if (b.state === 'ALERT') anyAlerted = true;
      else if (b.state === 'INVESTIGATE' || b.awareness > 0.18) anySuspicious = true;
    }

    let visibilityPct = Math.round(this.smoothedExposure * 100);
    if (anyAlerted) visibilityPct = 100;
    else if (maxAwareness > 0.08) visibilityPct = Math.max(visibilityPct, Math.round(maxAwareness * 100));
    if (deepBrushGhost && !anyAlerted && maxAwareness < 0.15) visibilityPct = Math.min(visibilityPct, 4);
    visibilityPct = Math.max(0, Math.min(100, visibilityPct));

    return {
      env,
      visibilityPct,
      maxAwareness,
      anySpotted: anyAlerted,
      anySuspicious,
      cloakBlend: this.cloakBlend,
      envColor: env.blendColor,
      isUnseen: !anyAlerted && !anySuspicious && visibilityPct <= 24,
      deepBrushGhost,
      coverLabel,
      inStealthCover: this.cloakBlend > 0.45
    };
  }

  update(dt, elapsed, playerState, partnerState = null) {
    const {
      pos: playerPos,
      crouched,
      mounted,
      speed: playerSpeed,
      sprinting,
      alive: playerAlive
    } = playerState;

    // 0. Spawn stealth grace window countdown
    if (this.spawnGraceTimer > 0) {
      this.spawnGraceTimer = Math.max(0, this.spawnGraceTimer - dt);
    }
    const inGrace = this.spawnGraceTimer > 0;

    // 1. Environmental Cloak Blending & Lighting/Movement Visibility Calculation
    const local = this.computeLocalStealth(dt, playerState);
    const env = local.env;
    const deepBrushGhost = local.deepBrushGhost;

    // Visibility multiplier applied to enemy sight distance & detection speed (thick fog lowers enemy sight!)
    const visibilityFactor = Math.max(0.08, 0.18 + this.smoothedExposure * 1.45);
    const fogSightMult = this.world.getFogSightMultiplier ? this.world.getFogSightMultiplier() : 1;
    const maxSightDist = 31 * (1 - env.nightFactor * 0.3) * fogSightMult;

    let maxAwareness = 0;
    let anyAlerted = false;
    let anySuspicious = false;

    for (const b of this.bandits) {
      if (!b.alive) {
        if (b.fallAnim < 1) {
          b.fallAnim = Math.min(1, b.fallAnim + dt * 3.8);
          b.model.rig.rotation.x = -b.fallAnim * (Math.PI * 0.48);
          b.model.rig.position.y = b.fallAnim * 0.16;
        }
        continue;
      }

      b.passedCooldown = Math.max(0, b.passedCooldown - dt);

      // In Co-op, target whichever Ranger (Player 1 or Partner Player 2) is closer & alive!
      let activeTargetPos = playerPos;
      let targetingPartner = false;
      if (partnerState && partnerState.alive) {
        const d1 = playerAlive ? b.pos.distanceTo(playerPos) : 999;
        const d2 = b.pos.distanceTo(partnerState.pos);
        if (d2 + 1.5 < d1) {
          activeTargetPos = partnerState.pos;
          targetingPartner = true;
        }
      }

      const toPlayer = new THREE.Vector3(activeTargetPos.x - b.pos.x, 0, activeTargetPos.z - b.pos.z);
      const dist = toPlayer.length();
      const forward = new THREE.Vector3(Math.sin(b.yaw), 0, Math.cos(b.yaw));
      const dot = dist > 0.01 ? forward.dot(toPlayer.clone().divideScalar(dist)) : 1;

      const tCrouched = targetingPartner ? partnerState.crouched : crouched;
      const tMounted = targetingPartner ? partnerState.mounted : mounted;
      const tSpeed = targetingPartner ? partnerState.speed : playerSpeed;
      const tSprinting = targetingPartner ? partnerState.sprinting : sprinting;
      const tGhost = targetingPartner
        ? !tMounted && partnerState.inBush && tSpeed < 0.25 && tCrouched
        : deepBrushGhost;
      const tVisFactor = targetingPartner
        ? Math.max(0.12, (tCrouched ? 0.35 : 0.72) * (partnerState.inBush ? 0.4 : 1) * (tSprinting ? 1.5 : 1))
        : visibilityFactor;

      // Detection check (suppressed during spawn stealth grace window for non-alwaysAggro enemies!)
      let canSee = false;
      const suppressDetection = inGrace && !b.alwaysAggro && b.state !== 'ALERT';
      if (!suppressDetection && (playerAlive || (partnerState && partnerState.alive)) && dist < maxSightDist) {
        if (tGhost && b.state !== 'ALERT') {
          if (dist < 0.95) {
            canSee = true;
            b.awareness = Math.min(1, b.awareness + dt * 1.5);
          } else if (!targetingPartner && dist < 4.4 && b.passedCooldown <= 0) {
            b.passedCooldown = 9.0;
            this.onFeed(`${b.name} walked right past — Ranger cloak held!`, 'sense');
          }
        } else {
          const inCone = dot > 0.44 || dist < (tMounted ? 7.0 : tSprinting ? 6.0 : 2.8);
          const effectiveDist = dist / tVisFactor;
          if (inCone && effectiveDist < maxSightDist && this._hasLineOfSight(b.pos, activeTargetPos)) {
            canSee = true;
            const closeness = Math.max(0.18, 1 - effectiveDist / maxSightDist);
            const fillRate = closeness * (0.6 + this.smoothedExposure * 1.95);
            b.awareness = Math.min(1, b.awareness + dt * fillRate);
          }
        }
      }

      // Noise detection from sprinting or galloping nearby
      if (!suppressDetection && !canSee && (tSprinting || (tMounted && tSpeed > 8.5))) {
        const hearDist = tMounted ? 14.5 : 9.5;
        if (dist < hearDist) {
          b.awareness = Math.min(0.82, b.awareness + dt * 0.65);
          if (b.state === 'IDLE' && b.awareness > 0.38) {
            b.state = 'INVESTIGATE';
            b.investigatePos = activeTargetPos.clone();
            b.investigateTimer = 6.0;
            this.sound.playAlert('suspicious');
          }
        }
      }

      if (!canSee && b.state !== 'ALERT') {
        b.awareness = Math.max(0, b.awareness - dt * (deepBrushGhost || inGrace ? 0.38 : 0.2));
      }

      // State transitions: IDLE -> SUSPICIOUS (Yellow Eye) -> ALERTED (Red Eye)
      if (!suppressDetection && b.awareness >= 1 && b.state !== 'ALERT') {
        b.state = 'ALERT';
        this.alertsTriggered++;
        this.sound.playAlert('spotted');
        const rallied = this._callNearbyPatrols(b, b.tag === 'horn_scout' ? 11 : 24);
        this.onFeed(
          rallied > 0
            ? `ALERTED: ${b.name} drew weapons & called ${rallied} nearby guard(s)!`
            : `ALERTED: ${b.name} spotted you and drew weapons!`,
          'warn'
        );
      } else if (!suppressDetection && b.awareness > 0.36 && b.state === 'IDLE') {
        b.state = 'INVESTIGATE';
        b.investigatePos = playerPos.clone();
        b.investigateTimer = 6.5;
        this.sound.playAlert('suspicious');
        this.onFeed(`${b.name} is suspicious and investigating...`, 'gold');
      }

      // Alerted guards lose track if Will escapes far out of sight OR slips into deep brush / boss fog cover
      // Defense-wave / assault enemies (alwaysAggro) NEVER de-aggro so waves never stall!
      if (b.state === 'ALERT') {
        const lostInFog =
          !b.alwaysAggro &&
          !canSee &&
          ((b.isBoss && this.cloakBlend > 0.55 && dist > 9) ||
            (deepBrushGhost && dist > 12) ||
            (!b.isMounted && dist > 34));
        if (lostInFog) {
          b.awareness = Math.max(0, b.awareness - dt * (b.isBoss ? 0.32 : 0.2));
          if (b.awareness < 0.45) {
            b.state = 'INVESTIGATE';
            b.investigatePos = playerPos.clone();
            b.investigateTimer = 5.5;
            if (b.isBoss) this.onFeed('Vanished in the mist — reposition for a stealth strike!', 'sense');
          }
        } else {
          anyAlerted = true;
        }
      } else if (b.state === 'INVESTIGATE' || b.awareness > 0.18) {
        anySuspicious = true;
      }

      maxAwareness = Math.max(maxAwareness, b.awareness);

      // Movement, Weapon Draw Pose & Eye Icon by state
      let moveSpeed = 0;
      b.attackCooldown = Math.max(0, b.attackCooldown - dt);
      let targetArmPose = 0;

      // Mission 2: Beacon Runner, Mission 8: Horn Scouts (with spawn grace & fair warning), Mission 11: Rear-Fence Flankers
      const beacon = this.world.warningBeacon;
      if (b.state === 'ALERT' && b.tag === 'horn_scout' && !b.hornBlown && !inGrace) {
        if (!b.hornWarned) {
          b.hornWarned = true;
          this.sound.playAlert('suspicious');
          this.onFeed(`WARNING: ${b.name} is raising a warning horn — silence them with a Saxe Knife!`, 'warn');
        }
        b.hornTimer += dt;
        if (b.hornTimer > (b.hornGraceSeconds || 5.5)) {
          b.hornBlown = true;
          this.sound.playAlert('spotted');
        }
      }

      if (b.fenceTarget && b.alive && dist > 4.6) {
        const toFence = new THREE.Vector3(b.fenceTarget.x - b.pos.x, 0, b.fenceTarget.z - b.pos.z);
        const fDist = toFence.length();
        if (fDist > 2.4) {
          const prevX = b.pos.x;
          const prevZ = b.pos.z;
          this._turnToward(b, Math.atan2(toFence.x, toFence.z), dt * 6);
          const baseFenceSpeed = b.isFlanker ? 5.1 : 3.9;
          moveSpeed = b.maxSpeed !== null ? Math.min(baseFenceSpeed, b.maxSpeed) : baseFenceSpeed;
          // If blocked by an obstacle last tick, sidestep gently so flankers never jam on pillars/trees
          if (b._lastMoved !== undefined && b._lastMoved < 0.015) {
            b.yaw += 0.9;
          }
          b._prevX = prevX;
          b._prevZ = prevZ;
        } else {
          moveSpeed = 0;
          b.model.rightArm.rotation.x = Math.sin(elapsed * 9) * 0.9 - 0.6;
        }
        b.model.setStatusIcon('alerted', 1);
      } else if (
        beacon &&
        !beacon.lit &&
        !beacon.sabotaged &&
        ((b.state === 'ALERT' && b.tag === 'beacon_runner') || b.tag === 'saboteur')
      ) {
        const toBeacon = new THREE.Vector3(beacon.pos.x - b.pos.x, 0, beacon.pos.z - b.pos.z);
        if (toBeacon.length() > 2.2) {
          this._turnToward(b, Math.atan2(toBeacon.x, toBeacon.z), dt * 7);
          moveSpeed = b.tag === 'saboteur' ? 3.55 : 5.4;
        } else {
          b.beaconLightTimer += dt;
          if (b.beaconLightTimer > (b.tag === 'saboteur' ? 6.0 : 2.2)) {
            beacon.lit = true;
            beacon.flame.visible = true;
          }
        }
        b.model.setStatusIcon('alerted', 1);
      } else if (b.state === 'ALERT' && playerAlive) {
        const desiredYaw = Math.atan2(toPlayer.x, toPlayer.z);
        this._turnToward(b, desiredYaw, dt * 7);
        targetArmPose = b.isArcher || b.isMounted ? -1.15 : -0.85;

        if (b.isMounted) {
          // Mission 4 Pursuing Bandit Rider!
          moveSpeed = dist > 16 ? 13.4 : dist > 9 ? 11.4 : 8.5;
          if (dist < 32 && b.attackCooldown <= 0) {
            this._fireBanditArrow(b, activeTargetPos);
            b.attackCooldown = 2.6;
          }
        } else if (b.fixedY !== undefined) {
          // Stationary tower lookout archer (Mission 5)
          moveSpeed = 0;
          if (dist < 42 && b.attackCooldown <= 0 && this._hasLineOfSight(b.pos, activeTargetPos)) {
            this._fireBanditArrow(b, activeTargetPos);
            b.attackCooldown = 2.5;
          }
        } else if (b.isArcher) {
          if (dist > 22) {
            moveSpeed = 3.8;
          } else if (dist < 8) {
            moveSpeed = -2.2;
          }
          if (dist < 28 && b.attackCooldown <= 0 && this._hasLineOfSight(b.pos, activeTargetPos)) {
            this._fireBanditArrow(b, activeTargetPos);
            b.attackCooldown = 2.35;
          }
        } else {
          const chaseSpd = b.isFlanker ? 6.4 : b.isBoss ? 5.3 : 4.9;
          const strikeRange = b.isBoss ? 2.85 : 2.3;
          if (dist > strikeRange) {
            moveSpeed = chaseSpd;
          } else if (b.attackCooldown <= 0) {
            b.model.rightArm.rotation.x = -1.75;
            if (!targetingPartner) {
              const rawDmg = b.isBoss ? 24 : b.isFlanker ? 12 : 16;
              this.onPlayerDamage(Math.max(4, Math.round(rawDmg * (this.damageScale || 1))), b.name);
            }
            b.attackCooldown = b.isBoss ? 1.65 : b.isFlanker ? 1.15 : 1.4;
          }
        }
        b.model.setStatusIcon('alerted', 1);
      } else if (b.state === 'INVESTIGATE' && b.investigatePos) {
        targetArmPose = -0.35; // Hand on weapon while investigating
        const toInv = new THREE.Vector3(
          b.investigatePos.x - b.pos.x,
          0,
          b.investigatePos.z - b.pos.z
        );
        const invDist = toInv.length();
        if (invDist > 1.8) {
          this._turnToward(b, Math.atan2(toInv.x, toInv.z), dt * 5);
          moveSpeed = 2.75;
        } else {
          b.yaw += Math.sin(elapsed * 2.3) * dt * 1.15;
          b.investigateTimer -= dt;
          if (b.investigateTimer <= 0) {
            b.state = 'IDLE';
            b.investigatePos = null;
          }
        }
        b.model.setStatusIcon('suspicious', Math.max(0.35, b.awareness));
      } else {
        // IDLE or PATROL
        if (b.patrol && b.patrol.length > 0) {
          const wp = b.patrol[b.patrolIndex];
          const toWp = new THREE.Vector3(wp.x - b.pos.x, 0, wp.z - b.pos.z);
          if (toWp.length() < 1.4) {
            b.waitTimer += dt;
            if (b.waitTimer > 2.2) {
              b.waitTimer = 0;
              b.patrolIndex = (b.patrolIndex + 1) % b.patrol.length;
            }
          } else {
            this._turnToward(b, Math.atan2(toWp.x, toWp.z), dt * 4);
            moveSpeed = 2.25;
          }
        } else {
          const toHome = new THREE.Vector3(b.homePos.x - b.pos.x, 0, b.homePos.z - b.pos.z);
          if (toHome.length() > 1.4) {
            this._turnToward(b, Math.atan2(toHome.x, toHome.z), dt * 3.5);
            moveSpeed = 2.0;
          } else {
            this._turnToward(b, b.homeYaw + Math.sin(elapsed * 0.6 + b.homePos.x) * 0.35, dt * 1.8);
          }
        }
        b.model.setStatusIcon(b.awareness > 0.14 ? 'suspicious' : null, b.awareness);
      }

      if (Math.abs(moveSpeed) > 0.05) {
        const beforeX = b.pos.x;
        const beforeZ = b.pos.z;
        b.pos.x += Math.sin(b.yaw) * moveSpeed * dt;
        b.pos.z += Math.cos(b.yaw) * moveSpeed * dt;
        this.world.resolveCollisions(b.pos, 0.52, b.pos.y, false);
        b._lastMoved = Math.hypot(b.pos.x - beforeX, b.pos.z - beforeZ);

        // Anti-stuck watchdog: pull stuck enemies onto clear ground at 1.8s, auto-clear if still jammed > 6.5s!
        if (b._lastMoved < 0.025) {
          b.stuckTime += dt;
          b.totalStuckTime = (b.totalStuckTime || 0) + dt;
          if (b.stuckTime > 1.8) {
            b.stuckTime = 0;
            const freed = this.world.findSafeSpawn(
              playerPos.x + (Math.random() - 0.5) * 14,
              playerPos.z + (Math.random() - 0.5) * 14,
              0.9
            );
            b.pos.x = freed.x;
            b.pos.z = freed.z;
          }
          if (b.totalStuckTime > 6.5) {
            b.hp = 0;
          }
        } else {
          b.stuckTime = 0;
          b.totalStuckTime = Math.max(0, (b.totalStuckTime || 0) - dt * 0.5);
        }

        b.trackTimer += dt * Math.abs(moveSpeed);
        if (b.trackTimer > 3.6) {
          b.trackTimer = 0;
          this.world.addDynamicTrack(b.pos.x, b.pos.z, b.yaw, false);
        }
      }

      // Check environmental traps / fall-off deaths so defeated enemies ALWAYS decrement counters!
      for (const tr of this.world.missionTraps) {
        if (!tr.hidden && Math.hypot(b.pos.x - tr.x, b.pos.z - tr.z) < tr.r) {
          b.hp -= 25 * dt;
        }
      }
      if (!Number.isFinite(b.pos.x) || !Number.isFinite(b.pos.z) || b.pos.y < -10 || Math.hypot(b.pos.x, b.pos.z) > 78 || b.hp <= 0) {
        b.alive = false;
        b.hp = 0;
        b.state = 'DEAD';
        b.awareness = 0;
        b.model.setStatusIcon(null);
        if (b.model.lanternLight) b.model.lanternLight.intensity = 0;
        if (b.pulseBeacon) b.pulseBeacon.visible = false;
        continue;
      }

      // Subtle Ranger Sense pulse beacon when only 1-2 enemies remain so no target is ever lost!
      const aliveTotal = this.getAliveCount();
      if (aliveTotal > 0 && aliveTotal <= 2) {
        if (!b.pulseBeacon) {
          b.pulseBeacon = new THREE.Sprite(
            new THREE.SpriteMaterial({
              map: this.world.textures.glow,
              color: 0x7ef5dc,
              transparent: true,
              opacity: 0.55,
              depthWrite: false
            })
          );
          b.pulseBeacon.position.set(0, b.isBoss ? 3.7 : 2.95, 0);
          b.model.root.add(b.pulseBeacon);
        }
        b.pulseBeacon.visible = true;
        const pScale = 1.15 + Math.sin(elapsed * 4.5) * 0.35;
        b.pulseBeacon.scale.set(pScale, pScale, 1);
        b.pulseBeacon.material.opacity = 0.42 + Math.sin(elapsed * 4.5) * 0.22;
      } else if (b.pulseBeacon) {
        b.pulseBeacon.visible = false;
      }

      if (b.fixedY === undefined) {
        b.pos.y = getTerrainHeight(b.pos.x, b.pos.z);
      } else {
        b.pos.y = b.fixedY;
      }
      b.model.root.position.copy(b.pos);
      b.model.root.rotation.y = b.yaw;

      if (b.model.horseRig) {
        const hLegs = b.model.horseRig.userData.legs;
        const gSwing = Math.abs(moveSpeed) > 0.5 ? Math.sin(elapsed * 13) * 0.65 : 0;
        hLegs[0].rotation.x = gSwing;
        hLegs[1].rotation.x = gSwing * 0.9;
        hLegs[2].rotation.x = -gSwing;
        hLegs[3].rotation.x = -gSwing * 0.9;
      } else {
        const stride = Math.abs(moveSpeed) > 0.2 ? Math.sin(elapsed * (moveSpeed > 3.5 ? 11 : 6.5)) * 0.55 : 0;
        b.model.leftLeg.rotation.x = stride;
        b.model.rightLeg.rotation.x = -stride;
      }
      b.model.rightArm.rotation.x += (targetArmPose - b.model.rightArm.rotation.x) * Math.min(1, dt * 7);
    }

    // Update enemy arrows in flight
    for (let i = this.enemyArrows.length - 1; i >= 0; i--) {
      const a = this.enemyArrows[i];
      a.life -= dt;
      a.vel.y -= 12.0 * dt;
      a.pos.addScaledVector(a.vel, dt);
      a.mesh.position.copy(a.pos);
      const lookTarget = a.pos.clone().add(a.vel);
      a.mesh.lookAt(lookTarget);

      const pCenter = playerPos.clone().add(new THREE.Vector3(0, mounted ? 1.8 : 1.0, 0));
      if (playerAlive && a.pos.distanceTo(pCenter) < 0.95) {
        this.onPlayerDamage(Math.max(4, Math.round(14 * (this.damageScale || 1))), 'Bandit Archer');
        this.scene.remove(a.mesh);
        disposeObject3D(a.mesh, this.world.textures);
        this.enemyArrows.splice(i, 1);
        continue;
      }

      if (a.life <= 0 || a.pos.y <= getTerrainHeight(a.pos.x, a.pos.z)) {
        this.scene.remove(a.mesh);
        disposeObject3D(a.mesh, this.world.textures);
        this.enemyArrows.splice(i, 1);
      }
    }

    // Final unified 0% - 100% Visibility Meter value
    let visibilityPct = Math.round(this.smoothedExposure * 100);
    if (anyAlerted) {
      visibilityPct = 100;
    } else if (maxAwareness > 0.08) {
      visibilityPct = Math.max(visibilityPct, Math.round(maxAwareness * 100));
    }
    if (deepBrushGhost && !anyAlerted && maxAwareness < 0.15) {
      visibilityPct = Math.min(visibilityPct, 4);
    }
    visibilityPct = Math.max(0, Math.min(100, visibilityPct));

    // Human-readable cover/lighting context tag
    const mapId = this.world.mapId || 'forest';
    let coverLabel = 'Open Ground';
    if (env.torchlight > 0.35) coverLabel = 'Torchlight Exposed';
    else if (deepBrushGhost) {
      coverLabel =
        mapId === 'castle'
          ? 'Stone Alcove · Invisible'
          : mapId === 'outpost'
          ? 'Outpost Brush · Invisible'
          : mapId === 'skandia'
          ? 'Snow Blind · Invisible'
          : 'Deep Brush · Invisible';
    } else if (env.inThickBrush && this.cloakBlend > 0.45) {
      coverLabel =
        mapId === 'castle'
          ? 'Cloak Blended · Stone Alcove'
          : mapId === 'outpost'
          ? 'Cloak Blended · Outpost Pines'
          : mapId === 'skandia'
          ? 'Cloak Blended · Snow Pines'
          : 'Cloak Blended · Brush';
    } else if (env.nearRockOrRuin && this.cloakBlend > 0.45) {
      coverLabel =
        mapId === 'castle'
          ? 'Cloak Blended · Fortress Wall'
          : mapId === 'outpost'
          ? 'Cloak Blended · Outpost Wall'
          : mapId === 'wargal'
          ? 'Cloak Blended · Canyon Rock'
          : 'Cloak Blended · Stone';
    } else if (env.nearTree && this.cloakBlend > 0.45) {
      coverLabel = mapId === 'skandia' ? 'Cloak Blended · Frosted Pines' : 'Cloak Blended · Pines';
    } else if (env.inShadow) {
      coverLabel =
        mapId === 'castle'
          ? 'Fortress Shadow'
          : mapId === 'outpost'
          ? 'Outpost Shadow'
          : mapId === 'wargal'
          ? 'Canyon Shadow'
          : 'Forest Shadow';
    } else if (env.openSunlight > 0.45) {
      coverLabel = mapId === 'skandia' ? 'Open Snowfield' : 'Open Sunlight';
    }

    const isUnseen = !anyAlerted && !anySuspicious && visibilityPct <= 24;

    return {
      visibilityPct,
      maxAwareness,
      anySpotted: anyAlerted,
      anySuspicious,
      cloakBlend: this.cloakBlend,
      envColor: env.blendColor,
      isUnseen,
      deepBrushGhost,
      coverLabel,
      inStealthCover: this.cloakBlend > 0.45
    };
  }

  _turnToward(b, targetYaw, rate) {
    let diff = targetYaw - b.yaw;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    b.yaw += diff * Math.min(1, rate);
  }

  _fireBanditArrow(bandit, targetPos) {
    // Cap active enemy arrows so intense waves never overwhelm performance
    while (this.enemyArrows.length >= MAX_ENEMY_ARROWS) {
      const old = this.enemyArrows.shift();
      this.scene.remove(old.mesh);
      disposeObject3D(old.mesh, this.world.textures);
    }
    const start = bandit.pos.clone().add(new THREE.Vector3(0, 1.5, 0));
    const aim = targetPos.clone().add(new THREE.Vector3(0, 1.25, 0));
    const dist = start.distanceTo(aim);
    const speed = 26;
    const travelT = dist / speed;
    // Compensate slightly for gravity + mild inaccuracy so player can dodge
    aim.y += 0.5 * 12.0 * travelT * travelT;
    aim.x += (Math.random() - 0.5) * 1.4;
    aim.z += (Math.random() - 0.5) * 1.4;

    const vel = aim.sub(start).normalize().multiplyScalar(speed);
    const mesh = createArrowMesh();
    mesh.position.copy(start);
    this.scene.add(mesh);
    this.sound.playBowRelease(0.75);
    this.enemyArrows.push({ mesh, pos: start, vel, life: 3.5 });
  }
}
