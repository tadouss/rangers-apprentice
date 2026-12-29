import * as THREE from 'three';
import { createArrowMesh, createSaxeKnifeMesh, createPebbleMesh } from './models.js';
import { getTerrainHeight, disposeObject3D } from './world.js';

const MAX_ACTIVE_PROJECTILES = 24;

/**
 * Handles Will's Longbow arrows (arrow drop + wind drift + stealth/headshot bonus)
 * and Saxe Throwing Knives (fast arc, silent close-quarters/distraction, retrievable!).
 */
export class WeaponSystem {
  constructor(scene, world, bandits, textures, sound, callbacks) {
    this.scene = scene;
    this.world = world;
    this.bandits = bandits;
    this.textures = textures;
    this.sound = sound;
    this.callbacks = callbacks; // { onHit, onFeed, onKnifeRetrieved }

    this.projectiles = []; // active flying arrows & knives
    this.stuckObjects = []; // stuck arrows (visual) and retrievable knives!
    this.raycaster = new THREE.Raycaster();
  }

  reset() {
    for (const p of this.projectiles) {
      this.scene.remove(p.mesh);
      disposeObject3D(p.mesh, this.textures);
    }
    for (const s of this.stuckObjects) {
      if (s.mesh.parent) s.mesh.parent.remove(s.mesh);
      disposeObject3D(s.mesh, this.textures);
    }
    this.projectiles = [];
    this.stuckObjects = [];
  }

  _enforceProjectileCap() {
    while (this.projectiles.length >= MAX_ACTIVE_PROJECTILES) {
      const old = this.projectiles.shift();
      this.scene.remove(old.mesh);
      disposeObject3D(old.mesh, this.textures);
    }
  }

  fireArrow(origin, direction, drawPower, shooterPos) {
    this._enforceProjectileCap();
    const speed = 22 + drawPower * 34; // 22..56 m/s
    const vel = direction.clone().normalize().multiplyScalar(speed);
    const mesh = createArrowMesh();
    mesh.position.copy(origin);
    mesh.lookAt(origin.clone().add(vel));
    this.scene.add(mesh);

    this.sound.playBowRelease(drawPower);

    this.projectiles.push({
      kind: 'arrow',
      mesh,
      pos: origin.clone(),
      vel,
      drawPower,
      shooterPos: shooterPos.clone(),
      life: 5.0,
      gravity: 13.5,
      windFactor: 1.55
    });
  }

  throwSaxeKnife(origin, direction, shooterPos) {
    this._enforceProjectileCap();
    const speed = 26;
    const vel = direction.clone().normalize().multiplyScalar(speed);
    vel.y += 1.6; // Slight upward flick for snappy medium-range throw
    const mesh = createSaxeKnifeMesh();
    mesh.position.copy(origin);
    this.scene.add(mesh);

    this.sound.playKnifeThrow();

    this.projectiles.push({
      kind: 'knife',
      mesh,
      pos: origin.clone(),
      vel,
      drawPower: 1.0,
      shooterPos: shooterPos.clone(),
      life: 3.5,
      gravity: 16.5,
      windFactor: 0.25,
      spin: 0
    });
  }

  /**
   * Silent Pebble Distraction [G]: unlimited small stone to lure patrolling guards away.
   */
  throwPebble(origin, direction) {
    this._enforceProjectileCap();
    const speed = 19;
    const vel = direction.clone().normalize().multiplyScalar(speed);
    vel.y += 3.0;
    const mesh = createPebbleMesh();
    mesh.position.copy(origin);
    this.scene.add(mesh);
    this.sound.playKnifeThrow();

    this.projectiles.push({
      kind: 'pebble',
      mesh,
      pos: origin.clone(),
      vel,
      drawPower: 0.5,
      shooterPos: origin.clone(),
      life: 3.0,
      gravity: 17.5,
      windFactor: 0.1,
      spin: 0
    });
  }

  /**
   * Finds nearest retrievable Saxe Knife within range of Will.
   */
  findNearestRetrievableKnife(playerPos, maxDist = 3.2) {
    let best = null;
    let bestDist = maxDist;
    const worldPos = new THREE.Vector3();

    for (const obj of this.stuckObjects) {
      if (!obj.retrievable) continue;
      obj.mesh.getWorldPosition(worldPos);
      const d = worldPos.distanceTo(playerPos);
      if (d < bestDist) {
        bestDist = d;
        best = obj;
      }
    }
    return best;
  }

  retrieveKnife(stuckObj) {
    const idx = this.stuckObjects.indexOf(stuckObj);
    if (idx >= 0) {
      this.stuckObjects.splice(idx, 1);
    }
    if (stuckObj.mesh.parent) {
      stuckObj.mesh.parent.remove(stuckObj.mesh);
    }
    this.sound.playPickup();
    this.callbacks.onKnifeRetrieved();
  }

  update(dt, elapsed, playerPos) {
    const segStart = new THREE.Vector3();
    const segDir = new THREE.Vector3();

    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.life -= dt;
      segStart.copy(p.pos);

      // Gravity (arrow drop) & dynamic wind influence!
      p.vel.y -= p.gravity * dt;
      p.vel.x += this.world.windDir.x * this.world.windStrength * p.windFactor * dt;
      p.vel.z += this.world.windDir.y * this.world.windStrength * p.windFactor * dt;

      const step = p.vel.clone().multiplyScalar(dt);
      const stepLen = step.length();
      p.pos.add(step);

      // Visual orientation
      p.mesh.position.copy(p.pos);
      if (p.kind === 'arrow') {
        p.mesh.lookAt(p.pos.clone().add(p.vel));
      } else {
        // Saxe knife tumbles forward crisply
        p.spin += dt * 22;
        p.mesh.lookAt(p.pos.clone().add(p.vel));
        p.mesh.rotateX(p.spin);
      }

      // 0. Check shootable mission targets (filtered by activeMapId)
      let hitMissionTarget = false;
      if (p.kind !== 'pebble' && this.world.missionShootTargets.length > 0) {
        for (const t of this.world.missionShootTargets) {
          if (t.hit || (t.mapId && t.mapId !== this.world.mapId)) continue;
          if (this._segmentHitsSphere(segStart, p.pos, t.pos, Math.max(1.25, t.radius))) {
            t.hit = true;
            hitMissionTarget = true;
            this.sound.playImpact('headshot');
            if (t.onHit) t.onHit();
            this.scene.remove(p.mesh);
            disposeObject3D(p.mesh, this.textures);
            this.projectiles.splice(i, 1);
            break;
          }
        }
      }
      if (hitMissionTarget) continue;

      // 1. Check bandit head & body hitboxes along segment (skip damage for pebbles)
      let hitBandit = null;
      let isHeadshot = false;
      let hitPoint = null;

      if (p.kind !== 'pebble') {
        for (const b of this.bandits.bandits) {
          if (!b.alive || (b.mapId && b.mapId !== this.world.mapId)) continue;
          const yOff = b.isMounted ? 0.95 : 0;
          const sc = b.isBoss ? 1.32 : 1.0;
          const headCenter = new THREE.Vector3(b.pos.x, b.pos.y + yOff + 1.74 * sc, b.pos.z);
          const bodyCenter = new THREE.Vector3(b.pos.x, b.pos.y + yOff + 1.05 * sc, b.pos.z);

          if (this._segmentHitsSphere(segStart, p.pos, headCenter, 0.36 * sc)) {
            hitBandit = b;
            isHeadshot = true;
            hitPoint = headCenter.clone();
            break;
          }
          if (this._segmentHitsSphere(segStart, p.pos, bodyCenter, 0.56 * sc)) {
            hitBandit = b;
            isHeadshot = false;
            hitPoint = bodyCenter.clone();
            break;
          }
        }
      }

      if (hitBandit) {
        const isStealth = hitBandit.state !== 'ALERT';
        let baseDmg = p.kind === 'arrow' ? 28 + p.drawPower * 42 : 52;
        if (isHeadshot) baseDmg *= 2.5;
        else if (isStealth) baseDmg *= 1.75;

        const res = this.bandits.damageBandit(
          hitBandit,
          Math.round(baseDmg),
          isHeadshot,
          isStealth,
          p.shooterPos
        );

        this.sound.playImpact(isHeadshot ? 'headshot' : 'flesh');
        this.callbacks.onHit({
          isHeadshot,
          isStealth,
          killed: res.killed,
          weapon: p.kind,
          targetName: hitBandit.name
        });

        // Stick arrow or retrievable Saxe Knife onto the bandit rig!
        this._attachStuck(p, hitBandit.model.rig, hitPoint);
        this.projectiles.splice(i, 1);
        continue;
      }

      // 2. Check world solids (trees, ruins, terrain)
      segDir.copy(step).divideScalar(Math.max(0.0001, stepLen));
      this.raycaster.set(segStart, segDir);
      this.raycaster.far = stepLen + 0.15;
      const worldHits = this.raycaster.intersectObjects(this.world.worldSolidMeshes, false);

      const groundY = getTerrainHeight(p.pos.x, p.pos.z);
      if (worldHits.length > 0 || p.pos.y <= groundY + 0.05) {
        const impactPos =
          worldHits.length > 0
            ? worldHits[0].point.clone()
            : new THREE.Vector3(p.pos.x, groundY + 0.06, p.pos.z);

        if (p.kind === 'pebble') {
          this.sound.playImpact('clink');
          this.bandits.notifySound(impactPos, 19, true);
          this.scene.remove(p.mesh);
          this.projectiles.splice(i, 1);
          continue;
        } else if (p.kind === 'knife') {
          this.sound.playImpact('clink');
          // Thrown Saxe Knife acts as a silent distraction!
          this.bandits.notifySound(impactPos, 17, true);
        } else {
          this.sound.playImpact('wood');
          // Arrows hitting very near a bandit also draw curiosity
          this.bandits.notifySound(impactPos, 9, false);
        }

        this._attachStuck(p, this.scene, impactPos);
        this.projectiles.splice(i, 1);
        continue;
      }

      if (p.life <= 0) {
        this.scene.remove(p.mesh);
        this.projectiles.splice(i, 1);
      }
    }

    // Pulse glint on retrievable Saxe Knives (and auto-collect if Will walks right over them!)
    const tmpPos = new THREE.Vector3();
    for (let i = this.stuckObjects.length - 1; i >= 0; i--) {
      const obj = this.stuckObjects[i];
      if (!obj.retrievable) continue;

      if (obj.glint) {
        const senseBoost = this.world.senseActive ? 0.85 : 0.32;
        obj.glint.material.opacity = senseBoost + Math.sin(elapsed * 5 + i) * 0.18;
        const s = this.world.senseActive ? 1.05 : 0.55;
        obj.glint.scale.set(s, s, 1);
      }

      obj.mesh.getWorldPosition(tmpPos);
      if (tmpPos.distanceTo(playerPos) < 1.65) {
        this.retrieveKnife(obj);
      }
    }
  }

  _attachStuck(proj, parent, worldHitPos) {
    this.scene.remove(proj.mesh);

    const isKnife = proj.kind === 'knife';
    let glint = null;
    if (isKnife) {
      glint = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: this.textures.glow,
          color: 0xaef5e8,
          transparent: true,
          opacity: 0.45,
          depthWrite: false
        })
      );
      glint.position.set(0, 0.12, 0);
      glint.scale.set(0.65, 0.65, 1);
      proj.mesh.add(glint);
    }

    if (parent === this.scene) {
      proj.mesh.position.copy(worldHitPos);
      proj.mesh.lookAt(worldHitPos.clone().add(proj.vel));
      parent.add(proj.mesh);
    } else {
      // Convert world hit position into bandit rig local coordinates
      const localPos = parent.worldToLocal(worldHitPos.clone());
      proj.mesh.position.copy(localPos);
      parent.add(proj.mesh);
    }

    this.stuckObjects.push({
      mesh: proj.mesh,
      retrievable: isKnife,
      glint
    });

    // Cap non-retrievable stuck arrows so scene stays super fast & leak-free
    const nonRetrievable = this.stuckObjects.filter((s) => !s.retrievable);
    if (nonRetrievable.length > 22) {
      const oldest = nonRetrievable[0];
      if (oldest.mesh.parent) oldest.mesh.parent.remove(oldest.mesh);
      disposeObject3D(oldest.mesh, this.textures);
      const idx = this.stuckObjects.indexOf(oldest);
      if (idx >= 0) this.stuckObjects.splice(idx, 1);
    }
  }

  _segmentHitsSphere(a, b, center, radius) {
    const ab = b.clone().sub(a);
    const ac = center.clone().sub(a);
    const abLenSq = ab.lengthSq();
    if (abLenSq < 0.00001) return ac.length() <= radius;
    const t = Math.max(0, Math.min(1, ac.dot(ab) / abLenSq));
    const closest = a.clone().addScaledVector(ab, t);
    return closest.distanceTo(center) <= radius;
  }
}
