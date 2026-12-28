import * as THREE from 'three';
import { createTugModel } from './models.js';
import { getTerrainHeight, LANDMARKS } from './world.js';

/**
 * Tug — Will's loyal shaggy Ranger pony.
 * Supports whistling to summon, seamless mount/dismount, stamina-based gallop,
 * jumping over fallen logs, and archery/tracking from horseback.
 */
export class TugHorse {
  constructor(scene, textures, sound) {
    this.scene = scene;
    this.sound = sound;
    this.model = createTugModel(textures);

    this.pos = new THREE.Vector3(
      LANDMARKS.tugSpawn.x,
      getTerrainHeight(LANDMARKS.tugSpawn.x, LANDMARKS.tugSpawn.z),
      LANDMARKS.tugSpawn.z
    );
    this.velY = 0;
    this.yaw = 0.9;
    this.speed = 0;
    this.airborne = false;

    this.mounted = false;
    this.summoned = false;
    this.hoofTimer = 0;
    this.trackTimer = 0;

    this.model.root.position.copy(this.pos);
    this.model.root.rotation.y = this.yaw;
    this.scene.add(this.model.root);
  }

  reset() {
    this.pos.set(
      LANDMARKS.tugSpawn.x,
      getTerrainHeight(LANDMARKS.tugSpawn.x, LANDMARKS.tugSpawn.z),
      LANDMARKS.tugSpawn.z
    );
    this.velY = 0;
    this.yaw = 0.9;
    this.speed = 0;
    this.airborne = false;
    this.mounted = false;
    this.summoned = false;
    this.model.root.position.copy(this.pos);
    this.model.root.rotation.y = this.yaw;
  }

  whistle(playerPos) {
    if (this.mounted) return false;
    this.summoned = true;
    this.sound.playWhistle();

    // If Tug is very far (> 55 units), bring him slightly closer along the trees so he arrives promptly
    const dist = this.pos.distanceTo(playerPos);
    if (dist > 55) {
      const dir = new THREE.Vector3().subVectors(this.pos, playerPos).normalize();
      this.pos.copy(playerPos).addScaledVector(dir, 36);
      this.pos.y = getTerrainHeight(this.pos.x, this.pos.z);
    }
    return true;
  }

  jump() {
    if (!this.airborne) {
      this.velY = 9.4; // Generous vault height to clear fallen logs cleanly
      this.airborne = true;
      this.sound.playHorseJump();
    }
  }

  updateMounted(dt, elapsed, world, inputDir, wantsGallop, staminaSystem) {
    const hasMove = inputDir.lengthSq() > 0.01;
    let targetSpeed = 0;

    if (hasMove) {
      const canGallop = wantsGallop && staminaSystem.canUse();
      if (canGallop) {
        staminaSystem.drain(dt * 22);
        targetSpeed = 14.2;
      } else {
        targetSpeed = 8.4;
      }

      const desiredYaw = Math.atan2(inputDir.x, inputDir.z);
      let diff = desiredYaw - this.yaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.yaw += diff * Math.min(1, dt * 6.5);
    }

    this.speed += (targetSpeed - this.speed) * Math.min(1, dt * 6.0);

    // Move along Tug's facing direction
    this.pos.x += Math.sin(this.yaw) * this.speed * dt;
    this.pos.z += Math.cos(this.yaw) * this.speed * dt;

    // Vertical physics (allows leaping over fallen logs!)
    const groundY = getTerrainHeight(this.pos.x, this.pos.z);
    if (this.airborne || this.pos.y > groundY + 0.05) {
      this.velY -= 21.5 * dt;
      this.pos.y += this.velY * dt;
      if (this.pos.y <= groundY) {
        this.pos.y = groundY;
        this.velY = 0;
        this.airborne = false;
        this.sound.playHoof(true);
      }
    } else {
      this.pos.y = groundY;
    }

    world.resolveCollisions(this.pos, 0.72, this.pos.y, true);

    // Rhythmic hoofbeats
    if (!this.airborne && this.speed > 1.2) {
      const isGallop = this.speed > 10.5;
      this.hoofTimer += dt;
      if (this.hoofTimer >= (isGallop ? 0.22 : 0.36)) {
        this.hoofTimer = 0;
        this.sound.playHoof(isGallop);
      }
    }

    // Leave Tug hoofprints occasionally when riding
    if (this.speed > 2.5) {
      this.trackTimer += dt;
      if (this.trackTimer > 1.3) {
        this.trackTimer = 0;
        world.addDynamicTrack(this.pos.x, this.pos.z, this.yaw, true);
      }
    }

    this._syncModel(elapsed);
  }

  updateUnmounted(dt, elapsed, world, playerPos) {
    if (this.summoned) {
      const toPlayer = new THREE.Vector3(playerPos.x - this.pos.x, 0, playerPos.z - this.pos.z);
      const dist = toPlayer.length();
      if (dist > 3.2) {
        toPlayer.normalize();
        const desiredYaw = Math.atan2(toPlayer.x, toPlayer.z);
        let diff = desiredYaw - this.yaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        this.yaw += diff * Math.min(1, dt * 6);

        const targetSpd = dist > 9 ? 11.8 : 6.2;
        this.speed += (targetSpd - this.speed) * Math.min(1, dt * 5);
        this.pos.x += Math.sin(this.yaw) * this.speed * dt;
        this.pos.z += Math.cos(this.yaw) * this.speed * dt;
        world.resolveCollisions(this.pos, 0.7, this.pos.y, true);

        this.hoofTimer += dt;
        if (this.hoofTimer > 0.28) {
          this.hoofTimer = 0;
          this.sound.playHoof(this.speed > 9);
        }
      } else {
        this.summoned = false;
        this.speed *= 0.8;
      }
    } else {
      this.speed *= Math.max(0, 1 - dt * 6);
    }

    this.pos.y = getTerrainHeight(this.pos.x, this.pos.z);
    this.airborne = false;
    this._syncModel(elapsed);
  }

  _syncModel(elapsed) {
    this.model.root.position.copy(this.pos);
    this.model.root.rotation.y = this.yaw;
    this.model.updateAnimation({
      speed: this.speed,
      airborne: this.airborne,
      time: elapsed
    });
  }
}
