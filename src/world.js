import * as THREE from 'three';
import { createDeerModel } from './models.js';

function flatMat(color, extra = {}) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness: 0.9,
    metalness: 0.03,
    flatShading: true,
    ...extra
  });
}

/**
 * Properly disposes geometries & non-shared materials when tearing down maps, enemies, or projectiles.
 * Never disposes shared procedural CanvasTextures from textures.js!
 */
export function disposeObject3D(root, keepTextures = null) {
  if (!root) return;
  const shared = keepTextures ? new Set(Object.values(keepTextures)) : null;
  root.traverse((node) => {
    if (node.geometry && typeof node.geometry.dispose === 'function') {
      node.geometry.dispose();
    }
    if (node.material) {
      const mats = Array.isArray(node.material) ? node.material : [node.material];
      for (const m of mats) {
        if (m.map && (!shared || !shared.has(m.map)) && typeof m.map.dispose === 'function') {
          m.map.dispose();
        }
        if (typeof m.dispose === 'function') m.dispose();
      }
    }
    if (typeof node.dispose === 'function') {
      node.dispose();
    }
  });
}

function createInstancedBatch(geometry, material, matrices, { colors = null, castShadow = false, receiveShadow = false } = {}) {
  if (!matrices || matrices.length === 0) {
    geometry.dispose();
    return null;
  }
  const mesh = new THREE.InstancedMesh(geometry, material, matrices.length);
  for (let i = 0; i < matrices.length; i++) {
    mesh.setMatrixAt(i, matrices[i]);
    if (colors && colors[i]) {
      mesh.setColorAt(i, colors[i]);
    }
  }
  mesh.instanceMatrix.needsUpdate = true;
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  mesh.castShadow = castShadow;
  mesh.receiveShadow = receiveShadow;
  mesh.computeBoundingSphere();
  return mesh;
}

function seededRand(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export const MAP_REGISTRY = {
  forest: {
    id: 'forest',
    seed: 8412,
    defaultTimeOfDay: 0.27,
    terrain: { low: 0x627c55, mid: 0x829c6e, high: 0x9cb07c, textureKey: 'ground', roughness: 0.95, heightScale: 5.5, trailColor: 0x6d583e },
    lighting: {
      skyNight: 0x0c1622,
      skyDay: 0x95b3a7,
      skyDusk: 0xc97b58,
      hemiSky: 0xd9e8d2,
      hemiGround: 0x2b3c28,
      sunDay: 0xfff0cc,
      sunDusk: 0xffb370,
      sunNight: 0x90b6e8,
      baseFog: 0.011,
      hemiBase: 0.48,
      particleKind: 'leaves',
      particleDay: 0xd9e8b8,
      particleNight: 0xbef574,
      particleSizeDay: 0.38,
      particleSizeNight: 0.55
    },
    jumpLogStyle: 'forest',
    allowsWildlife: true,
    allowsForestFlora: true,
    allowsWinterPines: false,
    allowsForestClues: true
  },
  castle: {
    id: 'castle',
    seed: 5201,
    defaultTimeOfDay: 0.36,
    terrain: { low: 0x525250, mid: 0x6b6a66, high: 0x7a766e, textureKey: 'cobble', roughness: 0.93, heightScale: 5.5, trailColor: 0x615d56 },
    lighting: {
      skyNight: 0x101520,
      skyDay: 0xb4bfbe,
      skyDusk: 0xd68554,
      hemiSky: 0xf4e4c8,
      hemiGround: 0x3c3832,
      sunDay: 0xffe8bc,
      sunDusk: 0xffa65c,
      sunNight: 0x98b2d8,
      baseFog: 0.0095,
      hemiBase: 0.54,
      particleKind: 'embers',
      particleDay: 0xe6d2ab,
      particleNight: 0xffa652,
      particleSizeDay: 0.26,
      particleSizeNight: 0.42
    },
    jumpLogStyle: 'stone',
    allowsWildlife: false,
    allowsForestFlora: false,
    allowsWinterPines: false,
    allowsForestClues: false
  },
  wargal: {
    id: 'wargal',
    seed: 7319,
    defaultTimeOfDay: 0.46,
    terrain: { low: 0x4d463c, mid: 0x625a4d, high: 0x747068, textureKey: 'canyon', roughness: 0.96, heightScale: 10.0, trailColor: 0x6b604e },
    lighting: {
      skyNight: 0x12141a,
      skyDay: 0xa8aa9c,
      skyDusk: 0xc87e52,
      hemiSky: 0xdad4c0,
      hemiGround: 0x3f382e,
      sunDay: 0xf7e2ba,
      sunDusk: 0xff9f58,
      sunNight: 0x8ea2be,
      baseFog: 0.0155,
      hemiBase: 0.48,
      particleKind: 'dust',
      particleDay: 0xc9bfa8,
      particleNight: 0x9aa4ad,
      particleSizeDay: 0.34,
      particleSizeNight: 0.38
    },
    jumpLogStyle: 'canyon',
    allowsWildlife: false,
    allowsForestFlora: false,
    allowsWinterPines: false,
    allowsForestClues: false
  },
  skandia: {
    id: 'skandia',
    seed: 9104,
    defaultTimeOfDay: 0.38,
    terrain: { low: 0xb6cad9, mid: 0xd7e4ee, high: 0xeef5fa, textureKey: 'snow', roughness: 0.85, heightScale: 5.5, trailColor: 0x99aec0 },
    lighting: {
      skyNight: 0x0e1d30,
      skyDay: 0xb9d2e6,
      skyDusk: 0x8ca4be,
      hemiSky: 0xdff0ff,
      hemiGround: 0x2c3f52,
      sunDay: 0xdceeff,
      sunDusk: 0xb8cceb,
      sunNight: 0x78a4d8,
      baseFog: 0.0105,
      hemiBase: 0.64,
      particleKind: 'snow',
      particleDay: 0xf2f8ff,
      particleNight: 0xdceeff,
      particleSizeDay: 0.52,
      particleSizeNight: 0.52
    },
    jumpLogStyle: 'snow',
    allowsWildlife: false,
    allowsForestFlora: false,
    allowsWinterPines: true,
    allowsForestClues: false
  },
  outpost: {
    id: 'outpost',
    seed: 6428,
    defaultTimeOfDay: 0.32,
    terrain: { low: 0x564e3e, mid: 0x6a604c, high: 0x7c725e, textureKey: 'frontier', roughness: 0.94, heightScale: 5.5, trailColor: 0x7c6a50 },
    lighting: {
      skyNight: 0x101824,
      skyDay: 0xa4b8c4,
      skyDusk: 0xd18252,
      hemiSky: 0xeae2ce,
      hemiGround: 0x423a2c,
      sunDay: 0xffecc2,
      sunDusk: 0xffa860,
      sunNight: 0x8eb0d8,
      baseFog: 0.01,
      hemiBase: 0.52,
      particleKind: 'embers',
      particleDay: 0xd8cdb8,
      particleNight: 0xffaa56,
      particleSizeDay: 0.28,
      particleSizeNight: 0.42
    },
    jumpLogStyle: 'frontier',
    allowsWildlife: false,
    allowsForestFlora: false,
    allowsWinterPines: false,
    allowsForestClues: false
  }
};

export const MAP_CATALOG = [
  {
    id: 'forest',
    name: 'Redmont Forest',
    subtitle: 'Dense Pines & Mossy Ruins',
    description:
      'Misty Araluen woodlands with thick pine brush, ferns, mossy stone arches, dirt trails, a raided border hamlet, and woodland campfires.',
    recommendedMissions: [1, 2, 3, 16, 19, 23, 27],
    accent: '#82c87e'
  },
  {
    id: 'castle',
    name: 'Castle Redmont',
    subtitle: 'Stone Fortress & Courtyards',
    description:
      'High stone curtain walls, battlements, torch-lit inner courtyards, raised wooden walkways, and corner lookout towers. Blend your cloak into dark stone alcoves.',
    recommendedMissions: [5, 11, 12, 14, 18, 20, 24, 28],
    accent: '#b4bcc8'
  },
  {
    id: 'wargal',
    name: 'Wargal Pass',
    subtitle: 'Rocky Canyon & Ancient Ruins',
    description:
      'Steep canyon cliff walls, broken stone arches, loose rocky scree, and thick mountain pass mist with narrow ambush choke points.',
    recommendedMissions: [6, 7, 10, 15, 21, 25],
    accent: '#d4b582'
  },
  {
    id: 'skandia',
    name: 'Skandian Coast',
    subtitle: 'Snowy Outpost & Fjord Docks',
    description:
      'Frosted snow-covered winter pines, timber coastal docks, icy fjord waters, and crisp footprints pressed naturally into fresh snow.',
    recommendedMissions: [8, 9, 13, 17, 22, 26],
    accent: '#9ad8f0'
  },
  {
    id: 'outpost',
    name: "Baron's Outpost",
    subtitle: 'Frontier Stockade & Keep',
    description:
      'Baron Arald’s distinct frontier fortification—timber-and-stone stockade walls, corner bastion watchtowers, royal blue dispatch banners, stables, and supply redoubts.',
    recommendedMissions: [4, 5, 11, 23],
    accent: '#74c4f5'
  }
];

// Key landmark centers (consistent navigable layout across all 4 maps so all 12 missions & Tug physics work cleanly!)
export const LANDMARKS = {
  village: new THREE.Vector3(-42, 0, 40),
  ruins: new THREE.Vector3(-8, 0, 10),
  camp: new THREE.Vector3(42, 0, -38),
  tugSpawn: new THREE.Vector3(-33, 0, 39),
  lootChest: new THREE.Vector3(45, 0, -42)
};

export const RAID_TRAIL_POINTS = [
  new THREE.Vector3(-40, 0, 38),
  new THREE.Vector3(-30, 0, 29),
  new THREE.Vector3(-19, 0, 20),
  new THREE.Vector3(-8, 0, 10),
  new THREE.Vector3(4, 0, 1),
  new THREE.Vector3(16, 0, -8),
  new THREE.Vector3(27, 0, -19),
  new THREE.Vector3(36, 0, -31)
];

let ACTIVE_MAP_ID = 'forest';

const MAP_ID_ALIASES = {
  forest: 'forest',
  'redmont-forest': 'forest',
  redmont_forest: 'forest',
  castle: 'castle',
  'castle-redmont': 'castle',
  castle_redmont: 'castle',
  wargal: 'wargal',
  'wargal-pass': 'wargal',
  wargal_pass: 'wargal',
  skandia: 'skandia',
  'skandian-coast': 'skandia',
  skandian_coast: 'skandia',
  outpost: 'outpost',
  baron: 'outpost',
  'baron-outpost': 'outpost',
  'barons-outpost': 'outpost',
  barons_outpost: 'outpost'
};

export function normalizeMapId(mapId) {
  if (typeof mapId !== 'string') return 'forest';
  const key = mapId.trim().toLowerCase();
  if (MAP_ID_ALIASES[key]) return MAP_ID_ALIASES[key];
  return MAP_CATALOG.some((m) => m.id === key) ? key : 'forest';
}

export function setActiveMapId(mapId) {
  ACTIVE_MAP_ID = normalizeMapId(mapId);
}

export function getActiveMapId() {
  return ACTIVE_MAP_ID;
}

/**
 * Map-aware continuous terrain heightmap (flattened gently along main play hubs so all 12 missions & Tug run cleanly).
 */
export function getTerrainHeight(x, z) {
  let h;
  if (ACTIVE_MAP_ID === 'castle') {
    // Broad level stone fortress plateau with gentle outer moat/hillside rise
    const r = Math.hypot(x, z);
    h = 0.8 + Math.sin(x * 0.03) * Math.cos(z * 0.03) * 0.35 + (r > 60 ? (r - 60) * 0.14 : 0);
  } else if (ACTIVE_MAP_ID === 'wargal') {
    // Steep canyon walls rising sharply away from the diagonal pass corridor (x + z ≈ 0)
    const corridorDist = Math.abs(x + z) / 1.414;
    const cliffLift = corridorDist > 20 ? Math.min(11, Math.pow((corridorDist - 20) * 0.28, 1.5)) : 0;
    h =
      0.7 +
      Math.sin(x * 0.05) * Math.cos(z * 0.045) * 1.45 +
      Math.cos(x * 0.11 - z * 0.09) * 0.45 +
      cliffLift;
  } else if (ACTIVE_MAP_ID === 'skandia') {
    // Snowy coastal ridge sloping gently down toward the northern/eastern icy fjord
    const coastFactor = Math.max(0, Math.min(1, (x - z - 35) / 50));
    h =
      1.6 * (1 - coastFactor * 0.72) +
      Math.sin(x * 0.04) * Math.cos(z * 0.038) * 1.4 +
      Math.sin(x * 0.08 + z * 0.06) * 0.45;
  } else if (ACTIVE_MAP_ID === 'outpost') {
    // Baron's Outpost: rolling border highlands with clear flat dispatch road and fortified plateau
    h =
      1.0 +
      Math.sin(x * 0.032) * Math.cos(z * 0.032) * 1.15 +
      Math.sin(x * 0.075 - z * 0.065) * 0.35;
  } else {
    // Classic Redmont Forest rolling hills
    h =
      Math.sin(x * 0.038) * Math.cos(z * 0.035) * 2.1 +
      Math.sin(x * 0.09 + z * 0.07) * 0.55 +
      Math.cos(x * 0.022 - z * 0.025) * 1.1;
  }

  // Gently flatten key landmark zones for clean building/prop grounding
  const flats = [
    { x: LANDMARKS.village.x, z: LANDMARKS.village.z, r: 16, base: ACTIVE_MAP_ID === 'castle' ? 0.8 : 0.6 },
    { x: LANDMARKS.ruins.x, z: LANDMARKS.ruins.z, r: 14, base: ACTIVE_MAP_ID === 'castle' ? 0.8 : 0.5 },
    { x: LANDMARKS.camp.x, z: LANDMARKS.camp.z, r: 18, base: ACTIVE_MAP_ID === 'castle' ? 1.1 : 1.4 }
  ];

  for (const f of flats) {
    const d = Math.hypot(x - f.x, z - f.z);
    if (d < f.r * 1.6) {
      const t = Math.max(0, Math.min(1, (d - f.r * 0.55) / (f.r * 1.05)));
      const smooth = t * t * (3 - 2 * t);
      h = f.base * (1 - smooth) + h * smooth;
    }
  }
  return h;
}

export class ForestWorld {
  constructor(scene, textures) {
    this.scene = scene;
    this.textures = textures;
    this.mapId = 'forest';
    this.rand = seededRand(8412);

    this.colliders = [];
    this.jumpLogs = [];
    this.stealthBushes = [];
    this.arrowRefills = [];
    this.worldSolidMeshes = [];

    // Tracking system
    this.trackEntries = [];
    this.dynamicTrackPool = [];
    this.senseActive = false;
    this.senseBlend = 0;

    // Atmosphere & lighting
    this.timeOfDay = 0.27;
    this.daySpeed = 0.0052;
    this.fogBoost = 0;
    this.windBoost = 0;
    this.weather = 'clear';
    this.lightningTimer = 4.5;
    this.lightningFlash = 0;
    this.windDir = new THREE.Vector2(0.85, 0.52).normalize();
    this.windStrength = 2.4;
    this.windTimer = 0;

    this.campfires = [];
    this.deerList = [];
    this.qualityLevel = 'high';
    this.onBeforeMapUnmount = null;

    // Strictly isolated per-map scene containers (100% unmounted & disposed on map switch)
    this.lightingGroup = new THREE.Group();
    this.envGroup = new THREE.Group();
    this.tracksGroup = new THREE.Group();
    this.atmosphereGroup = new THREE.Group();
    this.missionGroup = new THREE.Group();
    this.scene.add(this.lightingGroup, this.envGroup, this.tracksGroup, this.atmosphereGroup, this.missionGroup);

    this.missionTracks = [];
    this.missionLogs = [];
    this.missionColliders = [];
    this.missionTraps = [];
    this.missionShootTargets = [];
    this.missionCampfires = [];
    this.missionArrowRefills = [];
    this.warningBeacon = null;
    this.lookoutBridge = null;
    this.burningBridge = null;
    this.rockslideState = null;
    this.floatingCrates = [];
    this.smokePuffs = [];
    this.windParticles = null;
    this.windParticlesMat = null;
    this.rainLines = null;
    this.hemiLight = null;
    this.sunLight = null;
    this.sunOrb = null;
    this.moonOrb = null;
    this.stars = null;
    this.starMat = null;

    this.loadMap('forest');
  }

  _disposeGroupChildren(group) {
    while (group.children.length > 0) {
      const child = group.children[0];
      group.remove(child);
      disposeObject3D(child, this.textures);
    }
  }

  /**
   * Unmounts & destroys 100% of meshes, lights, fog, snow/particles, tracks, torches,
   * colliders, pickups, mission triggers, and external entities from the previous map.
   */
  unmountCurrentMap() {
    if (typeof this.onBeforeMapUnmount === 'function') {
      try {
        this.onBeforeMapUnmount(this.mapId);
      } catch (_) {}
    }

    this.clearMissionProps();
    if (this.sunLight && this.sunLight.shadow && this.sunLight.shadow.map) {
      this.sunLight.shadow.map.dispose();
      this.sunLight.shadow.map = null;
    }
    this._disposeGroupChildren(this.lightingGroup);
    this._disposeGroupChildren(this.envGroup);
    this._disposeGroupChildren(this.tracksGroup);
    this._disposeGroupChildren(this.atmosphereGroup);

    this.scene.fog = null;
    this.colliders = [];
    this.jumpLogs = [];
    this.stealthBushes = [];
    this.arrowRefills = [];
    this.worldSolidMeshes = [];
    this.campfires = [];
    this.deerList = [];
    this.trackEntries = [];
    this.dynamicTrackPool = [];
    this.lootChest = null;
    this.terrainMesh = null;
    this.windParticles = null;
    this.windParticlesMat = null;
    this.rainLines = null;
    this.hemiLight = null;
    this.sunLight = null;
    this.sunOrb = null;
    this.moonOrb = null;
    this.stars = null;
    this.starMat = null;
  }

  _setupLighting(spec = MAP_REGISTRY[this.mapId]) {
    const lt = spec.lighting;
    this.scene.background = new THREE.Color(lt.skyDay);
    this.scene.fog = new THREE.FogExp2(lt.skyDay, lt.baseFog);

    this.hemiLight = new THREE.HemisphereLight(lt.hemiSky, lt.hemiGround, lt.hemiBase + 0.28);
    this.lightingGroup.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(lt.sunDay, 1.55);
    this.sunLight.castShadow = this.qualityLevel !== 'low';
    const shadowSz = this.qualityLevel === 'medium' ? 1024 : 2048;
    this.sunLight.shadow.mapSize.set(shadowSz, shadowSz);
    this.sunLight.shadow.camera.near = 5;
    this.sunLight.shadow.camera.far = 210;
    const d = 88;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.bias = -0.0006;
    this.lightingGroup.add(this.sunLight);
    this.lightingGroup.add(this.sunLight.target);

    this.sunOrb = new THREE.Mesh(
      new THREE.SphereGeometry(5.5, 10, 10),
      new THREE.MeshBasicMaterial({ color: lt.sunDay, fog: false })
    );
    this.moonOrb = new THREE.Mesh(
      new THREE.SphereGeometry(4.2, 10, 10),
      new THREE.MeshBasicMaterial({ color: 0xd6e6ff, fog: false })
    );
    this.lightingGroup.add(this.sunOrb, this.moonOrb);

    const starGeo = new THREE.BufferGeometry();
    const starPos = [];
    for (let i = 0; i < 360; i++) {
      const theta = this.rand() * Math.PI * 2;
      const phi = this.rand() * Math.PI * 0.44;
      const r = 165;
      starPos.push(
        r * Math.sin(phi) * Math.cos(theta),
        r * Math.cos(phi) + 12,
        r * Math.sin(phi) * Math.sin(theta)
      );
    }
    starGeo.setAttribute('position', new THREE.Float32BufferAttribute(starPos, 3));
    this.starMat = new THREE.PointsMaterial({
      color: 0xeaf2ff,
      size: 1.3,
      transparent: true,
      opacity: 0,
      fog: false
    });
    this.stars = new THREE.Points(starGeo, this.starMat);
    this.lightingGroup.add(this.stars);
  }

  /**
   * Unmounts 100% of the previous map and builds the selected map via its dedicated per-biome builder.
   */
  loadMap(mapId) {
    this.unmountCurrentMap();

    setActiveMapId(mapId);
    this.mapId = getActiveMapId();
    const spec = MAP_REGISTRY[this.mapId];
    if (!spec) {
      throw new Error(`Unknown mapId "${mapId}" — no biome builder registered`);
    }

    this.lightingGroup.userData.mapId = this.mapId;
    this.envGroup.userData.mapId = this.mapId;
    this.tracksGroup.userData.mapId = this.mapId;
    this.atmosphereGroup.userData.mapId = this.mapId;
    this.missionGroup.userData.mapId = this.mapId;

    this.timeOfDay = spec.defaultTimeOfDay;
    this.fogBoost = 0;
    this.windBoost = 0;
    this.weather = 'clear';
    this.rand = seededRand(spec.seed);

    this._setupLighting(spec);
    this._buildTerrain(spec);
    this._buildTrailRibbon(spec);

    const biomeBuilders = {
      forest: () => this._buildForestMap(),
      castle: () => this._buildCastleRedmontMap(),
      wargal: () => this._buildWargalPassMap(),
      skandia: () => this._buildSkandianCoastMap(),
      outpost: () => this._buildBaronsOutpostMap()
    };
    biomeBuilders[this.mapId]();

    this._buildFallenLogs(spec);
    this._buildTrackingTrail(spec);
    if (spec.allowsWildlife && this.mapId === 'forest') {
      this._buildWildlife();
    }
    this._buildAmbientParticles(spec);
    this._buildRainSystem();
    this.setQualityMode(this.qualityLevel || 'high');
  }

  _buildTerrain(spec = MAP_REGISTRY[this.mapId] || MAP_REGISTRY.forest) {
    const size = 210;
    const segs = 110;
    const geo = new THREE.PlaneGeometry(size, size, segs, segs);
    geo.rotateX(-Math.PI / 2);

    const pos = geo.attributes.position;
    const colors = [];
    const tmp = new THREE.Color();

    const tp = spec.terrain;
    const cLow = new THREE.Color(tp.low);
    const cMid = new THREE.Color(tp.mid);
    const cHigh = new THREE.Color(tp.high);
    const mapTex = this.textures[tp.textureKey] || this.textures.ground;

    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const y = getTerrainHeight(x, z);
      pos.setY(i, y);

      const t = Math.max(0, Math.min(1, (y + 2.0) / tp.heightScale));
      if (t < 0.5) tmp.copy(cLow).lerp(cMid, t * 2);
      else tmp.copy(cMid).lerp(cHigh, (t - 0.5) * 2);
      colors.push(tmp.r, tmp.g, tmp.b);
    }
    geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    geo.computeVertexNormals();

    const mat = new THREE.MeshStandardMaterial({
      map: mapTex,
      vertexColors: true,
      roughness: tp.roughness,
      metalness: 0.0,
      flatShading: false
    });

    this.terrainMesh = new THREE.Mesh(geo, mat);
    this.terrainMesh.receiveShadow = true;
    this.envGroup.add(this.terrainMesh);
    this.worldSolidMeshes.push(this.terrainMesh);
  }

  _buildTrailRibbon(spec = MAP_REGISTRY[this.mapId] || MAP_REGISTRY.forest) {
    const curve = new THREE.CatmullRomCurve3(
      RAID_TRAIL_POINTS.map((p) => new THREE.Vector3(p.x, getTerrainHeight(p.x, p.z) + 0.06, p.z))
    );
    this.raidCurve = curve;

    const pathMat = new THREE.MeshStandardMaterial({
      color: spec.terrain.trailColor,
      roughness: 0.94,
      metalness: 0.0,
      polygonOffset: true,
      polygonOffsetFactor: -1
    });
    const samples = 95;
    const dummy = new THREE.Object3D();
    const mats = [];
    for (let i = 0; i < samples; i++) {
      const pt = curve.getPoint(i / samples);
      const next = curve.getPoint(Math.min(1, (i + 1) / samples));
      const ang = Math.atan2(next.x - pt.x, next.z - pt.z);
      dummy.position.set(pt.x, getTerrainHeight(pt.x, pt.z) + 0.02, pt.z);
      dummy.rotation.set(0, ang, 0);
      dummy.scale.set(1, 1, 1.35);
      dummy.updateMatrix();
      mats.push(dummy.matrix.clone());
    }
    const trailInst = createInstancedBatch(new THREE.CylinderGeometry(2.15, 2.4, 0.09, 10), pathMat, mats, {
      receiveShadow: true
    });
    if (trailInst) this.envGroup.add(trailInst);
  }

  // =========================================================================
  // MAP 1: REDMONT FOREST
  // =========================================================================
  _buildForestMap() {
    if (this.mapId !== 'forest') return;
    this._buildRaidedVillage();
    this._buildMossyRuins();
    this._buildBanditCamp();
    this._buildForestPinesAndFerns(175, 72);
  }

  // =========================================================================
  // MAP 2: CASTLE REDMONT (STONE FORTRESS)
  // =========================================================================
  _buildCastleRedmontMap() {
    if (this.mapId !== 'castle') return;
    const stoneMat = new THREE.MeshStandardMaterial({
      map: this.textures.stone,
      roughness: 0.92,
      flatShading: true
    });
    const darkStoneMat = flatMat(0x45494e);
    const woodMat = flatMat(0x5c422a);
    const bannerMat = flatMat(0x2b4a33);

    const addStoneWall = (x, z, w, h, d, yaw = 0, isCoverAlcove = false) => {
      const y = getTerrainHeight(x, z);
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), stoneMat);
      mesh.position.set(x, y + h * 0.5 - 0.1, z);
      mesh.rotation.y = yaw;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      this.envGroup.add(mesh);
      this.worldSolidMeshes.push(mesh);
      // Tight segmented colliders along wall span so thin walls NEVER create invisible side blockers!
      const halfSpan = Math.max(0, (w - d) * 0.32);
      const tightR = Math.max(0.9, d * 0.62);
      const cos = Math.cos(yaw);
      const sin = Math.sin(yaw);
      this.colliders.push({ x: x - cos * halfSpan, z: z + sin * halfSpan, r: tightR, height: h, kind: 'ruin' });
      this.colliders.push({ x: x + cos * halfSpan, z: z - sin * halfSpan, r: tightR, height: h, kind: 'ruin' });
      if (isCoverAlcove) {
        this.stealthBushes.push({ x: x + Math.sin(yaw) * 1.4, z: z + Math.cos(yaw) * 1.4, r: 2.3 });
      }
    };

    // High Perimeter Stone Fortress Curtain Walls, Battlements & Corner Lookout Towers (instanced)
    const ringR = 76;
    const segs = 22;
    const dummy = new THREE.Object3D();
    const wallMats = [];
    const walkMats = [];
    const merlonMats = [];
    const towerMats = [];
    const towerCapMats = [];

    for (let i = 0; i < segs; i++) {
      const a = (i / segs) * Math.PI * 2;
      const wx = Math.cos(a) * ringR;
      const wz = Math.sin(a) * ringR;
      const wy = getTerrainHeight(wx, wz);
      const yaw = -a + Math.PI / 2;

      dummy.position.set(wx, wy + 4.5, wz);
      dummy.rotation.set(0, yaw, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      wallMats.push(dummy.matrix.clone());

      // Battlement crenellations along curtain wall top
      const txDir = Math.cos(yaw);
      const tzDir = -Math.sin(yaw);
      for (let m = -3; m <= 3; m++) {
        const off = m * 3.1;
        dummy.position.set(wx + txDir * off, wy + 9.75, wz + tzDir * off);
        dummy.rotation.set(0, yaw, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        merlonMats.push(dummy.matrix.clone());
      }

      dummy.position.set(wx * 0.955, wy + 7.2, wz * 0.955);
      dummy.rotation.set(0, yaw, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      walkMats.push(dummy.matrix.clone());

      if (i % 4 === 0) {
        const tx = Math.cos(a) * (ringR - 1);
        const tz = Math.sin(a) * (ringR - 1);
        const ty = getTerrainHeight(tx, tz);
        dummy.position.set(tx, ty + 7.5, tz);
        dummy.rotation.set(0, yaw, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        towerMats.push(dummy.matrix.clone());

        dummy.position.set(tx, ty + 16.3, tz);
        dummy.rotation.set(0, yaw + Math.PI / 4, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        towerCapMats.push(dummy.matrix.clone());

        this.colliders.push({ x: tx, z: tz, r: 4.0, height: 15, kind: 'ruin' });
      }
    }

    const wallInst = createInstancedBatch(new THREE.BoxGeometry(23, 9.5, 3.2), stoneMat, wallMats, {
      castShadow: true,
      receiveShadow: true
    });
    const merlonInst = createInstancedBatch(new THREE.BoxGeometry(1.5, 1.35, 1.1), darkStoneMat, merlonMats);
    const walkInst = createInstancedBatch(new THREE.BoxGeometry(22, 0.35, 2.2), woodMat, walkMats);
    const towerInst = createInstancedBatch(new THREE.BoxGeometry(6.8, 15.5, 6.8), darkStoneMat, towerMats, {
      castShadow: true
    });
    const towerCapInst = createInstancedBatch(new THREE.ConeGeometry(5.6, 3.4, 4), bannerMat, towerCapMats);
    if (wallInst) {
      this.envGroup.add(wallInst);
      this.worldSolidMeshes.push(wallInst);
    }
    if (merlonInst) this.envGroup.add(merlonInst);
    if (walkInst) this.envGroup.add(walkInst);
    if (towerInst) {
      this.envGroup.add(towerInst);
      this.worldSolidMeshes.push(towerInst);
    }
    if (towerCapInst) this.envGroup.add(towerCapInst);

    // Inner Courtyard Gatehouse, Dark Stone Alcoves & Raised Wooden Walkways
    const alcoves = [
      [-28, 22, 6.5, 4.2, 1.4, 0.7],
      [-14, 18, 6.0, 3.8, 1.4, -0.5],
      [6, 14, 7.2, 4.5, 1.4, 0.4],
      [-16, -4, 6.5, 4.2, 1.4, 0.9],
      [14, -18, 7.0, 4.4, 1.4, -0.6],
      [26, -12, 6.2, 3.8, 1.4, 0.5],
      [34, -46, 8.0, 5.2, 1.6, 0.2],
      [50, -32, 7.5, 5.0, 1.6, -0.9]
    ];
    for (const [ax, az, w, h, d, yaw] of alcoves) {
      addStoneWall(ax, az, w, h, d, yaw, true);
      // Dark shadow alcove stealth zone behind every courtyard wall!
      this.stealthBushes.push({ x: ax - Math.sin(yaw) * 1.6, z: az - Math.cos(yaw) * 1.6, r: 2.3 });
    }

    // Central Courtyard Wooden Scaffolding Walkways & Guard Archway
    const r = LANDMARKS.ruins;
    const ry = getTerrainHeight(r.x, r.z);
    const archGroup = new THREE.Group();
    archGroup.position.set(r.x, ry, r.z);
    archGroup.rotation.y = 0.72;
    const p1 = new THREE.Mesh(new THREE.BoxGeometry(1.8, 6.2, 1.8), stoneMat);
    p1.position.set(-4.2, 3.1, 0);
    const p2 = new THREE.Mesh(new THREE.BoxGeometry(1.8, 6.2, 1.8), stoneMat);
    p2.position.set(4.2, 3.1, 0);
    const bridgeDeck = new THREE.Mesh(new THREE.BoxGeometry(11.5, 0.55, 2.8), woodMat);
    bridgeDeck.position.set(0, 5.9, 0);
    const banner = new THREE.Mesh(new THREE.BoxGeometry(1.4, 3.2, 0.14), bannerMat);
    banner.position.set(0, 4.1, 1.45);
    archGroup.add(p1, p2, bridgeDeck, banner);
    this.envGroup.add(archGroup);
    this.worldSolidMeshes.push(p1, p2, bridgeDeck);
    const aCos = Math.cos(0.72);
    const aSin = Math.sin(0.72);
    this.colliders.push({ x: r.x - 4.2 * aCos, z: r.z + 4.2 * aSin, r: 1.25, height: 6.2, kind: 'ruin' });
    this.colliders.push({ x: r.x + 4.2 * aCos, z: r.z - 4.2 * aSin, r: 1.25, height: 6.2, kind: 'ruin' });

    // Torch-lit Courtyard Braziers (kept clear of Mission 11 defensive spawn so Will isn't exposed at frame 0!)
    const torches = [
      [-18, 14], [4, 2], [22, -16], [38, -32], [44, -40]
    ];
    for (const [tx, tz] of torches) {
      this._addCampfire(tx, tz, 0.95);
    }

    // Courtyard crates & arrow refills
    this._addArrowRefill(LANDMARKS.village.x + 6, LANDMARKS.village.z + 1.5);
    this._addArrowRefill(LANDMARKS.camp.x - 4.5, LANDMARKS.camp.z + 5.0);

    // Sparse courtyard shadowed stone pillars with capitals (instanced)
    const pillarMats = [];
    const capMats = [];
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      const rad = 28 + (i % 3) * 11;
      const px = Math.cos(a) * rad;
      const pz = Math.sin(a) * rad;
      if (this._isNearTrail(px, pz, 5.5)) continue;
      const py = getTerrainHeight(px, pz);
      dummy.position.set(px, py + 2.3, pz);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      pillarMats.push(dummy.matrix.clone());

      dummy.position.set(px, py + 4.72, pz);
      dummy.updateMatrix();
      capMats.push(dummy.matrix.clone());

      this.colliders.push({ x: px, z: pz, r: 1.15, height: 4.6, kind: 'ruin' });
      this.stealthBushes.push({ x: px, z: pz, r: 2.2 });
    }
    const pillarInst = createInstancedBatch(new THREE.BoxGeometry(1.55, 4.6, 1.55), darkStoneMat, pillarMats, {
      castShadow: true
    });
    const pCapInst = createInstancedBatch(new THREE.BoxGeometry(2.05, 0.34, 2.05), stoneMat, capMats);
    if (pillarInst) {
      this.envGroup.add(pillarInst);
      this.worldSolidMeshes.push(pillarInst);
    }
    if (pCapInst) this.envGroup.add(pCapInst);
  }

  // =========================================================================
  // MAP 3: WARGAL PASS (ROCKY CANYON & ANCIENT CANYON RUINS)
  // =========================================================================
  _buildWargalPassMap() {
    if (this.mapId !== 'wargal') return;
    const stoneMat = new THREE.MeshStandardMaterial({
      map: this.textures.canyon,
      roughness: 0.96,
      flatShading: true
    });
    const monolithMat = flatMat(0x6c6458);

    // Wargal-specific dry canyon ruins at central pass clearing (strictly canyon rock, no forest moss!)
    const r = LANDMARKS.ruins;
    const addPassSlab = (x, z, w, h, d, yaw = 0) => {
      const y = getTerrainHeight(x, z);
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), monolithMat);
      mesh.position.set(x, y + h * 0.5 - 0.12, z);
      mesh.rotation.y = yaw;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      this.envGroup.add(mesh);
      this.worldSolidMeshes.push(mesh);
      this.colliders.push({ x, z, r: Math.max(w, d) * 0.44, height: h, kind: 'rock' });
    };
    addPassSlab(r.x + 5.8, r.z + 3.4, 4.8, 1.8, 1.1, -0.42);
    addPassSlab(r.x + 2.6, r.z - 6.8, 4.2, 2.2, 1.1, 0.78);
    addPassSlab(r.x - 7.4, r.z + 5.0, 1.5, 3.6, 1.5, 0.22);

    // Broken Stone Arches spanning the narrow canyon chokepoints
    const archSpots = [
      { x: -24, z: 22, yaw: 0.78 },
      { x: 14, z: -8, yaw: 0.82 },
      { x: 34, z: -30, yaw: 0.74 }
    ];
    for (const a of archSpots) {
      const ay = getTerrainHeight(a.x, a.z);
      const g = new THREE.Group();
      g.position.set(a.x, ay, a.z);
      g.rotation.y = a.yaw;
      const lP = new THREE.Mesh(new THREE.BoxGeometry(1.6, 5.6, 1.6), stoneMat);
      lP.position.set(-4.2, 2.8, 0);
      lP.castShadow = true;
      const rP = new THREE.Mesh(new THREE.BoxGeometry(1.6, 4.9, 1.6), stoneMat);
      rP.position.set(4.2, 2.45, 0);
      rP.castShadow = true;
      const brokenSpan = new THREE.Mesh(new THREE.BoxGeometry(5.2, 1.1, 1.7), stoneMat);
      brokenSpan.position.set(-1.8, 5.4, 0);
      brokenSpan.rotation.z = -0.14;
      g.add(lP, rP, brokenSpan);
      this.envGroup.add(g);
      this.worldSolidMeshes.push(lP, rP, brokenSpan);
      const ac = Math.cos(a.yaw);
      const as = Math.sin(a.yaw);
      this.colliders.push({ x: a.x - 4.2 * ac, z: a.z + 4.2 * as, r: 1.15, height: 5.6, kind: 'rock' });
      this.colliders.push({ x: a.x + 4.2 * ac, z: a.z - 4.2 * as, r: 1.15, height: 5.0, kind: 'rock' });
      this.stealthBushes.push({ x: a.x - 3.5, z: a.z + 2.5, r: 2.2 });
    }

    // Towering Canyon Cliff Boulders flanking the pass (instanced)
    const dummy = new THREE.Object3D();
    const boulderMats = [];
    for (let i = 0; i < 68; i++) {
      const x = (this.rand() - 0.5) * 150;
      const z = (this.rand() - 0.5) * 150;
      if (this._isNearTrail(x, z, 6.5)) continue;
      if (Math.hypot(x - LANDMARKS.village.x, z - LANDMARKS.village.z) < 12) continue;
      if (Math.hypot(x - LANDMARKS.camp.x, z - LANDMARKS.camp.z) < 12) continue;
      const y = getTerrainHeight(x, z);
      const rad = 1.6 + this.rand() * 2.8;
      dummy.position.set(x, y + rad * 0.65, z);
      dummy.rotation.set(this.rand() * 0.4, this.rand() * Math.PI * 2, this.rand() * 0.4);
      dummy.scale.set(rad * 1.2, rad * (0.9 + this.rand() * 0.9), rad * 1.0);
      dummy.updateMatrix();
      boulderMats.push(dummy.matrix.clone());
      this.colliders.push({ x, z, r: rad * 0.92, height: rad * 1.5, kind: 'rock' });
    }
    const boulderInst = createInstancedBatch(new THREE.DodecahedronGeometry(1, 1), stoneMat, boulderMats, {
      castShadow: true,
      receiveShadow: true
    });
    if (boulderInst) {
      this.envGroup.add(boulderInst);
      this.worldSolidMeshes.push(boulderInst);
    }

    // Canyon scree piles & shadowed rock cover alcoves (instanced, strictly canyon geology)
    const screeInstMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.94, flatShading: true });
    const screeColA = new THREE.Color(0x5b554a);
    const screeColB = new THREE.Color(0x46423b);
    const screeMats = [];
    const screeCols = [];
    let placedScree = 0;
    let attempts = 0;
    while (placedScree < 62 && attempts < 600) {
      attempts++;
      const x = (this.rand() - 0.5) * 142;
      const z = (this.rand() - 0.5) * 142;
      if (Math.hypot(x - LANDMARKS.village.x, z - LANDMARKS.village.z) < 11) continue;
      if (Math.hypot(x - LANDMARKS.camp.x, z - LANDMARKS.camp.z) < 10) continue;
      if (this._isNearTrail(x, z, 3.8)) continue;
      const y = getTerrainHeight(x, z);
      const scale = 0.8 + this.rand() * 0.85;
      for (let j = 0; j < 3; j++) {
        dummy.position.set(
          x + (this.rand() - 0.5) * 0.9 * scale,
          y + 0.35 * scale,
          z + (this.rand() - 0.5) * 0.9 * scale
        );
        dummy.rotation.set(this.rand() * 0.5, this.rand() * Math.PI * 2, this.rand() * 0.5);
        dummy.scale.set(0.78 * scale, 0.38 * scale, 0.65 * scale);
        dummy.updateMatrix();
        screeMats.push(dummy.matrix.clone());
        screeCols.push(j === 0 ? screeColB : screeColA);
      }
      this.stealthBushes.push({ x, z, r: 1.75 * scale });
      placedScree++;
    }

    // Tactical canyon shadow alcoves along the pass
    const canyonCover = [
      [LANDMARKS.ruins.x + 3, LANDMARKS.ruins.z + 5],
      [LANDMARKS.ruins.x - 4, LANDMARKS.ruins.z - 5],
      [4, 2.5], [14, -3], [21, -14], [28, -22]
    ];
    for (const [cx, cz] of canyonCover) {
      const cy = getTerrainHeight(cx, cz);
      dummy.position.set(cx, cy + 0.55, cz);
      dummy.rotation.set(0, 0.4, 0);
      dummy.scale.set(1.6, 0.75, 1.25);
      dummy.updateMatrix();
      screeMats.push(dummy.matrix.clone());
      screeCols.push(screeColB);
      this.stealthBushes.push({ x: cx, z: cz, r: 2.0 });
    }

    const screeInst = createInstancedBatch(new THREE.DodecahedronGeometry(1, 0), screeInstMat, screeMats, {
      colors: screeCols,
      castShadow: true,
      receiveShadow: true
    });
    if (screeInst) this.envGroup.add(screeInst);

    this._addCampfire(LANDMARKS.camp.x, LANDMARKS.camp.z, 1.15);
    this._addArrowRefill(LANDMARKS.village.x + 6, LANDMARKS.village.z + 1.5);
    this._addArrowRefill(LANDMARKS.camp.x - 4.5, LANDMARKS.camp.z + 5.0);
  }

  // =========================================================================
  // MAP 4: SKANDIAN COAST (SNOWY OUTPOST)
  // =========================================================================
  _buildSkandianCoastMap() {
    if (this.mapId !== 'skandia') return;
    const timberMat = new THREE.MeshStandardMaterial({
      map: this.textures.bark,
      roughness: 0.92,
      flatShading: true
    });
    const snowMat = flatMat(0xe5eff6);

    // Icy Skandian Fjord Ocean Plane flanking the northern/eastern coast
    const water = new THREE.Mesh(
      new THREE.PlaneGeometry(180, 90),
      new THREE.MeshStandardMaterial({
        color: 0x1d3f54,
        roughness: 0.22,
        metalness: 0.35,
        transparent: true,
        opacity: 0.9
      })
    );
    water.rotation.x = -Math.PI / 2;
    water.rotation.z = -Math.PI / 4;
    water.position.set(58, -0.35, -58);
    this.envGroup.add(water);

    // Wooden Coastal Docks extending out over the icy fjord near the northeast outpost
    const dockGroup = new THREE.Group();
    const dx = LANDMARKS.camp.x + 8;
    const dz = LANDMARKS.camp.z - 8;
    dockGroup.position.set(dx, 0.55, dz);
    dockGroup.rotation.y = -Math.PI / 4;
    const pier = new THREE.Mesh(new THREE.BoxGeometry(5.5, 0.38, 19), timberMat);
    pier.position.set(0, 0, -6);
    pier.castShadow = true;
    pier.receiveShadow = true;
    dockGroup.add(pier);
    for (const px of [-2.3, 2.3]) {
      for (const pz of [-14, -9, -4, 1]) {
        const piling = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.2, 2.8, 6), timberMat);
        piling.position.set(px, -0.7, pz);
        dockGroup.add(piling);
      }
    }
    // Moored Skandian Wolfship silhouette beside the dock!
    const hull = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.3, 12.5), flatMat(0x4b3322));
    hull.position.set(5.2, -0.2, -9);
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 8.5, 6), timberMat);
    mast.position.set(5.2, 4.2, -9);
    const sail = new THREE.Mesh(new THREE.BoxGeometry(4.2, 4.2, 0.14), flatMat(0xd4cbb8));
    sail.position.set(5.2, 4.8, -8.8);
    dockGroup.add(hull, mast, sail);
    this.envGroup.add(dockGroup);
    this.worldSolidMeshes.push(pier);

    // Tall Coastal Timber Watchtower with glowing warming brazier
    const wtX = LANDMARKS.camp.x - 10;
    const wtZ = LANDMARKS.camp.z - 6;
    const wtY = getTerrainHeight(wtX, wtZ);
    const wt = new THREE.Group();
    wt.position.set(wtX, wtY, wtZ);
    for (const [lx, lz] of [[-2, -2], [2, -2], [-2, 2], [2, 2]]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.3, 8.2, 6), timberMat);
      leg.position.set(lx, 4.1, lz);
      leg.castShadow = true;
      wt.add(leg);
    }
    const wtDeck = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.45, 5.2), timberMat);
    wtDeck.position.y = 6.8;
    const wtRoof = new THREE.Mesh(new THREE.ConeGeometry(4.2, 2.4, 4), snowMat);
    wtRoof.position.y = 10.2;
    wtRoof.rotation.y = Math.PI / 4;
    wt.add(wtDeck, wtRoof);
    this.envGroup.add(wt);
    this.worldSolidMeshes.push(wtDeck);
    this.colliders.push({ x: wtX, z: wtZ, r: 2.5, height: 8.5, kind: 'ruin' });

    // Snowy Outpost Longhouses & Warming Campfires
    const buildSnowHall = (hx, hz, yaw) => {
      const hy = getTerrainHeight(hx, hz);
      const hg = new THREE.Group();
      hg.position.set(hx, hy, hz);
      hg.rotation.y = yaw;
      const body = new THREE.Mesh(new THREE.BoxGeometry(6.4, 3.0, 4.2), timberMat);
      body.position.y = 1.5;
      body.castShadow = true;
      const roof = new THREE.Mesh(new THREE.ConeGeometry(4.8, 2.4, 4), snowMat);
      roof.position.y = 4.2;
      roof.rotation.y = Math.PI / 4;
      hg.add(body, roof);
      this.envGroup.add(hg);
      this.worldSolidMeshes.push(body);
      this.colliders.push({ x: hx, z: hz, r: 3.4, height: 4.5, kind: 'building' });
    };
    buildSnowHall(LANDMARKS.village.x - 8, LANDMARKS.village.z + 6, 0.6);
    buildSnowHall(LANDMARKS.camp.x - 4, LANDMARKS.camp.z - 9, 0.25);

    this._addCampfire(LANDMARKS.village.x - 2, LANDMARKS.village.z + 5, 1.0);
    this._addCampfire(LANDMARKS.camp.x - 1, LANDMARKS.camp.z + 1, 1.25);
    this._addArrowRefill(LANDMARKS.village.x + 6, LANDMARKS.village.z + 1.5);
    this._addArrowRefill(LANDMARKS.camp.x - 4.5, LANDMARKS.camp.z + 5.0);

    // Snow-covered frosted winter pines & snowdrifts (strictly Skandian winter flora!)
    this._buildWinterPinesAndSnowdrifts(155, 65);
  }

  // =========================================================================
  // MAP 5: BARON'S OUTPOST (DISTINCT FRONTIER FORTIFICATION & STOCKADE)
  // =========================================================================
  _buildBaronsOutpostMap() {
    if (this.mapId !== 'outpost') return;
    const stoneMat = new THREE.MeshStandardMaterial({
      map: this.textures.stone,
      roughness: 0.91,
      flatShading: true
    });
    const timberMat = new THREE.MeshStandardMaterial({
      map: this.textures.bark,
      roughness: 0.94,
      flatShading: true
    });
    const earthBermMat = flatMat(0x635744);
    const royalBlueMat = flatMat(0x234c75);
    const goldMat = flatMat(0xdcb452, { metalness: 0.45, roughness: 0.35 });

    // South-West Frontier Staging Post, Stable Yard & Supply Barracks
    const v = LANDMARKS.village;
    const buildFrontierHall = (hx, hz, yaw, w, d) => {
      const hy = getTerrainHeight(hx, hz);
      const hg = new THREE.Group();
      hg.position.set(hx, hy, hz);
      hg.rotation.y = yaw;
      const body = new THREE.Mesh(new THREE.BoxGeometry(w, 3.1, d), timberMat);
      body.position.y = 1.55;
      body.castShadow = true;
      const roof = new THREE.Mesh(new THREE.ConeGeometry(Math.max(w, d) * 0.78, 2.3, 4), flatMat(0x4f3e2b));
      roof.position.y = 4.2;
      roof.rotation.y = Math.PI / 4;
      const flag = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.5, 0.1), royalBlueMat);
      flag.position.set(0, 2.2, d * 0.52);
      hg.add(body, roof, flag);
      this.envGroup.add(hg);
      this.worldSolidMeshes.push(body);
      this.colliders.push({ x: hx, z: hz, r: Math.max(w, d) * 0.48, height: 4.5, kind: 'building' });
    };
    buildFrontierHall(v.x - 9, v.z + 5, 0.72, 6.8, 4.4);
    buildFrontierHall(v.x + 1, v.z + 11, -0.35, 5.4, 3.8);
    this._addCampfire(v.x - 3, v.z + 7, 1.0);
    this._addArrowRefill(v.x + 6, v.z + 1.5);

    // Mid-Road Frontier Signal Gatehouse & Mile-Marker Redoubt (wide 10m open road!)
    const r = LANDMARKS.ruins;
    const ry = getTerrainHeight(r.x, r.z);
    const wayArch = new THREE.Group();
    wayArch.position.set(r.x, ry, r.z);
    wayArch.rotation.y = 0.78;
    const wpL = new THREE.Mesh(new THREE.BoxGeometry(2.0, 5.8, 2.0), timberMat);
    wpL.position.set(-5.4, 2.9, 0);
    const wpR = new THREE.Mesh(new THREE.BoxGeometry(2.0, 5.8, 2.0), timberMat);
    wpR.position.set(5.4, 2.9, 0);
    const wBeam = new THREE.Mesh(new THREE.BoxGeometry(12.8, 0.9, 1.6), timberMat);
    wBeam.position.set(0, 5.4, 0);
    const wFlag = new THREE.Mesh(new THREE.BoxGeometry(1.7, 2.4, 0.12), royalBlueMat);
    wFlag.position.set(0, 3.9, 0.85);
    wayArch.add(wpL, wpR, wBeam, wFlag);
    this.envGroup.add(wayArch);
    this.worldSolidMeshes.push(wpL, wpR, wBeam);
    const wCos = Math.cos(0.78);
    const wSin = Math.sin(0.78);
    this.colliders.push({ x: r.x - 5.4 * wCos, z: r.z + 5.4 * wSin, r: 1.15, height: 5.8, kind: 'ruin' });
    this.colliders.push({ x: r.x + 5.4 * wCos, z: r.z - 5.4 * wSin, r: 1.15, height: 5.8, kind: 'ruin' });

    // North-East Baron's Outpost Rectangular Timber-and-Stone Frontier Fort (distinct from Castle Redmont!)
    const c = LANDMARKS.camp;
    const keepX = c.x + 10;
    const keepZ = c.z - 10;
    const keepY = getTerrainHeight(keepX, keepZ);
    const keep = new THREE.Group();
    keep.position.set(keepX, keepY, keepZ);
    keep.rotation.y = 0.76;
    const keepBase = new THREE.Mesh(new THREE.BoxGeometry(8.8, 6.2, 6.8), stoneMat);
    keepBase.position.y = 3.1;
    keepBase.castShadow = true;
    keepBase.receiveShadow = true;
    const timberTop = new THREE.Mesh(new THREE.BoxGeometry(9.4, 2.4, 7.4), timberMat);
    timberTop.position.y = 7.2;
    timberTop.castShadow = true;
    const keepRoof = new THREE.Mesh(new THREE.ConeGeometry(6.8, 2.8, 4), royalBlueMat);
    keepRoof.position.y = 9.7;
    keepRoof.rotation.y = Math.PI / 4;
    const keepBanner = new THREE.Mesh(new THREE.BoxGeometry(2.2, 3.8, 0.16), royalBlueMat);
    keepBanner.position.set(0, 4.2, 3.5);
    const crest = new THREE.Mesh(new THREE.OctahedronGeometry(0.55, 0), goldMat);
    crest.position.set(0, 5.0, 3.65);
    keep.add(keepBase, timberTop, keepRoof, keepBanner, crest);
    this.envGroup.add(keep);
    this.worldSolidMeshes.push(keepBase, timberTop);
    this.colliders.push({ x: keepX, z: keepZ, r: 4.6, height: 9.8, kind: 'ruin' });

    // 4 Square-Layout Frontier Corner Bastion Towers around the Outpost Stockade
    for (const [ox, oz] of [[-14, -8], [12, 12], [-12, 13], [14, -13]]) {
      const tx = c.x + ox;
      const tz = c.z + oz;
      if (Math.hypot(tx, tz) > 70) continue;
      const ty = getTerrainHeight(tx, tz);
      const tw = new THREE.Group();
      tw.position.set(tx, ty, tz);
      const base = new THREE.Mesh(new THREE.BoxGeometry(3.8, 3.8, 3.8), stoneMat);
      base.position.y = 1.9;
      base.castShadow = true;
      const deck = new THREE.Mesh(new THREE.BoxGeometry(4.4, 3.2, 4.4), timberMat);
      deck.position.y = 5.4;
      const roof = new THREE.Mesh(new THREE.ConeGeometry(3.4, 2.2, 4), royalBlueMat);
      roof.position.y = 8.1;
      roof.rotation.y = Math.PI / 4;
      tw.add(base, deck, roof);
      this.envGroup.add(tw);
      this.worldSolidMeshes.push(base, deck);
      this.colliders.push({ x: tx, z: tz, r: 2.2, height: 8.2, kind: 'ruin' });
      this.stealthBushes.push({ x: tx, z: tz, r: 2.7 });
    }

    // Open-Gate Frontier Timber Palisade Stockade around the Outpost Courtyard (instanced)
    const stakeCount = 26;
    const dummy = new THREE.Object3D();
    const stakeMats = [];
    for (let i = 0; i < stakeCount; i++) {
      const a = (i / stakeCount) * Math.PI * 2;
      const deg = ((a * 180) / Math.PI + 360) % 360;
      if ((deg > 90 && deg < 190) || (deg > 270 && deg < 350)) continue;
      const sx = c.x + Math.cos(a) * 16.5;
      const sz = c.z + Math.sin(a) * 16.5;
      const sy = getTerrainHeight(sx, sz);
      dummy.position.set(sx, sy + 1.7, sz);
      dummy.rotation.set(0, a, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      stakeMats.push(dummy.matrix.clone());
      this.colliders.push({ x: sx, z: sz, r: 0.65, height: 3.6 });
    }
    const stakeInst = createInstancedBatch(new THREE.CylinderGeometry(0.22, 0.32, 3.6, 8), timberMat, stakeMats, {
      castShadow: true,
      receiveShadow: true
    });
    if (stakeInst) {
      this.envGroup.add(stakeInst);
      this.worldSolidMeshes.push(stakeInst);
    }

    // Frontier Earth-and-Timber Redoubt Berms & Roadside Watchposts (completely distinct from Castle Redmont!)
    const redoubts = [
      [-26, 18, 6.2, 2.3, 1.8, 0.74],
      [-14, 15, 5.4, 2.1, 1.8, -0.5],
      [5, 11, 6.6, 2.4, 1.8, 0.48],
      [-12, -7, 5.8, 2.2, 1.8, 0.85],
      [14, -18, 6.2, 2.3, 1.8, -0.55],
      [25, -11, 5.6, 2.1, 1.8, 0.5]
    ];
    for (const [ax, az, w, h, d, yaw] of redoubts) {
      const ay = getTerrainHeight(ax, az);
      const rg = new THREE.Group();
      rg.position.set(ax, ay, az);
      rg.rotation.y = yaw;
      const berm = new THREE.Mesh(new THREE.BoxGeometry(w, h * 0.68, d), earthBermMat);
      berm.position.y = h * 0.34;
      berm.castShadow = true;
      berm.receiveShadow = true;
      const palisadeTop = new THREE.Mesh(new THREE.BoxGeometry(w * 0.96, h * 0.48, d * 0.42), timberMat);
      palisadeTop.position.y = h * 0.82;
      rg.add(berm, palisadeTop);
      this.envGroup.add(rg);
      this.worldSolidMeshes.push(berm, palisadeTop);
      const halfSpan = Math.max(0, (w - d) * 0.32);
      const tightR = Math.max(0.9, d * 0.58);
      const cos = Math.cos(yaw);
      const sin = Math.sin(yaw);
      this.colliders.push({ x: ax - cos * halfSpan, z: az + sin * halfSpan, r: tightR, height: h, kind: 'ruin' });
      this.colliders.push({ x: ax + cos * halfSpan, z: az - sin * halfSpan, r: tightR, height: h, kind: 'ruin' });
      this.stealthBushes.push({ x: ax + Math.sin(yaw) * 1.6, z: az + Math.cos(yaw) * 1.6, r: 2.4 });
      this.stealthBushes.push({ x: ax - Math.sin(yaw) * 1.6, z: az - Math.cos(yaw) * 1.6, r: 2.4 });
    }

    // Outpost Dispatch Torch Braziers & Supply Crates
    for (const [bx, bz] of [[-18, 12], [6, 0], [20, -16], [c.x - 2, c.z + 2]]) {
      this._addCampfire(bx, bz, 1.0);
    }
    this._addArrowRefill(c.x - 5.5, c.z + 6.5);
  }

  _isNearTrail(x, z, pad = 4.5) {
    for (let t = 0; t <= 1; t += 0.03) {
      const pt = this.raidCurve.getPoint(t);
      if (Math.hypot(x - pt.x, z - pt.z) < pad) return true;
    }
    return false;
  }

  _buildRaidedVillage() {
    if (this.mapId !== 'forest') return;
    const v = LANDMARKS.village;
    const timberMat = flatMat(0x5b422d);
    const plasterMat = flatMat(0xb8ad97);
    const thatchMat = flatMat(0x8c774a);
    const charMat = flatMat(0x282320);

    const stoneChimneyMat = flatMat(0x6d6e69);
    const windowGlowMat = new THREE.MeshStandardMaterial({
      color: 0xe6b562,
      emissive: 0xd98a2b,
      emissiveIntensity: 0.55,
      roughness: 0.5
    });

    const buildCottage = (x, z, yaw, burned = false) => {
      const g = new THREE.Group();
      const y = getTerrainHeight(x, z);
      g.position.set(x, y, z);
      g.rotation.y = yaw;

      // Stone foundation plinth
      const plinth = new THREE.Mesh(new THREE.BoxGeometry(5.5, 0.45, 4.3), stoneChimneyMat);
      plinth.position.y = 0.22;
      plinth.receiveShadow = true;
      g.add(plinth);

      const walls = new THREE.Mesh(
        new THREE.BoxGeometry(5.2, 2.9, 4.0),
        burned ? charMat : plasterMat
      );
      walls.position.y = 1.65;
      walls.castShadow = true;
      walls.receiveShadow = true;
      g.add(walls);

      // Half-timber corner posts & cross-beams
      const beamMat = burned ? charMat : timberMat;
      for (const [bx, bz] of [[-2.58, -1.98], [2.58, -1.98], [-2.58, 1.98], [2.58, 1.98]]) {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.24, 2.95, 0.24), beamMat);
        post.position.set(bx, 1.65, bz);
        g.add(post);
      }
      const eavesBeam = new THREE.Mesh(new THREE.BoxGeometry(5.45, 0.22, 4.25), beamMat);
      eavesBeam.position.y = 3.05;
      g.add(eavesBeam);

      const roof = new THREE.Mesh(
        new THREE.ConeGeometry(4.35, 2.45, 4),
        burned ? charMat : thatchMat
      );
      roof.position.y = 4.25;
      roof.rotation.y = Math.PI / 4;
      roof.castShadow = true;
      g.add(roof);

      // Stone chimney
      const chimney = new THREE.Mesh(new THREE.BoxGeometry(0.72, 2.3, 0.72), stoneChimneyMat);
      chimney.position.set(1.65, 4.3, -0.75);
      chimney.castShadow = true;
      g.add(chimney);

      const door = new THREE.Mesh(new THREE.BoxGeometry(1.02, 1.95, 0.16), beamMat);
      door.position.set(0, 1.15, 2.02);
      g.add(door);

      // Framed windows on front & sides
      if (!burned) {
        for (const wx of [-1.45, 1.45]) {
          const frame = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.72, 0.14), timberMat);
          frame.position.set(wx, 1.85, 2.01);
          const pane = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.52, 0.16), windowGlowMat);
          pane.position.set(wx, 1.85, 2.02);
          g.add(frame, pane);
        }
      }

      this.envGroup.add(g);
      this.worldSolidMeshes.push(walls);
      this.colliders.push({ x, z, r: 3.1, height: 4.5, kind: 'building' });

      if (burned) {
        this._addCampfire(x + 0.5, z + 1.4, 0.85);
      }
    };

    buildCottage(v.x - 8, v.z + 5, 0.65, true);
    buildCottage(v.x + 2, v.z + 10, -0.35, false);
    buildCottage(v.x - 11, v.z - 5, 1.3, false);

    const cart = new THREE.Group();
    const cx = v.x + 1.5;
    const cz = v.z - 1.5;
    cart.position.set(cx, getTerrainHeight(cx, cz) + 0.45, cz);
    cart.rotation.set(0.32, 0.7, -0.45);
    const bed = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.55, 1.5), timberMat);
    bed.castShadow = true;
    cart.add(bed);
    const wheelGeo = new THREE.TorusGeometry(0.45, 0.08, 5, 10);
    for (const wx of [-0.9, 0.9]) {
      const w = new THREE.Mesh(wheelGeo, timberMat);
      w.position.set(wx, -0.25, 0.82);
      cart.add(w);
    }
    this.envGroup.add(cart);
    this.colliders.push({ x: cx, z: cz, r: 1.5, height: 1.5 });

    const hx = LANDMARKS.tugSpawn.x - 2.2;
    const hz = LANDMARKS.tugSpawn.z + 0.8;
    const hy = getTerrainHeight(hx, hz);
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 1.3, 6), timberMat);
    post.position.set(hx, hy + 0.65, hz);
    post.castShadow = true;
    this.envGroup.add(post);

    this._addArrowRefill(v.x + 6, v.z + 1.5);
  }

  _buildMossyRuins() {
    if (this.mapId !== 'forest') return;
    const r = LANDMARKS.ruins;
    const stoneMat = new THREE.MeshStandardMaterial({
      map: this.textures.stone,
      roughness: 0.94,
      flatShading: true
    });

    const addStoneBox = (x, z, w, h, d, yaw = 0, tiltZ = 0) => {
      const y = getTerrainHeight(x, z);
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), stoneMat);
      mesh.position.set(x, y + h * 0.5 - 0.12, z);
      mesh.rotation.set(0, yaw, tiltZ);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      this.envGroup.add(mesh);
      this.worldSolidMeshes.push(mesh);
      this.colliders.push({ x, z, r: Math.max(w, d) * 0.48, height: h, kind: 'ruin' });
    };

    const ax = r.x - 5;
    const az = r.z - 2;
    const ay = getTerrainHeight(ax, az);
    const archGroup = new THREE.Group();
    archGroup.position.set(ax, ay, az);
    archGroup.rotation.y = 0.52;

    const pL = new THREE.Mesh(new THREE.BoxGeometry(1.1, 4.6, 1.1), stoneMat);
    pL.position.set(-2.4, 2.2, 0);
    pL.castShadow = true;
    const pR = new THREE.Mesh(new THREE.BoxGeometry(1.1, 4.2, 1.1), stoneMat);
    pR.position.set(2.4, 2.0, 0);
    pR.castShadow = true;
    const lintel = new THREE.Mesh(new THREE.BoxGeometry(6.3, 0.95, 1.25), stoneMat);
    lintel.position.set(0, 4.45, 0);
    lintel.rotation.z = -0.04;
    lintel.castShadow = true;
    archGroup.add(pL, pR, lintel);
    this.envGroup.add(archGroup);
    this.worldSolidMeshes.push(pL, pR, lintel);

    const cosA = Math.cos(0.52);
    const sinA = Math.sin(0.52);
    this.colliders.push({ x: ax - 2.4 * cosA, z: az + 2.4 * sinA, r: 0.9, height: 4.5, kind: 'ruin' });
    this.colliders.push({ x: ax + 2.4 * cosA, z: az - 2.4 * sinA, r: 0.9, height: 4.5, kind: 'ruin' });

    addStoneBox(r.x + 5.5, r.z + 3.5, 5.2, 1.45, 0.85, -0.45);
    addStoneBox(r.x + 2.5, r.z - 6.5, 4.4, 1.8, 0.9, 0.8);
    addStoneBox(r.x - 7.5, r.z + 5.2, 1.3, 2.9, 1.3, 0.2, 0.14);
  }

  _buildBanditCamp() {
    if (this.mapId !== 'forest') return;
    const c = LANDMARKS.camp;
    const palisadeMat = new THREE.MeshStandardMaterial({
      map: this.textures.bark,
      roughness: 0.95,
      flatShading: true
    });
    const tentMat = flatMat(0x7c684d);
    const tentRedMat = flatMat(0x6e3a32);
    const crateMat = flatMat(0x755331);

    const stakeCount = 34;
    const dummy = new THREE.Object3D();
    const stakeMats = [];
    for (let i = 0; i < stakeCount; i++) {
      const a = (i / stakeCount) * Math.PI * 2;
      const deg = ((a * 180) / Math.PI + 360) % 360;
      if ((deg > 115 && deg < 165) || (deg > 280 && deg < 312)) continue;

      const radius = 14.5;
      const sx = c.x + Math.cos(a) * radius;
      const sz = c.z + Math.sin(a) * radius;
      const sy = getTerrainHeight(sx, sz);

      const hScale = 1.0 + (i % 3) * 0.08;
      dummy.position.set(sx, sy + 1.5 * hScale, sz);
      dummy.rotation.set(0, a, 0);
      dummy.scale.set(1, hScale, 1);
      dummy.updateMatrix();
      stakeMats.push(dummy.matrix.clone());
      this.colliders.push({ x: sx, z: sz, r: 0.72, height: 3.4 });
    }
    const stakeInst = createInstancedBatch(
      new THREE.CylinderGeometry(0.18, 0.36, 3.35, 8),
      palisadeMat,
      stakeMats,
      { castShadow: true, receiveShadow: true }
    );
    if (stakeInst) {
      this.envGroup.add(stakeInst);
      this.worldSolidMeshes.push(stakeInst);
    }

    this._addCampfire(c.x - 0.5, c.z + 1.0, 1.25);

    const tents = [
      { dx: -7.5, dz: -5.5, yaw: 0.75, mat: tentMat },
      { dx: 7.2, dz: -4.2, yaw: -0.95, mat: tentRedMat },
      { dx: 0.5, dz: -9.5, yaw: 0.1, mat: tentMat }
    ];
    for (const t of tents) {
      const tx = c.x + t.dx;
      const tz = c.z + t.dz;
      const ty = getTerrainHeight(tx, tz);
      const tent = new THREE.Mesh(new THREE.ConeGeometry(2.8, 3.1, 4), t.mat);
      tent.position.set(tx, ty + 1.5, tz);
      tent.rotation.y = t.yaw;
      tent.castShadow = true;
      tent.receiveShadow = true;
      this.envGroup.add(tent);
      this.worldSolidMeshes.push(tent);
      this.colliders.push({ x: tx, z: tz, r: 2.2, height: 3.1 });
    }

    const lx = LANDMARKS.lootChest.x;
    const lz = LANDMARKS.lootChest.z;
    const ly = getTerrainHeight(lx, lz);
    const chestGroup = new THREE.Group();
    chestGroup.position.set(lx, ly, lz);
    const chestBase = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.85, 0.95), crateMat);
    chestBase.position.y = 0.42;
    const goldBand = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.16, 1.0), flatMat(0xd4ad4c, { metalness: 0.55, roughness: 0.35 }));
    goldBand.position.y = 0.65;
    const beacon = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: this.textures.glow, color: 0xf7d26a, transparent: true, opacity: 0.68, depthWrite: false })
    );
    beacon.position.y = 1.6;
    beacon.scale.set(1.8, 1.8, 1);
    chestGroup.add(chestBase, goldBand, beacon);
    chestGroup.visible = false;
    this.envGroup.add(chestGroup);
    this.lootChest = { group: chestGroup, beacon, pos: new THREE.Vector3(lx, ly, lz), recovered: false };

    this._addArrowRefill(c.x - 4.5, c.z + 5.0);
  }

  _addCampfire(x, z, scale = 1) {
    const y = getTerrainHeight(x, z);
    const g = new THREE.Group();
    g.position.set(x, y, z);

    const stoneMat = flatMat(0x5c5d58);
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2;
      const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.24 * scale, 0), stoneMat);
      rock.position.set(Math.cos(a) * 0.75 * scale, 0.12, Math.sin(a) * 0.75 * scale);
      g.add(rock);
    }

    const flame = new THREE.Mesh(
      new THREE.ConeGeometry(0.45 * scale, 1.15 * scale, 5),
      new THREE.MeshBasicMaterial({ color: 0xff8d29 })
    );
    flame.position.y = 0.52 * scale;
    g.add(flame);

    const light = new THREE.PointLight(0xff8e36, 2.4 * scale, 22 * scale, 1.5);
    light.position.y = 1.3 * scale;
    g.add(light);

    this.envGroup.add(g);
    const cf = { group: g, flame, light, baseIntensity: 2.4 * scale, x, y, z, extinguished: false };
    this.campfires.push(cf);
    return cf;
  }

  _addArrowRefill(x, z) {
    const y = getTerrainHeight(x, z);
    const g = new THREE.Group();
    g.position.set(x, y, z);

    const crate = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.65, 0.75), flatMat(0x6d4f2e));
    crate.position.y = 0.32;
    crate.castShadow = true;
    g.add(crate);

    for (let i = -2; i <= 2; i++) {
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.75, 4), flatMat(0xa9c99b));
      shaft.position.set(i * 0.1, 0.8, 0);
      shaft.rotation.z = i * 0.09;
      g.add(shaft);
    }

    this.envGroup.add(g);
    this.arrowRefills.push({ group: g, pos: new THREE.Vector3(x, y, z), used: false });
  }

  _buildFallenLogs(spec = MAP_REGISTRY[this.mapId] || MAP_REGISTRY.forest) {
    const style = spec.jumpLogStyle || 'forest';
    const baseMat =
      style === 'stone' || style === 'canyon'
        ? new THREE.MeshStandardMaterial({ map: this.textures.stone, roughness: 0.94, flatShading: true })
        : new THREE.MeshStandardMaterial({ map: this.textures.bark, roughness: 0.95, flatShading: true });
    const topMat =
      style === 'snow'
        ? flatMat(0xe5eff6)
        : style === 'stone'
        ? flatMat(0x5c462e)
        : style === 'frontier'
        ? flatMat(0x234c75)
        : style === 'canyon'
        ? flatMat(0x6e6454)
        : flatMat(0x4c6b3a);

    const logSpecs = [
      { x: -24, z: 24, yaw: 0.82, len: 5.4 },
      { x: 10, z: -4, yaw: 0.78, len: 5.8 },
      { x: 24, z: -16, yaw: 0.88, len: 5.2 },
      { x: -18, z: -4, yaw: 0.25, len: 6.0 },
      { x: 18, z: 18, yaw: -0.45, len: 5.6 }
    ];

    for (const s of logSpecs) {
      const y = getTerrainHeight(s.x, s.z);
      const radius = 0.46;
      const g = new THREE.Group();
      g.position.set(s.x, y + radius * 0.72, s.z);
      g.rotation.y = s.yaw;

      const logMesh =
        style === 'stone'
          ? new THREE.Mesh(new THREE.BoxGeometry(s.len, radius * 1.45, radius * 1.5), baseMat)
          : new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.9, radius * 1.05, s.len, 7), baseMat);
      if (style !== 'stone') logMesh.rotation.z = Math.PI / 2;
      logMesh.castShadow = true;
      logMesh.receiveShadow = true;
      g.add(logMesh);

      const cap = new THREE.Mesh(new THREE.BoxGeometry(s.len * 0.65, 0.16, radius * 1.15), topMat);
      cap.position.y = radius * 0.85;
      g.add(cap);

      this.envGroup.add(g);
      this.worldSolidMeshes.push(logMesh);
      this.jumpLogs.push({ x: s.x, z: s.z, yaw: s.yaw, halfLen: s.len * 0.5, radius: 0.7, topY: y + radius * 1.65 });
    }
  }

  /** Strictly scoped to Redmont Forest ONLY — blocked on all Castle, Outpost, Canyon, and Snow maps! */
  _buildForestPinesAndFerns(treeTarget = 175, bushTarget = 72) {
    if (this.mapId !== 'forest') return;
    const barkMat = new THREE.MeshStandardMaterial({ map: this.textures.bark, roughness: 0.94, flatShading: false });
    const pineMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.88, metalness: 0.02, flatShading: true });
    const bushMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9, metalness: 0.02, flatShading: false });
    const fernMat = new THREE.MeshStandardMaterial({ color: 0x466d37, roughness: 0.86, flatShading: true });
    const grassMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9, side: THREE.DoubleSide });

    const pineColors = [new THREE.Color(0x28422b), new THREE.Color(0x314d31), new THREE.Color(0x223827), new THREE.Color(0x3b5835)];
    const bushColors = [new THREE.Color(0x355331), new THREE.Color(0x416036), new THREE.Color(0x2b4628)];
    const grassColors = [new THREE.Color(0x4a6b37), new THREE.Color(0x577840), new THREE.Color(0x3d5c2e), new THREE.Color(0x648247)];

    const isClearZone = (x, z, pad = 0) => {
      if (Math.hypot(x - LANDMARKS.village.x, z - LANDMARKS.village.z) < 16 + pad) return true;
      if (Math.hypot(x - LANDMARKS.ruins.x, z - LANDMARKS.ruins.z) < 12 + pad) return true;
      if (Math.hypot(x - LANDMARKS.camp.x, z - LANDMARKS.camp.z) < 17 + pad) return true;
      if (Math.hypot(x - LANDMARKS.tugSpawn.x, z - LANDMARKS.tugSpawn.z) < 6) return true;
      return this._isNearTrail(x, z, 4.5 + pad);
    };

    const dummy = new THREE.Object3D();
    const trunkMats = [];
    const tierMats = [[], [], []];
    const tierCols = [[], [], []];

    let placedTrees = 0;
    let attempts = 0;
    while (placedTrees < treeTarget && attempts < 1400) {
      attempts++;
      const x = (this.rand() - 0.5) * 168;
      const z = (this.rand() - 0.5) * 168;
      if (Math.hypot(x, z) > 84 || isClearZone(x, z, 0.5)) continue;

      const y = getTerrainHeight(x, z);
      const scale = 0.8 + this.rand() * 0.95;
      const trunkH = 3.2 * scale;
      const leanX = (this.rand() - 0.5) * 0.05;
      const leanZ = (this.rand() - 0.5) * 0.05;

      dummy.position.set(x, y + trunkH * 0.5, z);
      dummy.rotation.set(leanX, this.rand() * Math.PI * 2, leanZ);
      dummy.scale.set(scale, scale, scale);
      dummy.updateMatrix();
      trunkMats.push(dummy.matrix.clone());

      const baseCol = pineColors[Math.floor(this.rand() * pineColors.length)];
      for (let t = 0; t < 3; t++) {
        dummy.position.set(x, y + trunkH + t * (1.85 * scale) + 0.6 * scale, z);
        dummy.rotation.set(leanX, this.rand() * Math.PI * 2, leanZ);
        dummy.scale.set(scale, scale, scale);
        dummy.updateMatrix();
        tierMats[t].push(dummy.matrix.clone());
        tierCols[t].push(baseCol);
      }

      this.colliders.push({ x, z, r: 0.65 * scale, height: trunkH + 5 * scale, kind: 'tree', canopyR: 2.8 * scale });
      placedTrees++;
    }

    const trunkInst = createInstancedBatch(new THREE.CylinderGeometry(0.22, 0.38, 3.2, 8), barkMat, trunkMats, {
      castShadow: true
    });
    if (trunkInst) {
      this.envGroup.add(trunkInst);
      this.worldSolidMeshes.push(trunkInst);
    }
    for (let t = 0; t < 3; t++) {
      const coneR = 2.35 - t * 0.52;
      const coneH = 3.45 - t * 0.45;
      const inst = createInstancedBatch(new THREE.ConeGeometry(coneR, coneH, 7), pineMat, tierMats[t], {
        colors: tierCols[t],
        castShadow: true
      });
      if (inst) this.envGroup.add(inst);
    }

    // Forest Rocks (instanced, smoother bevel)
    const rockMat = new THREE.MeshStandardMaterial({ map: this.textures.stone, roughness: 0.93, flatShading: true });
    const rockMats = [];
    let placedRocks = 0;
    attempts = 0;
    while (placedRocks < 32 && attempts < 400) {
      attempts++;
      const x = (this.rand() - 0.5) * 145;
      const z = (this.rand() - 0.5) * 145;
      if (isClearZone(x, z, -1.5)) continue;
      const y = getTerrainHeight(x, z);
      const r = 0.75 + this.rand() * 0.95;
      dummy.position.set(x, y + r * 0.52, z);
      dummy.rotation.set(this.rand() * 0.5, this.rand() * Math.PI * 2, this.rand() * 0.5);
      dummy.scale.set(r * 1.15, r * 0.78, r * (0.95 + this.rand() * 0.35));
      dummy.updateMatrix();
      rockMats.push(dummy.matrix.clone());
      this.colliders.push({ x, z, r: r * 0.95, height: r * 1.1, kind: 'rock' });
      placedRocks++;
    }
    const rockInst = createInstancedBatch(new THREE.DodecahedronGeometry(1, 0), rockMat, rockMats, {
      castShadow: true
    });
    if (rockInst) {
      this.envGroup.add(rockInst);
      this.worldSolidMeshes.push(rockInst);
    }

    // Forest Ferns & Stealth Brush (instanced)
    const bushMats = [];
    const bushCols = [];
    const frondMats = [];
    let placedBushes = 0;
    attempts = 0;
    while (placedBushes < bushTarget && attempts < 600) {
      attempts++;
      const x = (this.rand() - 0.5) * 145;
      const z = (this.rand() - 0.5) * 145;
      if (Math.hypot(x - LANDMARKS.village.x, z - LANDMARKS.village.z) < 10) continue;
      if (Math.hypot(x - LANDMARKS.camp.x, z - LANDMARKS.camp.z) < 9) continue;

      const y = getTerrainHeight(x, z);
      const scale = 0.9 + this.rand() * 0.75;
      const col = bushColors[Math.floor(this.rand() * bushColors.length)];
      for (let i = 0; i < 3; i++) {
        dummy.position.set(
          x + (this.rand() - 0.5) * 0.9 * scale,
          y + 0.55 * scale,
          z + (this.rand() - 0.5) * 0.9 * scale
        );
        dummy.rotation.set(this.rand() * 0.4, this.rand() * Math.PI * 2, this.rand() * 0.4);
        dummy.scale.set(0.85 * scale, 0.85 * 0.72 * scale, 0.85 * scale);
        dummy.updateMatrix();
        bushMats.push(dummy.matrix.clone());
        bushCols.push(col);
      }
      for (let f = 0; f < 4; f++) {
        const fa = (f / 4) * Math.PI * 2 + this.rand() * 0.4;
        dummy.position.set(x + Math.cos(fa) * 0.75 * scale, y + 0.25 * scale, z + Math.sin(fa) * 0.75 * scale);
        dummy.rotation.set(Math.sin(fa) * 0.75, fa, Math.cos(fa) * 0.75);
        dummy.scale.set(scale, scale, scale);
        dummy.updateMatrix();
        frondMats.push(dummy.matrix.clone());
      }
      this.stealthBushes.push({ x, z, r: 1.45 * scale });
      placedBushes++;
    }

    const tacticalBushes = [
      [LANDMARKS.ruins.x + 2, LANDMARKS.ruins.z + 6],
      [LANDMARKS.ruins.x - 4, LANDMARKS.ruins.z - 6],
      [4, 2.5], [14, -2.5], [21, -13], [25, -24], [30, -29], [32, -44], [51, -28]
    ];
    for (const [bx, bz] of tacticalBushes) {
      const by = getTerrainHeight(bx, bz);
      dummy.position.set(bx, by + 0.65, bz);
      dummy.rotation.set(0, 0.5, 0);
      dummy.scale.set(1.44, 0.9, 1.44);
      dummy.updateMatrix();
      bushMats.push(dummy.matrix.clone());
      bushCols.push(bushColors[0]);
      this.stealthBushes.push({ x: bx, z: bz, r: 1.8 });
    }

    const bushInst = createInstancedBatch(new THREE.DodecahedronGeometry(1, 0), bushMat, bushMats, {
      colors: bushCols,
      castShadow: true
    });
    const frondInst = createInstancedBatch(new THREE.ConeGeometry(0.18, 0.85, 4), fernMat, frondMats);
    if (bushInst) this.envGroup.add(bushInst);
    if (frondInst) this.envGroup.add(frondInst);

    // Lush woodland grass tufts (single instanced draw call — huge visual depth for negligible cost!)
    const grassMats = [];
    const grassCols = [];
    for (let i = 0; i < 240; i++) {
      const gx = (this.rand() - 0.5) * 140;
      const gz = (this.rand() - 0.5) * 140;
      if (this._isNearTrail(gx, gz, 2.3)) continue;
      const gy = getTerrainHeight(gx, gz);
      const gs = 0.65 + this.rand() * 0.7;
      dummy.position.set(gx, gy + 0.16 * gs, gz);
      dummy.rotation.set((this.rand() - 0.5) * 0.2, this.rand() * Math.PI * 2, (this.rand() - 0.5) * 0.2);
      dummy.scale.set(gs, gs, gs);
      dummy.updateMatrix();
      grassMats.push(dummy.matrix.clone());
      grassCols.push(grassColors[Math.floor(this.rand() * grassColors.length)]);
    }
    const grassInst = createInstancedBatch(new THREE.ConeGeometry(0.14, 0.42, 3), grassMat, grassMats, {
      colors: grassCols
    });
    if (grassInst) this.envGroup.add(grassInst);
  }

  /** Strictly scoped to Skandian Coast ONLY — frosted winter pines & snowdrifts, never green forest flora! */
  _buildWinterPinesAndSnowdrifts(treeTarget = 155, driftTarget = 65) {
    if (this.mapId !== 'skandia') return;
    const barkMat = new THREE.MeshStandardMaterial({ map: this.textures.bark, roughness: 0.94, flatShading: false });
    const pineMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.88, flatShading: true });
    const snowCapMat = new THREE.MeshStandardMaterial({ color: 0xe8f1f8, roughness: 0.82, flatShading: false });
    const driftMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.86, flatShading: false });

    const pineColors = [new THREE.Color(0x2d4a46), new THREE.Color(0x365852), new THREE.Color(0x243e3b)];
    const driftColors = [new THREE.Color(0xd5e3ed), new THREE.Color(0xc3d5e3), new THREE.Color(0x37524c)];

    const isClearZone = (x, z, pad = 0) => {
      if (Math.hypot(x - LANDMARKS.village.x, z - LANDMARKS.village.z) < 16 + pad) return true;
      if (Math.hypot(x - LANDMARKS.ruins.x, z - LANDMARKS.ruins.z) < 12 + pad) return true;
      if (Math.hypot(x - LANDMARKS.camp.x, z - LANDMARKS.camp.z) < 17 + pad) return true;
      if (Math.hypot(x - LANDMARKS.tugSpawn.x, z - LANDMARKS.tugSpawn.z) < 6) return true;
      if (x - z > 66) return true; // Keep Skandian ocean fjord clear
      return this._isNearTrail(x, z, 4.5 + pad);
    };

    const dummy = new THREE.Object3D();
    const trunkMats = [];
    const tierMats = [[], [], []];
    const tierCols = [[], [], []];
    const capMats = [[], [], []];

    let placedTrees = 0;
    let attempts = 0;
    while (placedTrees < treeTarget && attempts < 1400) {
      attempts++;
      const x = (this.rand() - 0.5) * 168;
      const z = (this.rand() - 0.5) * 168;
      if (Math.hypot(x, z) > 84 || isClearZone(x, z, 0.5)) continue;

      const y = getTerrainHeight(x, z);
      const scale = 0.8 + this.rand() * 0.95;
      const trunkH = 3.2 * scale;

      dummy.position.set(x, y + trunkH * 0.5, z);
      dummy.rotation.set(0, this.rand() * Math.PI * 2, 0);
      dummy.scale.set(scale, scale, scale);
      dummy.updateMatrix();
      trunkMats.push(dummy.matrix.clone());

      const col = pineColors[Math.floor(this.rand() * pineColors.length)];
      for (let t = 0; t < 3; t++) {
        const coneH = (3.4 - t * 0.45) * scale;
        const coneY = y + trunkH + t * (1.85 * scale) + 0.6 * scale;
        const rotY = this.rand() * Math.PI * 2;

        dummy.position.set(x, coneY, z);
        dummy.rotation.set(0, rotY, 0);
        dummy.scale.set(scale, scale, scale);
        dummy.updateMatrix();
        tierMats[t].push(dummy.matrix.clone());
        tierCols[t].push(col);

        dummy.position.set(x, coneY + coneH * 0.31, z);
        dummy.rotation.set(0, rotY, 0);
        dummy.scale.set(scale, scale, scale);
        dummy.updateMatrix();
        capMats[t].push(dummy.matrix.clone());
      }

      this.colliders.push({ x, z, r: 0.65 * scale, height: trunkH + 5 * scale, kind: 'tree', canopyR: 2.8 * scale });
      placedTrees++;
    }

    const trunkInst = createInstancedBatch(new THREE.CylinderGeometry(0.22, 0.38, 3.2, 8), barkMat, trunkMats, {
      castShadow: true
    });
    if (trunkInst) {
      this.envGroup.add(trunkInst);
      this.worldSolidMeshes.push(trunkInst);
    }
    for (let t = 0; t < 3; t++) {
      const coneR = 2.35 - t * 0.52;
      const coneH = 3.45 - t * 0.45;
      const pineInst = createInstancedBatch(new THREE.ConeGeometry(coneR, coneH, 7), pineMat, tierMats[t], {
        colors: tierCols[t],
        castShadow: true
      });
      const capInst = createInstancedBatch(new THREE.ConeGeometry(coneR * 0.72, coneH * 0.42, 7), snowCapMat, capMats[t]);
      if (pineInst) this.envGroup.add(pineInst);
      if (capInst) this.envGroup.add(capInst);
    }

    // Snowdrifts & Frosted Spruce Cover (instanced)
    const driftMats = [];
    const driftCols = [];
    let placedDrifts = 0;
    attempts = 0;
    while (placedDrifts < driftTarget && attempts < 600) {
      attempts++;
      const x = (this.rand() - 0.5) * 145;
      const z = (this.rand() - 0.5) * 145;
      if (Math.hypot(x - LANDMARKS.village.x, z - LANDMARKS.village.z) < 10) continue;
      if (Math.hypot(x - LANDMARKS.camp.x, z - LANDMARKS.camp.z) < 9) continue;
      if (x - z > 66) continue;

      const y = getTerrainHeight(x, z);
      const scale = 0.9 + this.rand() * 0.75;
      const col = driftColors[Math.floor(this.rand() * driftColors.length)];
      for (let i = 0; i < 3; i++) {
        dummy.position.set(
          x + (this.rand() - 0.5) * 0.9 * scale,
          y + 0.48 * scale,
          z + (this.rand() - 0.5) * 0.9 * scale
        );
        dummy.rotation.set(this.rand() * 0.3, this.rand() * Math.PI * 2, this.rand() * 0.3);
        dummy.scale.set(0.85 * scale, 0.85 * 0.62 * scale, 0.85 * scale);
        dummy.updateMatrix();
        driftMats.push(dummy.matrix.clone());
        driftCols.push(col);
      }
      this.stealthBushes.push({ x, z, r: 1.45 * scale });
      placedDrifts++;
    }
    const driftInst = createInstancedBatch(new THREE.DodecahedronGeometry(1, 0), driftMat, driftMats, {
      colors: driftCols,
      castShadow: true
    });
    if (driftInst) this.envGroup.add(driftInst);
  }

  _buildTrackingTrail(spec = MAP_REGISTRY[this.mapId] || MAP_REGISTRY.forest) {
    const steps = 38;
    for (let i = 0; i < steps; i++) {
      const t = i / (steps - 1);
      const p = this.raidCurve.getPoint(t);
      const next = this.raidCurve.getPoint(Math.min(1, t + 0.02));
      const yaw = Math.atan2(next.x - p.x, next.z - p.z);
      const side = i % 2 === 0 ? 1 : -1;
      const perpX = Math.cos(yaw) * side * 0.55;
      const perpZ = -Math.sin(yaw) * side * 0.55;

      this._createTrackMarker(p.x + perpX, p.z + perpZ, yaw, i % 3 === 0 ? 'hoof' : 'boot', false);
      if (spec.allowsForestClues) {
        if (i % 4 === 1) this._createTrackMarker(p.x - perpX * 1.4, p.z - perpZ * 1.4, yaw + 0.4, 'twig', false);
        else if (i % 4 === 3) this._createTrackMarker(p.x + perpX * 1.6, p.z + perpZ * 1.6, yaw, 'grass', false);
      }
    }
  }

  _createTrackMarker(x, z, yaw, kind = 'boot', isWildlife = false, crispInSnow = false, intoMissionGroup = false) {
    const y = getTerrainHeight(x, z);
    const g = new THREE.Group();
    g.position.set(x, y + 0.08, z);
    g.rotation.y = yaw;
    g.userData.mapId = this.mapId;

    const isSnowMap = this.mapId === 'skandia';
    const glowColor = isWildlife ? 0x62f2d2 : 0xf7c552;
    const baseSnowColor = 0x5c7388; // Crisp indented shadow color in snow!
    const glowMats = [];

    // Prevent forest twigs/grass from ever spawning on non-forest maps
    const safeKind = (kind === 'twig' || kind === 'grass') && this.mapId !== 'forest' ? 'boot' : kind;

    if (safeKind === 'boot' || safeKind === 'hoof') {
      const mat = new THREE.MeshBasicMaterial({
        map: safeKind === 'hoof' ? this.textures.hoofprint : this.textures.footprint,
        color: isSnowMap ? baseSnowColor : glowColor,
        transparent: true,
        opacity: isSnowMap ? (crispInSnow ? 0.62 : 0.42) : 0.14,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -2
      });
      const size = safeKind === 'hoof' ? 0.52 : 0.44;
      const decal = new THREE.Mesh(new THREE.PlaneGeometry(size, size), mat);
      decal.rotation.x = -Math.PI / 2;
      g.add(decal);
      glowMats.push(mat);
    } else if (safeKind === 'twig') {
      const stickMat = new THREE.MeshStandardMaterial({ color: 0x6e5132, emissive: glowColor, emissiveIntensity: 0.0, roughness: 0.9 });
      const s1 = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.03, 0.55, 4), stickMat);
      s1.rotation.z = Math.PI / 2;
      s1.rotation.y = 0.45;
      const s2 = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.028, 0.42, 4), stickMat);
      s2.rotation.z = Math.PI / 2;
      s2.rotation.y = -0.65;
      s2.position.set(0.14, 0.02, 0.06);
      g.add(s1, s2);
      glowMats.push(stickMat);
    } else if (safeKind === 'grass') {
      const tuftMat = new THREE.MeshStandardMaterial({ color: 0x5d7a42, emissive: glowColor, emissiveIntensity: 0.0, roughness: 0.85 });
      for (let i = 0; i < 4; i++) {
        const blade = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.48, 4), tuftMat);
        blade.position.set((i - 1.5) * 0.14, 0.16, (i % 2) * 0.12);
        blade.rotation.x = 0.55;
        blade.rotation.z = (i - 1.5) * 0.2;
        g.add(blade);
      }
      glowMats.push(tuftMat);
    }

    const moteMat = new THREE.SpriteMaterial({
      map: this.textures.glow,
      color: glowColor,
      transparent: true,
      opacity: 0,
      depthWrite: false
    });
    const mote = new THREE.Sprite(moteMat);
    mote.position.y = 0.45;
    mote.scale.set(0.9, 0.9, 1);
    g.add(mote);

    (intoMissionGroup ? this.missionGroup : this.tracksGroup).add(g);
    const entry = {
      mapId: this.mapId,
      group: g,
      glowMats,
      mote,
      moteMat,
      kind: safeKind,
      isWildlife,
      isSnowMap,
      crispInSnow,
      glowColor: new THREE.Color(glowColor),
      snowColor: new THREE.Color(baseSnowColor),
      phase: this.rand() * Math.PI * 2
    };
    this.trackEntries.push(entry);
    return entry;
  }

  addDynamicTrack(x, z, yaw, isWildlife = false, crispInSnow = false) {
    const cap = this.mapId === 'skandia' ? 75 : 48;
    if (this.dynamicTrackPool.length > cap) {
      const old = this.dynamicTrackPool.shift();
      if (old.group.parent) old.group.parent.remove(old.group);
      disposeObject3D(old.group, this.textures);
      const idx = this.trackEntries.indexOf(old);
      if (idx >= 0) this.trackEntries.splice(idx, 1);
    }
    const entry = this._createTrackMarker(x, z, yaw, isWildlife ? 'hoof' : 'boot', isWildlife, crispInSnow, false);
    this.dynamicTrackPool.push(entry);
  }

  _buildWildlife() {
    if (this.mapId !== 'forest') return;
    const spawns = [
      { cx: -22, cz: -20, r: 14, antlers: true },
      { cx: 14, cz: 26, r: 12, antlers: false }
    ];
    for (const sp of spawns) {
      const model = createDeerModel(sp.antlers);
      const x = sp.cx + sp.r;
      const z = sp.cz;
      model.root.position.set(x, getTerrainHeight(x, z), z);
      this.envGroup.add(model.root);
      this.deerList.push({
        mapId: this.mapId,
        model,
        cx: sp.cx,
        cz: sp.cz,
        r: sp.r,
        angle: this.rand() * Math.PI * 2,
        speed: 0.24 + this.rand() * 0.1,
        fleeTimer: 0,
        trackTimer: 0
      });
    }
  }

  _buildAmbientParticles(spec = MAP_REGISTRY[this.mapId] || MAP_REGISTRY.forest) {
    const count = 140;
    const geo = new THREE.BufferGeometry();
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      positions[i * 3] = (this.rand() - 0.5) * 140;
      positions[i * 3 + 1] = 1.5 + this.rand() * 14;
      positions[i * 3 + 2] = (this.rand() - 0.5) * 140;
    }
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    this.windParticlesMat = new THREE.PointsMaterial({
      map: this.textures.glow,
      color: spec.lighting.particleDay,
      size: spec.lighting.particleSizeDay,
      transparent: true,
      opacity: 0.55,
      depthWrite: false
    });
    this.windParticles = new THREE.Points(geo, this.windParticlesMat);
    this.atmosphereGroup.add(this.windParticles);
  }

  _buildRainSystem() {
    const dropCount = 420;
    const positions = new Float32Array(dropCount * 6);
    for (let i = 0; i < dropCount; i++) {
      const x = (this.rand() - 0.5) * 80;
      const y = this.rand() * 24;
      const z = (this.rand() - 0.5) * 80;
      positions[i * 6] = x;
      positions[i * 6 + 1] = y;
      positions[i * 6 + 2] = z;
      positions[i * 6 + 3] = x - 0.18;
      positions[i * 6 + 4] = y - 1.1;
      positions[i * 6 + 5] = z - 0.12;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    this.rainLines = new THREE.LineSegments(
      geo,
      new THREE.LineBasicMaterial({ color: 0xaec8d6, transparent: true, opacity: 0.42 })
    );
    this.rainLines.visible = false;
    this.atmosphereGroup.add(this.rainLines);
  }

  // --- Mission Set-Piece Helpers ---
  clearMissionProps() {
    while (this.missionGroup.children.length > 0) {
      const child = this.missionGroup.children[0];
      this.missionGroup.remove(child);
      disposeObject3D(child, this.textures);
    }
    for (const tr of this.missionTracks) {
      if (tr.group.parent) tr.group.parent.remove(tr.group);
      disposeObject3D(tr.group, this.textures);
      const idx = this.trackEntries.indexOf(tr);
      if (idx >= 0) this.trackEntries.splice(idx, 1);
    }
    this.missionTracks = [];

    for (const lg of this.missionLogs) {
      const idx = this.jumpLogs.indexOf(lg);
      if (idx >= 0) this.jumpLogs.splice(idx, 1);
    }
    this.missionLogs = [];

    for (const mc of this.missionColliders) {
      const idx = this.colliders.indexOf(mc);
      if (idx >= 0) this.colliders.splice(idx, 1);
    }
    this.missionColliders = [];

    for (const cf of this.missionCampfires) {
      const idx = this.campfires.indexOf(cf);
      if (idx >= 0) this.campfires.splice(idx, 1);
    }
    this.missionCampfires = [];

    for (const ref of this.missionArrowRefills) {
      const idx = this.arrowRefills.indexOf(ref);
      if (idx >= 0) this.arrowRefills.splice(idx, 1);
    }
    this.missionArrowRefills = [];

    // Remove mission-scoped stealth cover blinds so they never bleed across missions
    this.stealthBushes = this.stealthBushes.filter((b) => !b.isMissionCover);

    for (const cf of this.campfires) {
      cf.extinguished = false;
      cf.flame.visible = true;
      cf.light.visible = true;
    }

    this.missionTraps = [];
    this.missionShootTargets = [];
    this.warningBeacon = null;
    this.lookoutBridge = null;
    this.burningBridge = null;
    this.rockslideState = null;
    this.floatingCrates = [];
    this.smokePuffs = [];
    this.fogBoost = 0;
    this.windBoost = 0;
    this.weather = 'clear';
    this.lightningFlash = 0;
    if (this.rainLines) this.rainLines.visible = false;
  }

  setWeather(mode = 'clear') {
    this.weather = mode;
    if (this.rainLines) {
      this.rainLines.visible = mode === 'rain' || mode === 'storm';
    }
  }

  getFogSightMultiplier() {
    return Math.max(0.42, 1 - this.fogBoost * 24);
  }

  extinguishFire(cf) {
    if (!cf || cf.extinguished) return false;
    cf.extinguished = true;
    cf.flame.visible = false;
    cf.light.visible = false;
    cf.light.intensity = 0;
    return true;
  }

  addMissionTrackTrail(points) {
    const curve = new THREE.CatmullRomCurve3(
      points.map((p) => new THREE.Vector3(p.x, getTerrainHeight(p.x, p.z) + 0.08, p.z))
    );
    const steps = 28;
    const allowForestClues = this.mapId === 'forest';
    for (let i = 0; i < steps; i++) {
      const t = i / (steps - 1);
      const p = curve.getPoint(t);
      const next = curve.getPoint(Math.min(1, t + 0.03));
      const yaw = Math.atan2(next.x - p.x, next.z - p.z);
      const kind = allowForestClues ? (i % 3 === 1 ? 'twig' : i % 4 === 2 ? 'grass' : 'boot') : 'boot';
      const entry = this._createTrackMarker(p.x, p.z, yaw, kind, false, true, true);
      this.missionTracks.push(entry);
    }
  }

  spawnScoutCampsite(x, z) {
    const y = getTerrainHeight(x, z);
    const g = new THREE.Group();
    g.position.set(x, y, z);
    const bedroll = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.34, 1.5, 6), flatMat(0x475e41));
    bedroll.rotation.z = Math.PI / 2;
    bedroll.position.set(-0.9, 0.25, 0.4);
    const pack = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.45, 0.45), flatMat(0x5e4128));
    pack.position.set(0.8, 0.25, -0.5);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.12, 5, 8), flatMat(0x4f4e49));
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.08;
    const beacon = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: this.textures.glow, color: 0x7df5dc, transparent: true, opacity: 0.55, depthWrite: false })
    );
    beacon.position.y = 1.4;
    beacon.scale.set(1.6, 1.6, 1);
    g.add(bedroll, pack, ring, beacon);
    this.missionGroup.add(g);
    return { pos: new THREE.Vector3(x, y, z), beacon };
  }

  spawnHiddenMessage(x, z) {
    const y = getTerrainHeight(x, z);
    const g = new THREE.Group();
    g.position.set(x, y, z);
    const stump = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.72, 0.85, 7), flatMat(0x4d3827));
    stump.position.y = 0.42;
    const scroll = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.45, 6), flatMat(0xe8dcba));
    scroll.rotation.z = Math.PI / 2;
    scroll.position.y = 0.92;
    const seal = new THREE.Mesh(new THREE.SphereGeometry(0.07, 6, 6), flatMat(0xc4362e));
    seal.position.set(0, 0.96, 0.06);
    const glow = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: this.textures.glow, color: 0xf7d877, transparent: true, opacity: 0.72, depthWrite: false })
    );
    glow.position.y = 1.35;
    glow.scale.set(1.5, 1.5, 1);
    g.add(stump, scroll, seal, glow);
    this.missionGroup.add(g);
    return { pos: new THREE.Vector3(x, y, z), group: g, glow };
  }

  spawnWarningBeacon(x, z) {
    const y = getTerrainHeight(x, z);
    const g = new THREE.Group();
    g.position.set(x, y, z);
    const wood = flatMat(0x523924);
    for (const [px, pz] of [[-0.65, -0.65], [0.65, -0.65], [-0.65, 0.65], [0.65, 0.65]]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.15, 2.4, 5), wood);
      leg.position.set(px, 1.2, pz);
      g.add(leg);
    }
    const bowl = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 0.75, 0.65, 7), flatMat(0x3b3d3e));
    bowl.position.y = 2.45;
    const logs = new THREE.Mesh(new THREE.ConeGeometry(0.85, 0.95, 6), flatMat(0x3a2a1c));
    logs.position.y = 2.95;
    const flame = new THREE.Mesh(new THREE.ConeGeometry(1.1, 2.8, 6), new THREE.MeshBasicMaterial({ color: 0xff6a1a }));
    flame.position.y = 4.1;
    flame.visible = false;
    const light = new THREE.PointLight(0xff6b21, 0, 35, 1.4);
    light.position.y = 4.4;
    g.add(bowl, logs, flame, light);
    this.missionGroup.add(g);
    this.warningBeacon = { pos: new THREE.Vector3(x, y, z), flame, light, lit: false, sabotaged: false };
    return this.warningBeacon;
  }

  spawnCampTorches(positions) {
    for (const [rx, rz] of positions) {
      const safe = this.findSafeSpawn(rx, rz, 0.8);
      const tx = safe.x;
      const tz = safe.z;
      const y = getTerrainHeight(tx, tz);
      const g = new THREE.Group();
      g.position.set(tx, y, tz);
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, 1.85, 5), flatMat(0x4a3524));
      post.position.y = 0.92;
      const flame = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.75, 5), new THREE.MeshBasicMaterial({ color: 0xff9433 }));
      flame.position.y = 2.15;
      const light = new THREE.PointLight(0xff963b, 2.3, 18, 1.5);
      light.position.y = 2.35;
      g.add(post, flame, light);
      this.missionGroup.add(g);
      const cf = { group: g, flame, light, baseIntensity: 2.3, x: tx, y, z: tz, extinguished: false };
      this.campfires.push(cf);
      this.missionCampfires.push(cf);
    }
  }

  spawnBaronOutpost(x, z) {
    const safe = this.findSafeSpawn(x, z, 2.2);
    const y = getTerrainHeight(safe.x, safe.z);
    const g = new THREE.Group();
    g.position.set(safe.x, y, safe.z);
    const stone = new THREE.MeshStandardMaterial({ map: this.textures.stone, roughness: 0.92, flatShading: true });
    // Wide 8.8m open dispatch gate with zero invisible center blockers!
    const pL = new THREE.Mesh(new THREE.BoxGeometry(1.5, 5.4, 1.5), stone);
    pL.position.set(-4.4, 2.7, 0);
    const pR = new THREE.Mesh(new THREE.BoxGeometry(1.5, 5.4, 1.5), stone);
    pR.position.set(4.4, 2.7, 0);
    const banner = new THREE.Mesh(new THREE.BoxGeometry(9.2, 1.15, 0.35), flatMat(0x2a4f6e));
    banner.position.set(0, 4.9, 0);
    const beacon = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: this.textures.glow, color: 0x74d4ff, transparent: true, opacity: 0.85, depthWrite: false })
    );
    beacon.position.set(0, 6.4, 0);
    beacon.scale.set(3.4, 3.4, 1);
    g.add(pL, pR, banner, beacon);
    g.rotation.y = 0.75;
    this.missionGroup.add(g);
    return { pos: new THREE.Vector3(safe.x, y, safe.z), group: g };
  }

  spawnAmbushTraps(specs) {
    const spikeMat = flatMat(0x5c3e26);
    const ironTip = flatMat(0x9ca4ab, { metalness: 0.6, roughness: 0.35 });
    for (const [tx, tz] of specs) {
      const y = getTerrainHeight(tx, tz);
      const g = new THREE.Group();
      g.position.set(tx, y, tz);
      const base = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.28, 0.55), spikeMat);
      base.position.y = 0.14;
      g.add(base);
      for (let i = -2; i <= 2; i++) {
        const sp = new THREE.Mesh(new THREE.ConeGeometry(0.12, 1.05, 4), ironTip);
        sp.position.set(i * 0.45, 0.55, 0);
        sp.rotation.x = 0.35;
        g.add(sp);
      }
      g.rotation.y = 0.75;
      this.missionGroup.add(g);
      this.missionTraps.push({ x: tx, z: tz, r: 1.45, cooldown: 0 });
    }
  }

  spawnLookoutTowerAndBridge(rx, rz, onRopeSevered) {
    const safe = this.findSafeSpawn(rx, rz, 3.0);
    const x = safe.x;
    const z = safe.z;
    const y = getTerrainHeight(x, z);
    const g = new THREE.Group();
    g.position.set(x, y, z);
    const timber = new THREE.MeshStandardMaterial({ map: this.textures.bark, roughness: 0.94, flatShading: true });
    for (const [px, pz] of [[-1.8, -1.8], [1.8, -1.8], [-1.8, 1.8], [1.8, 1.8]]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 7.6, 6), timber);
      post.position.set(px, 3.8, pz);
      g.add(post);
    }
    const deck = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.4, 4.6), flatMat(0x63482d));
    deck.position.y = 6.2;
    const roof = new THREE.Mesh(new THREE.ConeGeometry(3.8, 2.2, 4), flatMat(0x4b3b29));
    roof.position.y = 9.4;
    roof.rotation.y = Math.PI / 4;
    g.add(deck, roof);
    this.missionGroup.add(g);

    // Place the reinforcement bridge cleanly on grounded, walkable terrain beside the lookout tower
    const bridgeSafe = this.findSafeSpawn(x - 7.5, z + 4.5, 2.6);
    const by = getTerrainHeight(bridgeSafe.x, bridgeSafe.z);
    const bridgeYaw = 0.55;
    const bridgeGroup = new THREE.Group();
    bridgeGroup.position.set(bridgeSafe.x, by, bridgeSafe.z);
    bridgeGroup.rotation.y = bridgeYaw;
    const plankDeck = new THREE.Mesh(new THREE.BoxGeometry(8.5, 0.35, 2.6), flatMat(0x6b4d31));
    plankDeck.position.y = 0.65;
    bridgeGroup.add(plankDeck);
    const anchorPost = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 3.8, 6), timber);
    anchorPost.position.set(3.8, 1.9, 0);
    bridgeGroup.add(anchorPost);

    const ropeLocalX = 3.0;
    const ropeLocalY = 2.05;
    const ropeLocalZ = 0;
    const ropeMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.14, 2.1, 6),
      new THREE.MeshStandardMaterial({ color: 0xe3b856, emissive: 0xd98e26, emissiveIntensity: 0.72 })
    );
    ropeMesh.position.set(ropeLocalX, ropeLocalY, ropeLocalZ);
    ropeMesh.rotation.z = 0.72;
    const ropeGlow = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: this.textures.glow, color: 0xffc857, transparent: true, opacity: 0.9, depthWrite: false })
    );
    ropeGlow.position.set(ropeLocalX, ropeLocalY + 0.15, ropeLocalZ);
    ropeGlow.scale.set(2.1, 2.1, 1);
    bridgeGroup.add(ropeMesh, ropeGlow);
    this.missionGroup.add(bridgeGroup);

    const ropeWorldX = bridgeSafe.x + ropeLocalX * Math.cos(bridgeYaw) + ropeLocalZ * Math.sin(bridgeYaw);
    const ropeWorldZ = bridgeSafe.z - ropeLocalX * Math.sin(bridgeYaw) + ropeLocalZ * Math.cos(bridgeYaw);
    const ropeGroundY = getTerrainHeight(ropeWorldX, ropeWorldZ);
    const ropeWorld = new THREE.Vector3(ropeWorldX, ropeGroundY + ropeLocalY, ropeWorldZ);
    const guardPostSafe = this.findSafeSpawn(x - 2.6, z + 2.4, 0.8);
    const towerGuardPos = new THREE.Vector3(
      guardPostSafe.x,
      getTerrainHeight(guardPostSafe.x, guardPostSafe.z),
      guardPostSafe.z
    );

    const bridgeState = {
      plankDeck,
      ropeMesh,
      ropeGlow,
      dropped: false,
      dropAnim: 0,
      ropePos: ropeWorld,
      ropeGroundPos: new THREE.Vector3(ropeWorldX, ropeGroundY, ropeWorldZ),
      towerPos: new THREE.Vector3(x, y, z),
      towerTopPos: towerGuardPos,
      severRope: () => {
        if (bridgeState.dropped) return false;
        bridgeState.dropped = true;
        ropeMesh.visible = false;
        ropeGlow.visible = false;
        const target = this.missionShootTargets.find((t) => t.id === 'bridge_rope');
        if (target) target.hit = true;
        if (onRopeSevered) onRopeSevered();
        return true;
      }
    };
    this.lookoutBridge = bridgeState;

    this.missionShootTargets.push({
      id: 'bridge_rope',
      mapId: this.mapId,
      pos: ropeWorld,
      radius: 1.65,
      hit: false,
      onHit: () => {
        bridgeState.severRope();
      }
    });
    return bridgeState;
  }

  spawnStolenWagon(x, z) {
    const y = getTerrainHeight(x, z);
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.y = 0.6;
    const timber = flatMat(0x5b4129);
    const canvas = flatMat(0xa59a7f);
    const bed = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.9, 1.9), timber);
    bed.position.y = 0.95;
    const canopy = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.95, 3.3, 7, 1, false, 0, Math.PI), canvas);
    canopy.rotation.z = Math.PI / 2;
    canopy.position.y = 1.45;
    g.add(bed, canopy);
    const wGeo = new THREE.TorusGeometry(0.48, 0.08, 5, 10);
    for (const [wx, wz] of [[-1.1, 1.0], [1.1, 1.0], [-1.1, -1.0], [1.1, -1.0]]) {
      const wheel = new THREE.Mesh(wGeo, timber);
      wheel.position.set(wx, 0.5, wz);
      g.add(wheel);
    }
    const glow = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: this.textures.glow, color: 0x7ef2d4, transparent: true, opacity: 0.65, depthWrite: false })
    );
    glow.position.y = 2.9;
    glow.scale.set(2.2, 2.2, 1);
    g.add(glow);
    this.missionGroup.add(g);
    const col = { x, z, r: 2.0, height: 2.5, kind: 'building' };
    this.colliders.push(col);
    this.missionColliders.push(col);
    return { pos: new THREE.Vector3(x, y, z), glow };
  }

  spawnRiverBridge(rx, rz, yaw, withSabotageRopes = false, onRopeHit = null) {
    const safe = this.findSafeSpawn(rx, rz, 3.0);
    const x = safe.x;
    const z = safe.z;
    const y = getTerrainHeight(x, z);
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.y = yaw;
    const timber = flatMat(0x63482d);
    const river = new THREE.Mesh(
      new THREE.PlaneGeometry(5.5, 24),
      new THREE.MeshStandardMaterial({ color: 0x264654, roughness: 0.25, metalness: 0.35, transparent: true, opacity: 0.85 })
    );
    river.rotation.x = -Math.PI / 2;
    river.position.y = 0.08;
    g.add(river);

    const deckGroup = new THREE.Group();
    const deck = new THREE.Mesh(new THREE.BoxGeometry(9.6, 0.42, 3.6), timber);
    deck.position.y = 0.95;
    deckGroup.add(deck);
    for (const side of [-1.65, 1.65]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(9.6, 0.14, 0.14), timber);
      rail.position.set(0, 1.85, side);
      deckGroup.add(rail);
      for (const px of [-4.2, 0, 4.2]) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 2.3, 5), timber);
        post.position.set(px, 1.15, side);
        deckGroup.add(post);
      }
    }
    g.add(deckGroup);

    const ropeObjects = [];
    let oilFlame = null;
    if (withSabotageRopes) {
      oilFlame = new THREE.Mesh(new THREE.ConeGeometry(1.3, 2.2, 6), new THREE.MeshBasicMaterial({ color: 0xff7b24 }));
      oilFlame.position.set(0, 2.0, 0);
      oilFlame.visible = false;
      deckGroup.add(oilFlame);
      const ropeOffsets = [
        { id: 'bridge_rope_1', label: 'North Support Rope', x: 3.4, y: 2.15, z: -1.65 },
        { id: 'bridge_rope_2', label: 'South Support Rope', x: 3.4, y: 2.15, z: 1.65 }
      ];
      const cosY = Math.cos(yaw);
      const sinY = Math.sin(yaw);
      for (const ro of ropeOffsets) {
        const ropeMesh = new THREE.Mesh(
          new THREE.CylinderGeometry(0.14, 0.14, 2.1, 6),
          new THREE.MeshStandardMaterial({ color: 0xf2c85b, emissive: 0xd98e26, emissiveIntensity: 0.75 })
        );
        ropeMesh.position.set(ro.x, ro.y, ro.z);
        ropeMesh.rotation.z = 0.55;
        const glow = new THREE.Sprite(
          new THREE.SpriteMaterial({ map: this.textures.glow, color: 0xffc857, transparent: true, opacity: 0.9, depthWrite: false })
        );
        glow.position.set(ro.x, ro.y + 0.15, ro.z);
        glow.scale.set(1.9, 1.9, 1);
        deckGroup.add(ropeMesh, glow);

        const wx = x + ro.x * cosY + ro.z * sinY;
        const wz = z - ro.x * sinY + ro.z * cosY;
        const wy = getTerrainHeight(wx, wz);
        const worldPos = new THREE.Vector3(wx, wy + ro.y, wz);
        const ropeEntry = {
          id: ro.id,
          label: ro.label,
          mesh: ropeMesh,
          glow,
          pos: worldPos,
          groundPos: new THREE.Vector3(wx, wy, wz),
          cut: false,
          sever: () => {
            if (ropeEntry.cut) return false;
            ropeEntry.cut = true;
            ropeMesh.visible = false;
            glow.visible = false;
            const target = this.missionShootTargets.find((t) => t.id === ro.id);
            if (target) target.hit = true;
            if (onRopeHit) onRopeHit(ro.id);
            return true;
          }
        };
        ropeObjects.push(ropeEntry);
        this.missionShootTargets.push({
          id: ro.id,
          mapId: this.mapId,
          pos: worldPos,
          radius: 1.55,
          hit: false,
          onHit: () => {
            ropeEntry.sever();
          }
        });
      }
    }
    this.missionGroup.add(g);
    const state = { pos: new THREE.Vector3(x, y, z), deckGroup, oilFlame, oilPlaced: false, ropes: ropeObjects, collapsed: false, collapseAnim: 0 };
    if (withSabotageRopes) this.burningBridge = state;
    return state;
  }

  /** Spawns tactical mission-scoped stealth cover clusters (e.g., snowdrifts/pine blinds for Mission 8). */
  spawnMissionCoverBlinds(coords) {
    const coverMat = this.mapId === 'skandia'
      ? flatMat(0x37524c)
      : this.mapId === 'castle'
      ? flatMat(0x4b4f54)
      : flatMat(0x355331);
    const capMat = this.mapId === 'skandia' ? flatMat(0xdce9f2) : flatMat(0x416036);

    for (const [rx, rz, radius = 2.1] of coords) {
      const safe = this.findSafeSpawn(rx, rz, 1.4);
      const y = getTerrainHeight(safe.x, safe.z);
      const g = new THREE.Group();
      g.position.set(safe.x, y, safe.z);
      const base = new THREE.Mesh(new THREE.DodecahedronGeometry(radius * 0.62, 0), coverMat);
      base.position.y = 0.55;
      base.scale.set(1.25, 0.72, 1.15);
      const cap = new THREE.Mesh(new THREE.DodecahedronGeometry(radius * 0.45, 0), capMat);
      cap.position.set(0.18, 0.85, -0.1);
      cap.scale.set(1.1, 0.55, 1.0);
      g.add(base, cap);
      this.missionGroup.add(g);
      const bush = { x: safe.x, z: safe.z, r: radius, isMissionCover: true };
      this.stealthBushes.push(bush);
    }
  }

  spawnWargalCanyon() {
    const stoneMat = new THREE.MeshStandardMaterial({ map: this.textures.stone, roughness: 0.95, flatShading: true });
    const wallSpecs = [
      [-26, 17, 7, 6.2, 4.5], [-16, 25, 7, 5.8, 4.2],
      [-18, 8, 6.5, 6.5, 4.2], [-6, 19, 6.5, 6.0, 4.5],
      [-5, -2, 6.5, 6.8, 4.5], [7, 10, 6.5, 6.2, 4.4],
      [8, -14, 7.2, 6.5, 4.6], [19, -2, 7.2, 6.2, 4.6],
      [21, -26, 7.5, 6.8, 4.8], [31, -15, 7.0, 6.4, 4.6]
    ];
    for (const [wx, wz, w, h, d] of wallSpecs) {
      const wy = getTerrainHeight(wx, wz);
      const cliff = new THREE.Mesh(new THREE.DodecahedronGeometry(Math.max(w, d) * 0.55, 0), stoneMat);
      cliff.position.set(wx, wy + h * 0.4, wz);
      cliff.scale.set(1.15, h / 4.2, 0.95);
      cliff.castShadow = true;
      this.missionGroup.add(cliff);
      const col = { x: wx, z: wz, r: Math.max(w, d) * 0.42, height: h, kind: 'rock' };
      this.colliders.push(col);
      this.missionColliders.push(col);
    }
    const exSafe = this.findSafeSpawn(29, -25, 2.0);
    const ex = exSafe.x;
    const ez = exSafe.z;
    const ey = getTerrainHeight(ex, ez);
    const exitBeacon = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: this.textures.glow, color: 0x7ef2a6, transparent: true, opacity: 0.8, depthWrite: false })
    );
    exitBeacon.position.set(ex, ey + 2.4, ez);
    exitBeacon.scale.set(2.8, 2.8, 1);
    this.missionGroup.add(exitBeacon);
    return { exitPos: new THREE.Vector3(ex, ey, ez) };
  }

  spawnFarmsteadDefenses() {
    // Positioned cleanly inside playable bounds on ALL maps (including Castle Redmont) & directly visible!
    const timber = flatMat(0x6c4c2e);
    const bannerMat = flatMat(0x2f5e3b);
    const fSafe = this.findSafeSpawn(-40, 41, 2.6);
    const fencePos = new THREE.Vector3(fSafe.x, getTerrainHeight(fSafe.x, fSafe.z), fSafe.z);
    const fg = new THREE.Group();
    fg.position.copy(fencePos);
    fg.rotation.y = 0.72;
    for (let i = -4; i <= 4; i++) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.19, 2.2, 6), timber);
      post.position.set(i * 1.15, 1.1, 0);
      post.castShadow = true;
      fg.add(post);
    }
    const rail1 = new THREE.Mesh(new THREE.BoxGeometry(9.6, 0.22, 0.22), timber);
    rail1.position.y = 1.65;
    const rail2 = new THREE.Mesh(new THREE.BoxGeometry(9.6, 0.22, 0.22), timber);
    rail2.position.y = 0.85;
    // Defensive Redmont pennants & subtle beacon so the rear fence is unmistakable!
    for (const sx of [-4.6, 4.6]) {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 3.8, 5), timber);
      pole.position.set(sx, 1.9, 0);
      const flag = new THREE.Mesh(new THREE.BoxGeometry(0.85, 1.1, 0.08), bannerMat);
      flag.position.set(sx + 0.42, 3.1, 0);
      fg.add(pole, flag);
    }
    const fenceGlow = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: this.textures.glow, color: 0x82e89d, transparent: true, opacity: 0.65, depthWrite: false })
    );
    fenceGlow.position.set(0, 3.1, 0);
    fenceGlow.scale.set(2.4, 2.4, 1);
    fg.add(rail1, rail2, fenceGlow);
    this.missionGroup.add(fg);

    // Flush grounded timber lookout pad (never clips Will's legs!) + arrow resupply crate
    const padSafe = this.findSafeSpawn(-32, 33, 2.0);
    const deck = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.12, 4.4), flatMat(0x5c4631));
    deck.position.set(padSafe.x, getTerrainHeight(padSafe.x, padSafe.z) + 0.06, padSafe.z);
    deck.receiveShadow = true;
    this.missionGroup.add(deck);
    this.addMissionArrowRefill(-35, 36);
    return { fencePos };
  }

  spawnShadowCitadel(onBeaconHit) {
    const c = LANDMARKS.camp;
    const stoneMat = new THREE.MeshStandardMaterial({ map: this.textures.stone, roughness: 0.93, flatShading: true });
    const towerOffsets = [
      { dx: -12, dz: 10, beaconId: 'citadel_beacon_1' },
      { dx: 12, dz: -10, beaconId: 'citadel_beacon_2' },
      { dx: -12, dz: -11, beaconId: null },
      { dx: 12, dz: 9, beaconId: null }
    ];
    const beacons = [];
    for (const t of towerOffsets) {
      const tSafe = this.findSafeSpawn(c.x + t.dx, c.z + t.dz, 2.2);
      const tx = tSafe.x;
      const tz = tSafe.z;
      const ty = getTerrainHeight(tx, tz);
      const tw = new THREE.Group();
      tw.position.set(tx, ty, tz);
      const base = new THREE.Mesh(new THREE.BoxGeometry(3.4, 6.8, 3.4), stoneMat);
      base.position.y = 3.4;
      tw.add(base);
      if (t.beaconId) {
        const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.6, 0.5, 6), flatMat(0x3a3b3d));
        bowl.position.y = 7.05;
        const flame = new THREE.Mesh(new THREE.ConeGeometry(0.85, 1.9, 6), new THREE.MeshBasicMaterial({ color: 0xff8c2b }));
        flame.position.y = 8.1;
        const glow = new THREE.Sprite(
          new THREE.SpriteMaterial({ map: this.textures.glow, color: 0xffb347, transparent: true, opacity: 0.9, depthWrite: false })
        );
        glow.position.y = 8.3;
        glow.scale.set(2.8, 2.8, 1);
        const light = new THREE.PointLight(0xff8c33, 3.2, 28, 1.4);
        light.position.y = 8.4;
        tw.add(bowl, flame, glow, light);
        const worldPos = new THREE.Vector3(tx, ty + 8.1, tz);
        const bObj = { id: t.beaconId, pos: worldPos, flame, glow, light, disabled: false };
        beacons.push(bObj);
        this.missionShootTargets.push({
          id: t.beaconId,
          mapId: this.mapId,
          pos: worldPos,
          radius: 1.5,
          hit: false,
          onHit: () => {
            bObj.disabled = true;
            flame.visible = false;
            glow.visible = false;
            light.intensity = 0;
            if (onBeaconHit) onBeaconHit(t.beaconId);
          }
        });
      }
      this.missionGroup.add(tw);
      const col = { x: tx, z: tz, r: 2.0, height: 7.0, kind: 'ruin' };
      this.colliders.push(col);
      this.missionColliders.push(col);
    }

    const trapCoords = [[c.x - 8, c.z + 5], [c.x - 3, c.z + 7], [c.x + 6, c.z + 4]];
    for (const [px, pz] of trapCoords) {
      const py = getTerrainHeight(px, pz);
      const plate = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.12, 1.7), flatMat(0x555852));
      plate.position.set(px, py + 0.06, pz);
      const glow = new THREE.Sprite(
        new THREE.SpriteMaterial({ map: this.textures.glow, color: 0xff6b57, transparent: true, opacity: 0.0, depthWrite: false })
      );
      glow.position.set(px, py + 0.55, pz);
      glow.scale.set(1.8, 1.8, 1);
      this.missionGroup.add(plate, glow);
      this.missionTraps.push({ x: px, z: pz, r: 1.15, hidden: true, triggered: false, glow, cooldown: 0 });
    }
    return { beacons };
  }

  /** Mission 13: 3 Unlit Coastal Signal Beacons (lightable via flint [G] OR Longbow fire-arrow!) */
  spawnSignalBeacons(coords, onBeaconLit) {
    const beacons = [];
    const wood = flatMat(0x523924);
    const iron = flatMat(0x3a3d40);
    coords.forEach(([rx, rz], idx) => {
      const safe = this.findSafeSpawn(rx, rz, 2.0);
      const y = getTerrainHeight(safe.x, safe.z);
      const g = new THREE.Group();
      g.position.set(safe.x, y, safe.z);

      for (const [px, pz] of [[-0.65, -0.65], [0.65, -0.65], [-0.65, 0.65], [0.65, 0.65]]) {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 2.2, 5), wood);
        leg.position.set(px, 1.1, pz);
        g.add(leg);
      }
      const bowl = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 0.78, 0.65, 7), iron);
      bowl.position.y = 2.35;
      const pyre = new THREE.Mesh(new THREE.ConeGeometry(0.85, 0.9, 6), flatMat(0x3a2a1c));
      pyre.position.y = 2.85;
      const flame = new THREE.Mesh(new THREE.ConeGeometry(1.15, 2.7, 6), new THREE.MeshBasicMaterial({ color: 0xff7b1f }));
      flame.position.y = 3.95;
      flame.visible = false;
      const light = new THREE.PointLight(0xff8029, 0, 32, 1.4);
      light.position.y = 4.2;
      const guideGlow = new THREE.Sprite(
        new THREE.SpriteMaterial({ map: this.textures.glow, color: 0x7ef5dc, transparent: true, opacity: 0.7, depthWrite: false })
      );
      guideGlow.position.y = 3.4;
      guideGlow.scale.set(2.2, 2.2, 1);

      g.add(bowl, pyre, flame, light, guideGlow);
      this.missionGroup.add(g);

      const id = `signal_beacon_${idx + 1}`;
      const pos = new THREE.Vector3(safe.x, y, safe.z);
      const entry = {
        id,
        label: `Coastal Beacon ${idx + 1}`,
        pos,
        flame,
        light,
        guideGlow,
        lit: false,
        ignite(byArrow = false) {
          if (this.lit) return false;
          this.lit = true;
          this.flame.visible = true;
          this.light.intensity = 3.8;
          this.guideGlow.visible = false;
          if (onBeaconLit) onBeaconLit(this, byArrow);
          return true;
        }
      };
      beacons.push(entry);

      // Also allow lighting from range with a Longbow fire-arrow!
      this.missionShootTargets.push({
        id,
        mapId: this.mapId,
        pos: new THREE.Vector3(safe.x, y + 2.6, safe.z),
        radius: 2.0,
        hit: false,
        onHit: () => {
          entry.ignite(true);
        }
      });
    });
    return beacons;
  }

  /** Mission 17: Snowy Outpost Central War Table with Stealable Sea Chart */
  spawnSeaChartTable(rx, rz) {
    const safe = this.findSafeSpawn(rx, rz, 2.0);
    const y = getTerrainHeight(safe.x, safe.z);
    const g = new THREE.Group();
    g.position.set(safe.x, y, safe.z);

    const timber = flatMat(0x5b4129);
    const table = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.95, 1.3), timber);
    table.position.y = 0.48;
    table.castShadow = true;
    const chart = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.06, 0.9), flatMat(0xe8dcba));
    chart.position.set(0, 0.98, 0);
    const lantern = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.28, 6), new THREE.MeshBasicMaterial({ color: 0xffd27a }));
    lantern.position.set(0.75, 1.12, -0.35);
    const glow = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: this.textures.glow, color: 0xf7d877, transparent: true, opacity: 0.78, depthWrite: false })
    );
    glow.position.y = 1.65;
    glow.scale.set(2.0, 2.0, 1);

    g.add(table, chart, lantern, glow);
    this.missionGroup.add(g);
    return { pos: new THREE.Vector3(safe.x, y, safe.z), chart, glow };
  }

  /** Mission 18: Castle Redmont Outer Gate Barricade & Banner Defense Point */
  spawnCastleGateDefense() {
    const safe = this.findSafeSpawn(-38, 39, 2.5);
    const y = getTerrainHeight(safe.x, safe.z);
    const g = new THREE.Group();
    g.position.set(safe.x, y, safe.z);
    g.rotation.y = 0.74;

    const stone = new THREE.MeshStandardMaterial({ map: this.textures.stone, roughness: 0.92, flatShading: true });
    const timber = flatMat(0x634529);
    const bannerMat = flatMat(0x2d5e3b);

    const pL = new THREE.Mesh(new THREE.BoxGeometry(1.6, 5.2, 1.6), stone);
    pL.position.set(-4.2, 2.6, 0);
    const pR = new THREE.Mesh(new THREE.BoxGeometry(1.6, 5.2, 1.6), stone);
    pR.position.set(4.2, 2.6, 0);
    const beam = new THREE.Mesh(new THREE.BoxGeometry(9.6, 0.9, 1.2), timber);
    beam.position.set(0, 4.8, 0);
    const gateBar = new THREE.Mesh(new THREE.BoxGeometry(7.2, 1.6, 0.35), timber);
    gateBar.position.set(0, 0.85, 0);
    const banner = new THREE.Mesh(new THREE.BoxGeometry(1.4, 2.5, 0.12), bannerMat);
    banner.position.set(0, 3.3, 0.65);

    g.add(pL, pR, beam, gateBar, banner);
    this.missionGroup.add(g);

    // Nearby mission-scoped arrow refill crate so defender never soft-locks across 3 waves
    this.addMissionArrowRefill(-26, 28);
    return { gatePos: new THREE.Vector3(safe.x, y, safe.z) };
  }

  addMissionArrowRefill(rx, rz) {
    const safe = this.findSafeSpawn(rx, rz, 1.2);
    const y = getTerrainHeight(safe.x, safe.z);
    const g = new THREE.Group();
    g.position.set(safe.x, y, safe.z);

    const crate = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.65, 0.75), flatMat(0x6d4f2e));
    crate.position.y = 0.32;
    crate.castShadow = true;
    g.add(crate);

    for (let i = -2; i <= 2; i++) {
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.75, 4), flatMat(0xa9c99b));
      shaft.position.set(i * 0.1, 0.8, 0);
      shaft.rotation.z = i * 0.09;
      g.add(shaft);
    }

    this.missionGroup.add(g);
    const entry = { group: g, pos: new THREE.Vector3(safe.x, y, safe.z), used: false };
    this.arrowRefills.push(entry);
    this.missionArrowRefills.push(entry);
    return entry;
  }

  /** Spawns a short-lived mist/smoke burst (e.g. when extinguishing a wall lantern or triggering a rockslide). */
  spawnSmokePuff(worldPos, colorHex = 0xc8d8e6, scale = 2.2) {
    const mat = new THREE.SpriteMaterial({
      map: this.textures.glow,
      color: colorHex,
      transparent: true,
      opacity: 0.85,
      depthWrite: false
    });
    const sprite = new THREE.Sprite(mat);
    sprite.position.copy(worldPos);
    sprite.scale.set(scale, scale, 1);
    this.missionGroup.add(sprite);
    this.smokePuffs.push({ sprite, mat, age: 0, maxAge: 1.1, baseScale: scale });
  }

  /** Mission 19: 4 Bandit Tripwires / Snares along the supply path (disarmable via [G] or ranged shot). */
  spawnTripwireSnares(coords, onDisarm) {
    const snares = [];
    const stakeMat = flatMat(0x5b4128);
    const wireMat = new THREE.MeshStandardMaterial({
      color: 0xd8c99a,
      emissive: 0x62f2d2,
      emissiveIntensity: 0.25,
      roughness: 0.7
    });
    const ironMat = flatMat(0x889098, { metalness: 0.55, roughness: 0.4 });

    coords.forEach(([rx, rz], idx) => {
      const safe = this.findSafeSpawn(rx, rz, 1.8);
      const y = getTerrainHeight(safe.x, safe.z);
      const g = new THREE.Group();
      g.position.set(safe.x, y, safe.z);
      g.rotation.y = 0.75 + idx * 0.2;

      const stakeL = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 0.95, 5), stakeMat);
      stakeL.position.set(-1.35, 0.42, 0);
      const stakeR = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 0.95, 5), stakeMat);
      stakeR.position.set(1.35, 0.42, 0);
      const wire = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 2.7, 5), wireMat.clone());
      wire.rotation.z = Math.PI / 2;
      wire.position.set(0, 0.32, 0);
      const coil = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.07, 5, 8), ironMat);
      coil.rotation.x = Math.PI / 2;
      coil.position.set(0, 0.1, 0);

      const glow = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: this.textures.glow,
          color: 0x7ef5dc,
          transparent: true,
          opacity: 0.45,
          depthWrite: false
        })
      );
      glow.position.set(0, 0.95, 0);
      glow.scale.set(1.9, 1.9, 1);

      g.add(stakeL, stakeR, wire, coil, glow);
      this.missionGroup.add(g);

      const id = `snare_${idx + 1}`;
      const pos = new THREE.Vector3(safe.x, y, safe.z);
      const entry = {
        id,
        label: `Tripwire Snare ${idx + 1}`,
        pos,
        group: g,
        wire,
        glow,
        disarmed: false,
        tripped: false,
        disarm: (method = 'interact') => {
          if (entry.disarmed) return false;
          entry.disarmed = true;
          if (method === 'tripped') entry.tripped = true;
          wire.visible = false;
          glow.visible = false;
          stakeL.rotation.z = 0.7;
          stakeR.rotation.z = -0.7;
          this.spawnSmokePuff(new THREE.Vector3(safe.x, y + 0.6, safe.z), method === 'tripped' ? 0xff8a6b : 0x7ef5dc, 1.8);
          if (onDisarm) onDisarm(entry, method);
          return true;
        }
      };
      snares.push(entry);

      // Allow safely disarming a snare by shooting its anchor stake from range!
      this.missionShootTargets.push({
        id,
        mapId: this.mapId,
        pos: new THREE.Vector3(safe.x, y + 0.55, safe.z),
        radius: 1.3,
        hit: false,
        onHit: () => {
          entry.disarm('ranged');
        }
      });
    });

    return snares;
  }

  /** Mission 20: 5 Enemy Wall Lanterns (extinguishable with water/smoke arrows OR stealth [G] interaction). */
  spawnWallLanterns(coords, onExtinguish) {
    const lanterns = [];
    const postMat = flatMat(0x3a3e44);
    const cageMat = flatMat(0x282b30, { metalness: 0.4, roughness: 0.55 });

    coords.forEach(([rx, rz], idx) => {
      const safe = this.findSafeSpawn(rx, rz, 1.8);
      const y = getTerrainHeight(safe.x, safe.z);
      const g = new THREE.Group();
      g.position.set(safe.x, y, safe.z);

      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.15, 2.75, 6), postMat);
      post.position.y = 1.38;
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.12, 0.12), postMat);
      arm.position.set(0.32, 2.65, 0);
      const cage = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.2, 0.5, 6), cageMat);
      cage.position.set(0.62, 2.32, 0);
      const flame = new THREE.Mesh(
        new THREE.ConeGeometry(0.2, 0.42, 6),
        new THREE.MeshBasicMaterial({ color: 0xffb347 })
      );
      flame.position.set(0.62, 2.34, 0);
      const glow = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: this.textures.glow,
          color: 0xffc864,
          transparent: true,
          opacity: 0.85,
          depthWrite: false
        })
      );
      glow.position.set(0.62, 2.4, 0);
      glow.scale.set(2.1, 2.1, 1);
      const light = new THREE.PointLight(0xffa642, 2.5, 19, 1.5);
      light.position.set(0.62, 2.45, 0);

      g.add(post, arm, cage, flame, glow, light);
      this.missionGroup.add(g);

      const cf = { group: g, flame, light, baseIntensity: 2.5, x: safe.x, y, z: safe.z, extinguished: false };
      this.campfires.push(cf);
      this.missionCampfires.push(cf);

      const id = `wall_lantern_${idx + 1}`;
      const pos = new THREE.Vector3(safe.x, y, safe.z);
      const entry = {
        id,
        label: `Rampart Lantern ${idx + 1}`,
        pos,
        campfire: cf,
        flame,
        glow,
        light,
        extinguished: false,
        extinguish: (byArrow = false) => {
          if (entry.extinguished) return false;
          entry.extinguished = true;
          this.extinguishFire(cf);
          glow.visible = false;
          this.spawnSmokePuff(new THREE.Vector3(safe.x + 0.62, y + 2.35, safe.z), byArrow ? 0x8cd4f5 : 0xb8c8d4, 2.6);
          if (onExtinguish) onExtinguish(entry, byArrow);
          return true;
        }
      };
      lanterns.push(entry);

      this.missionShootTargets.push({
        id,
        mapId: this.mapId,
        pos: new THREE.Vector3(safe.x + 0.62, y + 2.35, safe.z),
        radius: 1.4,
        hit: false,
        onHit: () => {
          entry.extinguish(true);
        }
      });
    });

    return lanterns;
  }

  /** Mission 21: Controlled Rockslide Anchor overlooking Wargal Pass choke point. */
  spawnRockslideTrigger(rx, rz, onTrigger) {
    const safe = this.findSafeSpawn(rx, rz, 2.2);
    const y = getTerrainHeight(safe.x, safe.z);
    const g = new THREE.Group();
    g.position.set(safe.x, y, safe.z);

    const rockMat = new THREE.MeshStandardMaterial({ map: this.textures.stone, roughness: 0.94, flatShading: true });
    const braceMat = new THREE.MeshStandardMaterial({ color: 0xe3b856, emissive: 0xd98e26, emissiveIntensity: 0.65 });

    const bouldersGroup = new THREE.Group();
    const boulderOffsets = [
      [0, 3.6, 0, 1.35],
      [-1.4, 3.2, 0.7, 1.1],
      [1.3, 3.4, -0.6, 1.15],
      [0.3, 4.7, 0.3, 1.0],
      [-0.8, 4.4, -0.8, 0.95]
    ];
    for (const [bx, by, bz, br] of boulderOffsets) {
      const m = new THREE.Mesh(new THREE.DodecahedronGeometry(br, 0), rockMat);
      m.position.set(bx, by, bz);
      m.castShadow = true;
      bouldersGroup.add(m);
    }

    const brace = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 3.4, 6), braceMat);
    brace.position.set(0, 1.65, 1.1);
    brace.rotation.x = 0.35;
    const glow = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: this.textures.glow,
        color: 0xffcc5c,
        transparent: true,
        opacity: 0.88,
        depthWrite: false
      })
    );
    glow.position.set(0, 2.2, 1.1);
    glow.scale.set(2.4, 2.4, 1);

    g.add(bouldersGroup, brace, glow);
    this.missionGroup.add(g);

    const state = {
      id: 'rockslide_brace',
      pos: new THREE.Vector3(safe.x, y, safe.z),
      bouldersGroup,
      brace,
      glow,
      triggered: false,
      dropAnim: 0,
      trigger: (byArrow = false) => {
        if (state.triggered) return false;
        state.triggered = true;
        brace.visible = false;
        glow.visible = false;
        this.spawnSmokePuff(new THREE.Vector3(safe.x, y + 1.8, safe.z), 0xd8ccb4, 4.8);
        if (onTrigger) onTrigger(byArrow);
        return true;
      }
    };
    this.rockslideState = state;

    this.missionShootTargets.push({
      id: 'rockslide_brace',
      mapId: this.mapId,
      pos: new THREE.Vector3(safe.x, y + 2.2, safe.z + 1.0),
      radius: 1.8,
      hit: false,
      onHit: () => {
        state.trigger(true);
      }
    });

    return state;
  }

  /** Mission 22: 3 Floating Shore Supply Crates safely inside walkable Skandian shoreline bounds. */
  spawnShoreSupplyCrates(coords, onRecover) {
    const crates = [];
    const woodMat = flatMat(0x755230);
    const bandMat = flatMat(0xd6b050, { metalness: 0.45, roughness: 0.4 });

    coords.forEach(([rx, rz], idx) => {
      const safe = this.findSafeSpawn(rx, rz, 1.6);
      const y = getTerrainHeight(safe.x, safe.z);
      const g = new THREE.Group();
      g.position.set(safe.x, y + 0.18, safe.z);

      const box = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.95, 1.05), woodMat);
      box.position.y = 0.48;
      box.castShadow = true;
      const band = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.14, 1.12), bandMat);
      band.position.y = 0.55;
      const glow = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: this.textures.glow,
          color: 0x7ef2e0,
          transparent: true,
          opacity: 0.78,
          depthWrite: false
        })
      );
      glow.position.y = 1.65;
      glow.scale.set(2.1, 2.1, 1);

      g.add(box, band, glow);
      this.missionGroup.add(g);

      const entry = {
        id: `shore_crate_${idx + 1}`,
        label: `Supply Crate ${idx + 1}`,
        pos: new THREE.Vector3(safe.x, y, safe.z),
        baseY: y + 0.18,
        phase: idx * 1.9,
        group: g,
        recovered: false,
        recover: () => {
          if (entry.recovered) return false;
          entry.recovered = true;
          g.visible = false;
          if (onRecover) onRecover(entry);
          return true;
        }
      };
      crates.push(entry);
      this.floatingCrates.push(entry);
    });
    return crates;
  }

  /** Mission 23: Tug Ride Checkpoints along the Redmont Forest trail. */
  spawnRideCheckpoints(coords) {
    const checkpoints = [];
    const postMat = flatMat(0x5e4328);
    const flagMat = flatMat(0x3a6e47);

    coords.forEach(([rx, rz], idx) => {
      const safe = this.findSafeSpawn(rx, rz, 2.0);
      const y = getTerrainHeight(safe.x, safe.z);
      const g = new THREE.Group();
      g.position.set(safe.x, y, safe.z);
      g.rotation.y = 0.78;

      for (const sx of [-2.4, 2.4]) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 3.6, 5), postMat);
        post.position.set(sx, 1.8, 0);
        const pennant = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.55, 0.08), flagMat);
        pennant.position.set(sx + (sx < 0 ? 0.42 : -0.42), 3.25, 0);
        g.add(post, pennant);
      }

      const glow = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: this.textures.glow,
          color: 0xf7d877,
          transparent: true,
          opacity: idx === 0 ? 0.85 : 0.35,
          depthWrite: false
        })
      );
      glow.position.set(0, 2.6, 0);
      glow.scale.set(2.8, 2.8, 1);
      g.add(glow);
      this.missionGroup.add(g);

      checkpoints.push({
        id: `ride_cp_${idx + 1}`,
        label: `Trail Checkpoint ${idx + 1}`,
        pos: new THREE.Vector3(safe.x, y, safe.z),
        group: g,
        glow,
        cleared: false
      });
    });

    return checkpoints;
  }

  /** Mission 24: 2 Stolen Royal Charters in Castle Redmont's lower archive. */
  spawnArchiveCharters(coords, onCollect) {
    const charters = [];
    const pedestalMat = new THREE.MeshStandardMaterial({ map: this.textures.stone, roughness: 0.9, flatShading: true });
    const parchmentMat = flatMat(0xf0e4c2);
    const sealMat = flatMat(0xc4362e);

    coords.forEach(([rx, rz], idx) => {
      const safe = this.findSafeSpawn(rx, rz, 1.8);
      const y = getTerrainHeight(safe.x, safe.z);
      const g = new THREE.Group();
      g.position.set(safe.x, y, safe.z);

      const lectern = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.05, 0.85), pedestalMat);
      lectern.position.y = 0.52;
      const scroll = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.08, 0.48), parchmentMat);
      scroll.position.y = 1.1;
      const seal = new THREE.Mesh(new THREE.SphereGeometry(0.08, 6, 6), sealMat);
      seal.position.set(0.14, 1.16, 0.08);
      const glow = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: this.textures.glow,
          color: 0xf7d877,
          transparent: true,
          opacity: 0.82,
          depthWrite: false
        })
      );
      glow.position.y = 1.75;
      glow.scale.set(1.9, 1.9, 1);

      g.add(lectern, scroll, seal, glow);
      this.missionGroup.add(g);

      const entry = {
        id: `charter_${idx + 1}`,
        label: `Stolen Charter ${idx + 1}`,
        pos: new THREE.Vector3(safe.x, y, safe.z),
        scroll,
        seal,
        glow,
        collected: false,
        collect: () => {
          if (entry.collected) return false;
          entry.collected = true;
          scroll.visible = false;
          seal.visible = false;
          glow.visible = false;
          if (onCollect) onCollect(entry);
          return true;
        }
      };
      charters.push(entry);
    });
    return charters;
  }

  /** Mission 26: 2 Dockside Signal Points to hold through 2 raider waves. */
  spawnDockSignalPoints(coords) {
    const points = [];
    const timber = flatMat(0x5b4128);
    const iron = flatMat(0x3a3e42);

    coords.forEach(([rx, rz, label], idx) => {
      const safe = this.findSafeSpawn(rx, rz, 2.0);
      const y = getTerrainHeight(safe.x, safe.z);
      const g = new THREE.Group();
      g.position.set(safe.x, y, safe.z);

      const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.58, 1.9, 6), timber);
      stand.position.y = 0.95;
      const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.62, 0.52, 7), iron);
      bowl.position.y = 2.05;
      const flame = new THREE.Mesh(
        new THREE.ConeGeometry(0.75, 1.7, 6),
        new THREE.MeshBasicMaterial({ color: 0x5cd4ff })
      );
      flame.position.y = 2.95;
      const light = new THREE.PointLight(0x6ad6ff, 2.8, 24, 1.5);
      light.position.y = 3.2;
      const guideGlow = new THREE.Sprite(
        new THREE.SpriteMaterial({ map: this.textures.glow, color: 0x74dcff, transparent: true, opacity: 0.78, depthWrite: false })
      );
      guideGlow.position.y = 3.35;
      guideGlow.scale.set(2.4, 2.4, 1);

      g.add(stand, bowl, flame, light, guideGlow);
      this.missionGroup.add(g);

      points.push({
        id: `dock_signal_${idx + 1}`,
        label: label || `Signal Point ${idx + 1}`,
        pos: new THREE.Vector3(safe.x, y, safe.z),
        flame,
        light,
        guideGlow,
        hp: 100
      });
    });

    this.addMissionArrowRefill(12, -8);
    return points;
  }

  setQualityMode(level = 'high') {
    this.qualityLevel = level;
    const isLow = level === 'low';
    if (this.windParticles) this.windParticles.visible = !isLow;
    if (this.sunLight) {
      this.sunLight.castShadow = !isLow;
      const sz = level === 'medium' ? 1024 : 2048;
      if (this.sunLight.shadow && this.sunLight.shadow.mapSize.x !== sz) {
        this.sunLight.shadow.mapSize.set(sz, sz);
        if (this.sunLight.shadow.map) {
          this.sunLight.shadow.map.dispose();
          this.sunLight.shadow.map = null;
        }
      }
    }
  }

  // --- Environment & Stealth Queries ---
  setRangerSense(active) {
    this.senseActive = active;
  }

  advanceTimePreset() {
    if (this.timeOfDay < 0.45) this.timeOfDay = 0.72;
    else if (this.timeOfDay < 0.8) this.timeOfDay = 0.92;
    else this.timeOfDay = 0.27;
  }

  getTimeLabel() {
    const t = this.timeOfDay % 1;
    if (t >= 0.2 && t < 0.42) return 'Morning';
    if (t >= 0.42 && t < 0.66) return 'Afternoon';
    if (t >= 0.66 && t < 0.8) return 'Dusk';
    return 'Moonlit Night';
  }

  getNightFactor() {
    const sunElev = Math.sin((this.timeOfDay - 0.2) * Math.PI * 2);
    return Math.max(0, Math.min(1, -sunElev * 1.4 + 0.15));
  }

  isInsideBush(x, z, pad = 0.3) {
    for (const b of this.stealthBushes) {
      if (Math.hypot(x - b.x, z - b.z) < b.r + pad) return true;
    }
    return false;
  }

  getEnvironmentStealth(x, z) {
    const inThickBrush = this.isInsideBush(x, z, 0.35);
    let nearTree = false;
    let underCanopy = false;
    let nearRockOrRuin = false;

    for (const c of this.colliders) {
      const d = Math.hypot(x - c.x, z - c.z) - c.r;
      if (c.kind === 'tree') {
        if (d < 2.25) nearTree = true;
        if (d < (c.canopyR || 2.9)) underCanopy = true;
      } else if (c.kind === 'rock' || c.kind === 'ruin') {
        if (d < 2.75) nearRockOrRuin = true;
      }
    }

    let torchlight = 0;
    for (const cf of this.campfires) {
      if (cf.extinguished) continue;
      const d = Math.hypot(x - cf.x, z - cf.z);
      if (d < 11.5) torchlight = Math.max(torchlight, Math.pow(1 - d / 11.5, 1.4));
    }

    const nightFactor = this.getNightFactor();
    const hasCover = inThickBrush || nearTree || nearRockOrRuin;
    const inShadow = (nightFactor > 0.55 || underCanopy || inThickBrush || nearRockOrRuin) && torchlight < 0.25;
    const openSunlight = !inShadow && nightFactor < 0.55 ? (1 - nightFactor) * (underCanopy ? 0.2 : 1.0) : 0;

    // Map-tailored Ranger Cloak environmental camouflage tint!
    const blendColor = new THREE.Color(0xffffff);
    if (this.mapId === 'castle') {
      blendColor.setRGB(0.42, 0.45, 0.49); // Dark stone shadow & fortress alcove
    } else if (this.mapId === 'outpost') {
      blendColor.setRGB(0.45, 0.51, 0.46); // Border highland pine & stone keep
    } else if (this.mapId === 'skandia') {
      blendColor.setRGB(0.68, 0.74, 0.78); // Frosted snow-pine & slate-gray mist
    } else if (this.mapId === 'wargal') {
      blendColor.setRGB(0.50, 0.49, 0.44); // Canyon rock & mossy lichen
    } else if (inThickBrush) {
      blendColor.setRGB(0.46, 0.56, 0.44);
    } else if (nearRockOrRuin) {
      blendColor.setRGB(0.52, 0.54, 0.51);
    } else if (nearTree) {
      blendColor.setRGB(0.50, 0.49, 0.43);
    } else if (inShadow) {
      blendColor.setRGB(0.48, 0.52, 0.54);
    }

    return { inThickBrush, nearTree, nearRockOrRuin, hasCover, inShadow, torchlight, openSunlight, nightFactor, blendColor };
  }

  /**
   * Finds a guaranteed collision-free, walkable spawn coordinate inside the active map bounds
   * so players, Tug, couriers, mission props, and enemies NEVER spawn inside walls, water traps, or off-map.
   */
  findSafeSpawn(x, z, entityRadius = 0.65) {
    const maxR = this.mapId === 'castle' ? 66 : 72;
    let cx = Number.isFinite(x) ? x : 0;
    let cz = Number.isFinite(z) ? z : 0;

    // Clamp inside playable arena radius
    const d0 = Math.hypot(cx, cz);
    if (d0 > maxR) {
      cx = (cx / d0) * maxR;
      cz = (cz / d0) * maxR;
    }

    // Keep out of Skandian deep fjord ocean water (beyond shoreline & docks: x - z > 90)
    if (this.mapId === 'skandia' && cx - cz > 90) {
      const excess = (cx - cz - 88) * 0.5;
      cx -= excess;
      cz += excess;
    }

    const isFree = (tx, tz) => {
      if (!Number.isFinite(tx) || !Number.isFinite(tz)) return false;
      if (Math.hypot(tx, tz) > maxR) return false;
      if (this.mapId === 'skandia' && tx - tz > 90) return false;
      for (const c of this.colliders) {
        if (Math.hypot(tx - c.x, tz - c.z) < entityRadius + c.r + 0.4) return false;
      }
      for (const log of this.jumpLogs) {
        if (Math.hypot(tx - log.x, tz - log.z) < entityRadius + log.halfLen * 0.55) return false;
      }
      return true;
    };

    if (isFree(cx, cz)) return { x: cx, z: cz };

    // Bounded spiral search (up to 64 probes -> guaranteed O(1) termination!)
    for (let ring = 1; ring <= 8; ring++) {
      const stepR = ring * 2.1;
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2 + ring * 0.35;
        const nx = cx + Math.cos(a) * stepR;
        const nz = cz + Math.sin(a) * stepR;
        if (isFree(nx, nz)) return { x: nx, z: nz };
      }
    }

    // Safe central fallback inside guaranteed walkable clearing
    return isFree(0, 0) ? { x: 0, z: 0 } : { x: LANDMARKS.ruins.x, z: LANDMARKS.ruins.z };
  }

  resolveCollisions(pos, radius, entityY, canClearLogs = false) {
    if (!Number.isFinite(pos.x) || !Number.isFinite(pos.z)) {
      pos.x = 0;
      pos.z = 0;
    }
    const maxR = this.mapId === 'castle' ? 71 : 78;
    const dist = Math.hypot(pos.x, pos.z);
    if (dist > maxR) {
      pos.x = (pos.x / dist) * maxR;
      pos.z = (pos.z / dist) * maxR;
    }
    if (this.mapId === 'skandia' && pos.x - pos.z > 93) {
      const excess = (pos.x - pos.z - 93) * 0.5;
      pos.x -= excess;
      pos.z += excess;
    }

    for (const c of this.colliders) {
      const dx = pos.x - c.x;
      const dz = pos.z - c.z;
      const minD = radius + c.r;
      const dSq = dx * dx + dz * dz;
      if (dSq < minD * minD && dSq > 0.0001) {
        const d = Math.sqrt(dSq);
        const push = minD - d;
        pos.x += (dx / d) * push;
        pos.z += (dz / d) * push;
      }
    }

    for (const log of this.jumpLogs) {
      if (canClearLogs && entityY >= log.topY - 0.35) continue;
      const dx = pos.x - log.x;
      const dz = pos.z - log.z;
      const cos = Math.cos(-log.yaw);
      const sin = Math.sin(-log.yaw);
      const lx = dx * cos - dz * sin;
      const lz = dx * sin + dz * cos;
      const clampedX = Math.max(-log.halfLen, Math.min(log.halfLen, lx));
      const diffX = lx - clampedX;
      const diffZ = lz;
      const minD = radius + log.radius;
      const dSq = diffX * diffX + diffZ * diffZ;
      if (dSq < minD * minD && dSq > 0.0001) {
        const d = Math.sqrt(dSq);
        const push = minD - d;
        const nLocalX = diffX / d;
        const nLocalZ = diffZ / d;
        const wCos = Math.cos(log.yaw);
        const wSin = Math.sin(log.yaw);
        pos.x += (nLocalX * wCos - nLocalZ * wSin) * push;
        pos.z += (nLocalX * wSin + nLocalZ * wCos) * push;
      }
    }
  }

  update(dt, elapsed, playerPos) {
    this.timeOfDay = (this.timeOfDay + dt * this.daySpeed) % 1;
    const angle = (this.timeOfDay - 0.2) * Math.PI * 2;
    const sunY = Math.sin(angle);
    const sunX = Math.cos(angle);

    const sunDist = 110;
    this.sunLight.position.set(playerPos.x + sunX * sunDist, Math.max(12, Math.abs(sunY) * sunDist), playerPos.z + 32);
    this.sunLight.target.position.set(playerPos.x, 0, playerPos.z);

    this.sunOrb.position.set(playerPos.x + sunX * 145, sunY * 145, playerPos.z - 55);
    this.moonOrb.position.set(playerPos.x - sunX * 145, -sunY * 145, playerPos.z - 55);
    this.sunOrb.visible = sunY > -0.15;
    this.moonOrb.visible = sunY < 0.2;

    const dayMix = Math.max(0, Math.min(1, (sunY + 0.12) / 0.55));
    const duskMix = Math.max(0, 1 - Math.abs(sunY - 0.08) * 3.8);

    const spec = MAP_REGISTRY[this.mapId] || MAP_REGISTRY.forest;
    const lt = spec.lighting;
    const skyNight = new THREE.Color(lt.skyNight);
    const skyDay = new THREE.Color(lt.skyDay);
    const skyDusk = new THREE.Color(lt.skyDusk);
    const skyCol = skyNight.clone().lerp(skyDay, dayMix).lerp(skyDusk, duskMix * 0.65);

    this.scene.background.copy(skyCol);
    this.scene.fog.color.copy(skyCol);
    this.scene.fog.density = lt.baseFog + (1 - dayMix) * 0.005 + this.senseBlend * 0.002 + this.fogBoost;

    this.sunLight.intensity = 0.62 + dayMix * 1.1 + this.lightningFlash * 2.2;
    this.sunLight.color.setHex(
      this.lightningFlash > 0.2 ? 0xdceeff : dayMix > 0.25 ? (duskMix > 0.45 ? lt.sunDusk : lt.sunDay) : lt.sunNight
    );
    this.hemiLight.intensity = lt.hemiBase + dayMix * 0.42 + this.lightningFlash * 0.8;
    this.starMat.opacity = Math.max(0, (0.32 - dayMix) * 2.8) * (this.weather === 'storm' ? 0.15 : 1);

    if (this.weather === 'storm') {
      this.lightningFlash = Math.max(0, this.lightningFlash - dt * 5.2);
      this.lightningTimer -= dt;
      if (this.lightningTimer <= 0) {
        this.lightningFlash = 1.0;
        this.lightningTimer = 4.5 + Math.random() * 6.5;
      }
    } else {
      this.lightningFlash = 0;
    }

    this.windTimer += dt;
    const windAngle = Math.sin(this.windTimer * 0.09) * 1.1 + 0.65;
    this.windDir.set(Math.cos(windAngle), Math.sin(windAngle)).normalize();
    this.windStrength = 1.6 + this.windBoost + (Math.sin(this.windTimer * 0.23) * 0.5 + 0.5) * 3.2;

    if (this.rainLines && this.rainLines.visible) {
      const rPos = this.rainLines.geometry.attributes.position;
      const fallSpd = this.weather === 'storm' ? 32 : 22;
      const slantX = this.windDir.x * this.windStrength * 0.14;
      const slantZ = this.windDir.y * this.windStrength * 0.14;
      for (let i = 0; i < rPos.count; i += 2) {
        let x = rPos.getX(i) + slantX * dt * 10;
        let y = rPos.getY(i) - fallSpd * dt;
        let z = rPos.getZ(i) + slantZ * dt * 10;
        if (y < playerPos.y - 2) {
          y = playerPos.y + 18 + Math.random() * 8;
          x = playerPos.x + (Math.random() - 0.5) * 68;
          z = playerPos.z + (Math.random() - 0.5) * 68;
        }
        rPos.setXYZ(i, x, y, z);
        rPos.setXYZ(i + 1, x - slantX, y - 1.15, z - slantZ);
      }
      rPos.needsUpdate = true;
    }

    for (const tr of this.missionTraps) {
      if (tr.hidden && tr.glow) tr.glow.material.opacity = tr.triggered ? 0 : this.senseBlend * 0.85;
    }

    // Map-isolated ambient particles (leaves/fireflies in forest, snow in skandia, embers in castle/outpost, dust in wargal)
    if (this.windParticles && this.windParticlesMat) {
      const posAttr = this.windParticles.geometry.attributes.position;
      const isNight = dayMix < 0.35;
      this.windParticlesMat.color.setHex(isNight ? lt.particleNight : lt.particleDay);
      this.windParticlesMat.size = isNight ? lt.particleSizeNight : lt.particleSizeDay;

      const isSnow = lt.particleKind === 'snow';
      const isEmbers = lt.particleKind === 'embers';
      for (let i = 0; i < posAttr.count; i++) {
        let px = posAttr.getX(i) + this.windDir.x * this.windStrength * dt * (isEmbers ? 0.6 : 1.2);
        let py =
          posAttr.getY(i) +
          (isSnow ? -dt * 1.8 : isEmbers ? dt * 0.7 : Math.sin(elapsed * 1.8 + i) * dt * 0.35);
        let pz = posAttr.getZ(i) + this.windDir.y * this.windStrength * dt * (isEmbers ? 0.6 : 1.2);
        if (px - playerPos.x > 65) px -= 130;
        if (px - playerPos.x < -65) px += 130;
        if (pz - playerPos.z > 65) pz -= 130;
        if (pz - playerPos.z < -65) pz += 130;
        if (py < 1.2) py = 13;
        if (py > 15) py = 2;
        posAttr.setXYZ(i, px, py, pz);
      }
      posAttr.needsUpdate = true;
    }

    const nightBoost = 1 + (1 - dayMix) * 0.85;
    for (const cf of this.campfires) {
      if (cf.extinguished) {
        cf.light.intensity = 0;
        continue;
      }
      const flicker = 0.85 + Math.sin(elapsed * 13 + cf.x) * 0.14 + Math.cos(elapsed * 21) * 0.08;
      cf.light.intensity = cf.baseIntensity * flicker * nightBoost;
      cf.flame.scale.set(0.92 + flicker * 0.12, 0.85 + flicker * 0.28, 0.92 + flicker * 0.12);
    }

    if (this.lookoutBridge && this.lookoutBridge.dropped && this.lookoutBridge.dropAnim < 1) {
      this.lookoutBridge.dropAnim = Math.min(1, this.lookoutBridge.dropAnim + dt * 2.4);
      this.lookoutBridge.plankDeck.rotation.z = -this.lookoutBridge.dropAnim * 0.72;
      this.lookoutBridge.plankDeck.position.y = -this.lookoutBridge.dropAnim * 2.1;
    }

    if (this.burningBridge && this.burningBridge.collapsed && this.burningBridge.collapseAnim < 1) {
      this.burningBridge.collapseAnim = Math.min(1, this.burningBridge.collapseAnim + dt * 2.2);
      this.burningBridge.deckGroup.position.y = -this.burningBridge.collapseAnim * 1.6;
      this.burningBridge.deckGroup.rotation.z = -this.burningBridge.collapseAnim * 0.35;
    }

    if (this.warningBeacon && this.warningBeacon.lit) {
      const f = 0.9 + Math.sin(elapsed * 16) * 0.15;
      this.warningBeacon.flame.scale.set(f, 0.9 + f * 0.3, f);
      this.warningBeacon.light.intensity = 4.2 * f;
    }

    if (this.rockslideState && this.rockslideState.triggered && this.rockslideState.dropAnim < 1) {
      this.rockslideState.dropAnim = Math.min(1, this.rockslideState.dropAnim + dt * 2.6);
      const a = this.rockslideState.dropAnim;
      this.rockslideState.bouldersGroup.position.y = -a * 2.85;
      this.rockslideState.bouldersGroup.position.z = a * 2.1;
      this.rockslideState.bouldersGroup.rotation.x = a * 0.55;
    }

    for (const c of this.floatingCrates) {
      if (c.recovered) continue;
      c.group.position.y = c.baseY + Math.sin(elapsed * 2.6 + c.phase) * 0.14;
      c.group.rotation.z = Math.sin(elapsed * 1.7 + c.phase) * 0.08;
    }

    for (let i = this.smokePuffs.length - 1; i >= 0; i--) {
      const sp = this.smokePuffs[i];
      sp.age += dt;
      const t = sp.age / sp.maxAge;
      if (t >= 1) {
        if (sp.sprite.parent) sp.sprite.parent.remove(sp.sprite);
        sp.mat.dispose();
        this.smokePuffs.splice(i, 1);
      } else {
        sp.sprite.position.y += dt * 1.4;
        const sc = sp.baseScale * (1 + t * 1.35);
        sp.sprite.scale.set(sc, sc, 1);
        sp.mat.opacity = (1 - t) * 0.82;
      }
    }

    const targetSense = this.senseActive ? 1 : 0;
    this.senseBlend += (targetSense - this.senseBlend) * Math.min(1, dt * 6);

    for (const tr of this.trackEntries) {
      if (tr.mapId !== this.mapId) {
        tr.group.visible = false;
        continue;
      }
      tr.group.visible = true;
      const pulse = 0.78 + Math.sin(elapsed * 3.8 + tr.phase) * 0.22;
      if (tr.kind === 'boot' || tr.kind === 'hoof') {
        if (tr.isSnowMap) {
          // Crisp snow footprints remain naturally visible even without Ranger Sense, then glow bright when Sense is ON!
          tr.glowMats[0].color.copy(tr.snowColor).lerp(tr.glowColor, this.senseBlend);
          tr.glowMats[0].opacity = (tr.crispInSnow ? 0.62 : 0.42) + this.senseBlend * 0.36 * pulse;
        } else {
          tr.glowMats[0].opacity = 0.12 + this.senseBlend * 0.82 * pulse;
        }
      } else {
        tr.glowMats[0].emissiveIntensity = this.senseBlend * 1.4 * pulse;
      }
      const showMote = this.senseBlend > 0.01;
      tr.mote.visible = showMote;
      if (showMote) {
        tr.moteMat.opacity = this.senseBlend * 0.65 * pulse;
        tr.mote.position.y = 0.4 + Math.sin(elapsed * 2.5 + tr.phase) * 0.18;
      }
    }

    for (const d of this.deerList) {
      if (d.mapId !== this.mapId || this.mapId !== 'forest') continue;
      const distPlayer = d.model.root.position.distanceTo(playerPos);
      if (distPlayer < 13) d.fleeTimer = 2.6;
      const mult = d.fleeTimer > 0 ? 3.4 : 1.0;
      d.fleeTimer = Math.max(0, d.fleeTimer - dt);

      d.angle += d.speed * mult * dt;
      const nx = d.cx + Math.cos(d.angle) * d.r;
      const nz = d.cz + Math.sin(d.angle) * d.r;
      const dx = nx - d.model.root.position.x;
      const dz = nz - d.model.root.position.z;
      d.model.root.position.set(nx, getTerrainHeight(nx, nz), nz);
      d.model.root.rotation.y = Math.atan2(dx, dz);

      const stride = Math.sin(elapsed * (d.fleeTimer > 0 ? 15 : 5.5)) * (d.fleeTimer > 0 ? 0.6 : 0.25);
      d.model.legs[0].rotation.x = stride;
      d.model.legs[3].rotation.x = stride;
      d.model.legs[1].rotation.x = -stride;
      d.model.legs[2].rotation.x = -stride;

      d.trackTimer += dt * mult;
      if (d.trackTimer > 2.2) {
        d.trackTimer = 0;
        this.addDynamicTrack(nx, nz, d.model.root.rotation.y, true, true);
      }
    }
  }
}
