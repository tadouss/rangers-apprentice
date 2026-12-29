import * as THREE from 'three';
import { createWillModel, createTugModel } from './models.js';
import { getTerrainHeight } from './world.js';

function makeNameTag(label) {
  const c = document.createElement('canvas');
  c.width = 320;
  c.height = 68;
  const ctx = c.getContext('2d');
  ctx.fillStyle = 'rgba(10, 18, 12, 0.78)';
  ctx.beginPath();
  ctx.roundRect(14, 12, 292, 44, 22);
  ctx.fill();
  ctx.strokeStyle = 'rgba(156, 232, 168, 0.72)';
  ctx.lineWidth = 2.5;
  ctx.stroke();

  const safeLabel = String(label || 'Partner Ranger').trim().slice(0, 20) || 'Partner Ranger';
  ctx.fillStyle = '#e7f5df';
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(safeLabel, 160, 35);

  const tex = new THREE.CanvasTexture(c);
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false }));
  sp.scale.set(2.1, 0.46, 1);
  sp.position.set(0, 2.28, 0);
  return sp;
}

export function generateRoomCode() {
  const words = ['OAK', 'TUG', 'BOW', 'ASH', 'ELM', 'FOG', 'RGR', 'PIN'];
  const w = words[Math.floor(Math.random() * words.length)];
  const n = Math.floor(2 + Math.random() * 8);
  return `${w}${n}`;
}

export function buildWsUrl(hostInput, roomCode, role) {
  let base = (hostInput || '').trim();
  if (!base) {
    base = window.location.origin;
  }
  if (!/^https?:\/\//i.test(base) && !/^wss?:\/\//i.test(base)) {
    base = 'http://' + base;
  }
  const u = new URL(base);
  const wsProto = u.protocol === 'https:' || u.protocol === 'wss:' ? 'wss:' : 'ws:';
  return `${wsProto}//${u.host}/ws?room=${encodeURIComponent(roomCode.toUpperCase())}&role=${encodeURIComponent(role)}`;
}

/**
 * Manages Singleplayer vs. LAN WebSocket Co-op synchronization and remote partner rendering.
 */
export class CoopManager {
  constructor(scene, textures, callbacks) {
    this.scene = scene;
    this.textures = textures;
    this.callbacks = callbacks;

    this.mode = 'single'; // 'single' | 'coop'
    this.role = null; // 'host' | 'guest' | null
    this.roomCode = '';
    this.hostUrl = '';
    this.lanUrl = '';
    this.ws = null;
    this.connected = false;
    this.peerConnected = false;
    this.localName = 'Will';
    this.partnerName = 'Erag';

    this.syncTimer = 0;

    // Remote partner 3D Ranger + Pony (hidden in Singleplayer)
    this.partnerRanger = createWillModel(textures);
    this.partnerPony = createTugModel(textures);
    this.partnerTag = makeNameTag(this.partnerName);
    this.partnerRanger.root.add(this.partnerTag);
    this.partnerRanger.root.visible = false;
    this.partnerPony.root.visible = false;
    this.scene.add(this.partnerRanger.root, this.partnerPony.root);

    this.remoteState = {
      pos: new THREE.Vector3(),
      targetPos: new THREE.Vector3(),
      yaw: 0,
      targetYaw: 0,
      speed: 0,
      crouched: false,
      hoodUp: true,
      mounted: false,
      weapon: 'bow',
      aiming: false,
      drawAmount: 0,
      aimPitch: 0,
      targetAimPitch: 0,
      cloakBlend: 0,
      inBush: false,
      sprinting: false,
      alive: true,
      ponyPos: new THREE.Vector3(),
      targetPonyPos: new THREE.Vector3(),
      ponyYaw: 0,
      targetPonyYaw: 0,
      ponySpeed: 0,
      ponyAirborne: false,
      hasData: false
    };

    this._envTint = new THREE.Color(0x4b5c49);
  }

  async fetchLanInfo() {
    try {
      const resp = await fetch('./api/lan-info', { cache: 'no-store' });
      if (!resp.ok) return '';
      const data = await resp.json();
      if (data && data.lanUrl) {
        this.lanUrl = data.lanUrl;
        return data.lanUrl;
      }
    } catch (_) {}
    return '';
  }

  getShareBaseUrl() {
    if (this.lanUrl) return this.lanUrl;
    return window.location.origin;
  }

  setLocalName(name) {
    const clean = String(name || '').trim().slice(0, 20) || 'Will';
    this.localName = clean;
    if (this.connected) {
      this.send({ type: 'player_profile', name: this.localName });
    }
  }

  getPartnerName() {
    return this.partnerName || 'Partner Ranger';
  }

  updatePartnerName(name) {
    const clean = String(name || '').trim().slice(0, 20);
    if (!clean || clean === this.partnerName) return;
    this.partnerName = clean;
    if (this.partnerTag) {
      this.partnerRanger.root.remove(this.partnerTag);
      if (this.partnerTag.material?.map) this.partnerTag.material.map.dispose();
      if (this.partnerTag.material) this.partnerTag.material.dispose();
    }
    this.partnerTag = makeNameTag(this.partnerName);
    this.partnerRanger.root.add(this.partnerTag);
    this.callbacks.onPartnerNameChange?.(this.partnerName);
  }

  isCoop() {
    return this.mode === 'coop';
  }

  isHost() {
    return this.mode === 'coop' && this.role === 'host';
  }

  isGuest() {
    return this.mode === 'coop' && this.role === 'guest';
  }

  disconnect() {
    if (this.ws) {
      try {
        this.ws.onclose = null;
        this.ws.onerror = null;
        this.ws.onmessage = null;
        this.ws.close();
      } catch (_) {}
      this.ws = null;
    }
    this.mode = 'single';
    this.role = null;
    this.roomCode = '';
    this.connected = false;
    this.peerConnected = false;
    this.remoteState.hasData = false;
    this.partnerRanger.root.visible = false;
    this.partnerPony.root.visible = false;
  }

  connect({ role, roomCode, hostUrl }) {
    this.disconnect();
    this.mode = 'coop';
    this.role = role;
    this.roomCode = roomCode.trim().toUpperCase();
    this.hostUrl = (hostUrl || '').trim();

    let wsUrl;
    try {
      wsUrl = buildWsUrl(this.hostUrl, this.roomCode, this.role);
    } catch (_) {
      this.callbacks.onStatus?.('Invalid Host URL format.', true);
      this.disconnect();
      return;
    }

    this.callbacks.onStatus?.(`Connecting to ${wsUrl}...`, false);

    try {
      const ws = new WebSocket(wsUrl);
      this.ws = ws;

      ws.onopen = () => {
        this.connected = true;
      };

      ws.onmessage = (ev) => {
        let msg;
        try {
          msg = JSON.parse(ev.data);
        } catch {
          return;
        }
        this._handleMessage(msg);
      };

      ws.onerror = () => {
        this.callbacks.onStatus?.(
          'Could not connect to LAN Co-op server. Make sure the LAN server is running on port 8080 and both devices share the same Wi-Fi.',
          true
        );
      };

      ws.onclose = () => {
        const wasConnected = this.connected;
        this.connected = false;
        this.peerConnected = false;
        this.partnerRanger.root.visible = false;
        this.partnerPony.root.visible = false;
        if (wasConnected) {
          this.callbacks.onDisconnect?.();
        }
      };
    } catch (_) {
      this.callbacks.onStatus?.('WebSocket connection blocked or unavailable.', true);
      this.disconnect();
    }
  }

  send(payload) {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(payload));
    }
  }

  _handleMessage(msg) {
    switch (msg.type) {
      case 'room_ready':
        this.connected = true;
        this.send({ type: 'player_profile', name: this.localName });
        this.callbacks.onRoomReady?.(msg.room, msg.role);
        break;
      case 'peer_joined':
        this.peerConnected = true;
        this.partnerRanger.root.visible = true;
        this.partnerPony.root.visible = true;
        this.send({ type: 'player_profile', name: this.localName });
        this.callbacks.onPeerJoined?.();
        break;
      case 'player_profile':
        if (msg.name) this.updatePartnerName(msg.name);
        break;
      case 'peer_left':
        this.peerConnected = false;
        this.remoteState.hasData = false;
        this.partnerRanger.root.visible = false;
        this.partnerPony.root.visible = false;
        this.callbacks.onPeerLeft?.();
        break;
      case 'error':
        this.callbacks.onStatus?.(msg.message || 'Co-op room error', true);
        break;
      case 'start_mission':
        this.callbacks.onRemoteStartMission?.(msg.missionIndex, msg.mapId || null);
        break;
      case 'mission_end':
        this.callbacks.onRemoteMissionEnd?.(msg);
        break;
      case 'peer_state':
        if (msg.playerName) this.updatePartnerName(msg.playerName);
        this._ingestPartnerData(msg.player, msg.pony);
        break;
      case 'world_sync':
        if (msg.hostName) this.updatePartnerName(msg.hostName);
        this._ingestPartnerData(msg.hostPlayer, msg.hostTug);
        this.callbacks.onWorldSync?.(msg);
        break;
      case 'weapon_fire':
        if (msg.weapon === 'arrow') {
          this.partnerRanger.triggerBowRelease();
        }
        this.callbacks.onRemoteWeaponFire?.(msg);
        break;
      case 'coop_interact':
        this.callbacks.onRemoteInteract?.(msg);
        break;
      case 'coop_hit':
        this.callbacks.onRemoteHitFeedback?.(msg);
        break;
    }
  }

  _ingestPartnerData(p, h) {
    if (!p) return;
    const r = this.remoteState;
    r.targetPos.set(p.x, p.y, p.z);
    r.targetYaw = p.yaw || 0;
    r.speed = p.speed || 0;
    r.crouched = Boolean(p.crouched);
    r.hoodUp = p.hoodUp !== false;
    r.mounted = Boolean(p.mounted);
    r.weapon = p.weapon || 'bow';
    r.aiming = Boolean(p.aiming);
    r.drawAmount = p.drawAmount || 0;
    r.targetAimPitch = typeof p.aimPitch === 'number' ? p.aimPitch : 0;
    r.cloakBlend = p.cloakBlend || 0;
    r.inBush = Boolean(p.inBush);
    r.sprinting = Boolean(p.sprinting);
    r.alive = p.alive !== false;

    if (h) {
      r.targetPonyPos.set(h.x, h.y, h.z);
      r.targetPonyYaw = h.yaw || 0;
      r.ponySpeed = h.speed || 0;
      r.ponyAirborne = Boolean(h.airborne);
    }

    if (!r.hasData) {
      r.pos.copy(r.targetPos);
      r.yaw = r.targetYaw;
      r.ponyPos.copy(r.targetPonyPos);
      r.ponyYaw = r.targetPonyYaw;
      r.hasData = true;
    }
  }

  /**
   * Returns Partner Ranger's live state for Host AI dual-player detection.
   */
  getPartnerPlayerState() {
    if (!this.peerConnected || !this.remoteState.hasData) return null;
    const r = this.remoteState;
    return {
      pos: r.pos,
      crouched: r.crouched,
      mounted: r.mounted,
      speed: r.speed,
      sprinting: r.sprinting,
      inBush: r.inBush,
      alive: r.alive
    };
  }

  updatePartnerVisuals(dt, elapsed) {
    if (!this.peerConnected || !this.remoteState.hasData) {
      this.partnerRanger.root.visible = false;
      this.partnerPony.root.visible = false;
      return;
    }

    this.partnerRanger.root.visible = true;
    this.partnerPony.root.visible = true;

    const r = this.remoteState;
    const smooth = Math.min(1, dt * 14);
    r.pos.lerp(r.targetPos, smooth);
    r.ponyPos.lerp(r.targetPonyPos, smooth);

    let dYaw = r.targetYaw - r.yaw;
    while (dYaw > Math.PI) dYaw -= Math.PI * 2;
    while (dYaw < -Math.PI) dYaw += Math.PI * 2;
    r.yaw += dYaw * smooth;

    let dPYaw = r.targetPonyYaw - r.ponyYaw;
    while (dPYaw > Math.PI) dPYaw -= Math.PI * 2;
    while (dPYaw < -Math.PI) dPYaw += Math.PI * 2;
    r.ponyYaw += dPYaw * smooth;

    this.partnerPony.root.position.set(
      r.ponyPos.x,
      r.ponyAirborne ? r.ponyPos.y : getTerrainHeight(r.ponyPos.x, r.ponyPos.z),
      r.ponyPos.z
    );
    this.partnerPony.root.rotation.y = r.ponyYaw;
    this.partnerPony.updateAnimation({
      speed: r.ponySpeed,
      airborne: r.ponyAirborne,
      time: elapsed
    });

    if (r.mounted) {
      const seat = new THREE.Vector3();
      this.partnerPony.seatAnchor.getWorldPosition(seat);
      this.partnerRanger.root.position.set(seat.x, seat.y - 0.52, seat.z);
    } else {
      this.partnerRanger.root.position.copy(r.pos);
    }
    this.partnerRanger.root.rotation.y = r.yaw;

    r.aimPitch += (r.targetAimPitch - r.aimPitch) * smooth;

    this.partnerRanger.setHoodUp(r.hoodUp);
    this.partnerRanger.setCloakCamouflage(r.cloakBlend, this._envTint, dt);
    this.partnerRanger.updateAnimation({
      dt,
      speed: r.speed,
      crouched: r.crouched,
      mounted: r.mounted,
      weapon: r.weapon,
      aiming: r.aiming,
      drawAmount: r.drawAmount,
      aimPitch: r.aimPitch,
      time: elapsed
    });
  }
}
