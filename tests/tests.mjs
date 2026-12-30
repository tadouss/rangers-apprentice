import * as THREE from 'three';
import {
  MAP_REGISTRY,
  MAP_CATALOG,
  LANDMARKS,
  ForestWorld,
  normalizeMapId,
  setActiveMapId,
  getActiveMapId,
  getTerrainHeight
} from '../src/world.js';
import { BanditManager } from '../src/ai.js';
import { MISSIONS, MAIN_CAMPAIGN_COUNT, FINAL_EPISODE_INDEX, CampaignManager } from '../src/missions.js';
import { generateRoomCode, buildWsUrl } from '../src/coop.js';
import {
  CERTIFICATE_VARIANTS,
  VARIANT_ORDER,
  formatPlayersDisplay,
  evaluateUnlockedVariants,
  pickDefaultVariant,
  getVariantMeta,
  buildCertificateSummaryText
} from '../src/certificate.js';
import {
  ShopManager,
  SHOP_ITEMS,
  SHOP_STORAGE_KEY,
  DEFAULT_STARTING_COINS,
  DAILY_STIPEND_AMOUNT,
  PURCHASE_COOLDOWN_MS,
  bindShopUI
} from '../src/shop.js';

function assert(cond, msg) {
  if (!cond) throw new Error(msg || 'Assertion failed');
}

function assertEqual(actual, expected, msg) {
  if (actual !== expected) {
    throw new Error(`${msg || 'Value mismatch'}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
  }
}

function assertDeepEqual(actual, expected, msg) {
  const a = JSON.stringify(actual);
  const b = JSON.stringify(expected);
  if (a !== b) {
    throw new Error(`${msg || 'Deep mismatch'}: expected ${b}, got ${a}`);
  }
}

/**
 * Extracts a method definition body from source text by method name.
 */
function extractMethodBody(sourceText, methodName) {
  const re = new RegExp(`^\\s*${methodName}\\s*\\([^)]*\\)\\s*\\{`, 'm');
  const match = re.exec(sourceText);
  if (!match) return null;
  const openBrace = match.index + match[0].length - 1;
  let depth = 0;
  for (let i = openBrace; i < sourceText.length; i++) {
    const ch = sourceText[i];
    if (ch === '{') depth++;
    else if (ch === '}') {
      depth--;
      if (depth === 0) return sourceText.slice(openBrace, i + 1);
    }
  }
  return null;
}

export async function runAllTests({ worldSource = '', indexHtmlSource = '', mainSource = '' } = {}) {
  const cases = [];
  const test = (name, fn) => cases.push({ name, fn });

  // =========================================================================
  // 1. Mission-to-Map Integrity
  // =========================================================================
  test('Campaign has 28 main missions + Mission 29 Final Episode', () => {
    assertEqual(MISSIONS.length, 29, 'Total mission count');
    assertEqual(MAIN_CAMPAIGN_COUNT, 28, 'MAIN_CAMPAIGN_COUNT');
    assertEqual(FINAL_EPISODE_INDEX, 28, 'FINAL_EPISODE_INDEX');
    assertEqual(MISSIONS[FINAL_EPISODE_INDEX].id, 29, 'Final Episode ID');
    assertEqual(MISSIONS[FINAL_EPISODE_INDEX].isFinalEpisode, true, 'Final Episode flag');
    assertEqual(MISSIONS[FINAL_EPISODE_INDEX].mapId, 'castle', 'Final Episode mapId must be castle');
  });

  test('Every mission has unique sequential ID, valid mapId, and finite spawns', () => {
    const seenIds = new Set();
    const validMapIds = new Set(Object.keys(MAP_REGISTRY));
    const catalogIds = new Set(MAP_CATALOG.map((m) => m.id));
    const validTokens = new Set(['sense', 'interact', 'knife', 'pebble', 'jump', 'crouch', 'hood', 'whistle', 'mount', 'sprint']);

    assertDeepEqual([...validMapIds].sort(), [...catalogIds].sort(), 'MAP_REGISTRY and MAP_CATALOG IDs must match');

    MISSIONS.forEach((m, idx) => {
      assertEqual(m.id, idx + 1, `Mission at index ${idx} should have sequential id`);
      assert(!seenIds.has(m.id), `Duplicate mission id ${m.id}`);
      seenIds.add(m.id);

      assert(validMapIds.has(m.mapId), `Mission ${m.id} has unknown mapId "${m.mapId}"`);
      assertEqual(normalizeMapId(m.mapId), m.mapId, `Mission ${m.id} mapId must be canonical`);

      assert(m.startPos && Number.isFinite(m.startPos.x) && Number.isFinite(m.startPos.z), `Mission ${m.id} startPos finite`);
      assert(m.tugPos && Number.isFinite(m.tugPos.x) && Number.isFinite(m.tugPos.z), `Mission ${m.id} tugPos finite`);

      const summary = String(m.summary || '');
      for (const match of summary.matchAll(/\[\{([a-zA-Z0-9_]+)\}\]/g)) {
        assert(validTokens.has(match[1]), `Mission ${m.id} uses unrecognized keybind token [{${match[1]}}]`);
      }
    });

    for (const entry of MAP_CATALOG) {
      for (const recId of entry.recommendedMissions || []) {
        assert(seenIds.has(recId), `MAP_CATALOG "${entry.id}" recommends missing mission ${recId}`);
      }
    }
  });

  // =========================================================================
  // 2. Castle Redmont & Per-Map Biome Isolation
  // =========================================================================
  test('All 5 biomes exist and normalizeMapId isolates aliases accurately', () => {
    const expectedBiomes = ['castle', 'forest', 'outpost', 'skandia', 'wargal'];
    assertDeepEqual(Object.keys(MAP_REGISTRY).sort(), expectedBiomes, 'All 5 biomes registered');

    assertEqual(normalizeMapId('castle-redmont'), 'castle');
    assertEqual(normalizeMapId('CASTLE_REDMONT'), 'castle');
    assertEqual(normalizeMapId('skandian-coast'), 'skandia');
    assertEqual(normalizeMapId('barons-outpost'), 'outpost');
    assertEqual(normalizeMapId('wargal-pass'), 'wargal');
    assertEqual(normalizeMapId('redmont-forest'), 'forest');
    assertEqual(normalizeMapId('unknown-map'), 'forest');
  });

  test('Castle Redmont biome config strictly blocks Skandia snow and Forest flora bleed-over', () => {
    const castle = MAP_REGISTRY.castle;
    assertEqual(castle.allowsWinterPines, false, 'Castle must not allow winter pines');
    assertEqual(castle.allowsForestFlora, false, 'Castle must not allow forest flora');
    assertEqual(castle.allowsForestClues, false, 'Castle must not allow forest clues');
    assertEqual(castle.allowsWildlife, false, 'Castle must not allow forest wildlife');
    assertEqual(castle.terrain.textureKey, 'cobble', 'Castle terrain must use cobble texture');
    assertEqual(castle.jumpLogStyle, 'stone', 'Castle jump logs must use stone style');
    assert(castle.lighting.particleKind !== 'snow', 'Castle must never spawn snow particles');

    // Only skandia may allow winter pines or snow terrain
    for (const [id, spec] of Object.entries(MAP_REGISTRY)) {
      assertEqual(spec.allowsWinterPines, id === 'skandia', `allowsWinterPines exclusivity for ${id}`);
      assertEqual(spec.terrain.textureKey === 'snow', id === 'skandia', `snow terrain exclusivity for ${id}`);
      assertEqual(spec.allowsForestFlora, id === 'forest', `allowsForestFlora exclusivity for ${id}`);
      assertEqual(spec.allowsForestClues, id === 'forest', `allowsForestClues exclusivity for ${id}`);
      assertEqual(spec.allowsWildlife, id === 'forest', `allowsWildlife exclusivity for ${id}`);
    }
  });

  test('Terrain heightmap returns finite elevation at all LANDMARKS on all 5 maps', () => {
    const prev = getActiveMapId();
    try {
      for (const mapId of Object.keys(MAP_REGISTRY)) {
        setActiveMapId(mapId);
        assertEqual(getActiveMapId(), mapId, 'Active mapId updated');
        for (const [lmName, pt] of Object.entries(LANDMARKS)) {
          const h = getTerrainHeight(pt.x, pt.z);
          assert(Number.isFinite(h), `Non-finite terrain height on ${mapId} at ${lmName}`);
        }
      }
    } finally {
      setActiveMapId(prev);
    }
  });

  if (worldSource) {
    test('Castle Redmont builder source has strict mapId guard and zero snow/forest references', () => {
      const castleBody = extractMethodBody(worldSource, '_buildCastleRedmontMap');
      assert(castleBody, 'Could not locate _buildCastleRedmontMap() in src/world.js');
      assert(castleBody.includes("if (this.mapId !== 'castle') return;"), 'Castle builder missing mapId guard');
      assert(!castleBody.includes('_buildWinterPinesAndSnowdrifts'), 'Castle builder must not call winter pines builder');
      assert(!castleBody.includes('_buildForestPinesAndFerns'), 'Castle builder must not call forest pines builder');
      assert(!castleBody.includes('textures.snow'), 'Castle builder must not use snow texture');
      assert(!castleBody.includes('snowCapMat'), 'Castle builder must not use snowCapMat');

      const winterBody = extractMethodBody(worldSource, '_buildWinterPinesAndSnowdrifts');
      assert(winterBody && winterBody.includes("if (this.mapId !== 'skandia') return;"), 'Winter pines builder must guard skandia mapId');

      const forestBody = extractMethodBody(worldSource, '_buildForestPinesAndFerns');
      assert(forestBody && forestBody.includes("if (this.mapId !== 'forest') return;"), 'Forest pines builder must guard forest mapId');
    });
  }

  // =========================================================================
  // 3. Co-op Player-Name Formatting & Room/WS Helpers
  // =========================================================================
  test('formatPlayersDisplay handles empty, single, duo, whitespace, and string inputs', () => {
    assertEqual(formatPlayersDisplay([]), 'Will');
    assertEqual(formatPlayersDisplay(['   ', '']), 'Will');
    assertEqual(formatPlayersDisplay(['Halt']), 'Halt');
    assertEqual(formatPlayersDisplay(['  Will  ', '  Erag ']), 'Will & Erag');
    assertEqual(formatPlayersDisplay('Gilan'), 'Gilan');
    assertEqual(formatPlayersDisplay(['Will', 'Horace', 'ExtraIgnored']), 'Will & Horace');
  });

  test('Co-op generateRoomCode and buildWsUrl format LAN URLs cleanly', () => {
    for (let i = 0; i < 20; i++) {
      const code = generateRoomCode();
      assert(/^[A-Z]{3}[2-9]$/.test(code), `Invalid room code format: ${code}`);
    }
    assertEqual(
      buildWsUrl('192.168.1.42:8080', 'oak4', 'guest'),
      'ws://192.168.1.42:8080/ws?room=OAK4&role=guest'
    );
    assertEqual(
      buildWsUrl('https://tadouss.github.io', 'tug7', 'host'),
      'wss://tadouss.github.io/ws?room=TUG7&role=host'
    );
  });

  // =========================================================================
  // 4. Certificate Helpers & Variants
  // =========================================================================
  test('CERTIFICATE_VARIANTS matches VARIANT_ORDER and metadata fallback works', () => {
    assertDeepEqual(Object.keys(CERTIFICATE_VARIANTS).sort(), [...VARIANT_ORDER].sort(), 'Variant keys match VARIANT_ORDER');
    for (const id of VARIANT_ORDER) {
      const meta = getVariantMeta(id);
      assertEqual(meta.id, id);
      assert(meta.label && meta.title && meta.sealTop && meta.sealBottom, `Variant ${id} missing required labels`);
      assert(Array.isArray(meta.bgStops) && meta.bgStops.length === 3, `Variant ${id} needs 3 bgStops`);
    }
    assertEqual(getVariantMeta('nonexistent').id, 'standard', 'Unknown variant should fall back to standard');
  });

  test('evaluateUnlockedVariants and pickDefaultVariant follow unlock & priority rules', () => {
    assertDeepEqual(evaluateUnlockedVariants({ alerts: 3, stealthHits: 0, headshots: 0, accuracyPct: 20, isCoop: false }), ['standard']);

    const ghostAndBow = evaluateUnlockedVariants({
      stealthRating: 'GHOST',
      alerts: 0,
      headshots: 3,
      isCoop: false
    });
    assertDeepEqual(ghostAndBow, ['standard', 'shadow', 'longbow']);
    assertEqual(pickDefaultVariant({ stealthRating: 'GHOST', alerts: 0, isCoop: false }, ghostAndBow), 'shadow');

    const coopAll = evaluateUnlockedVariants(
      { alerts: 1, stealthHits: 0, litByArrow: true, isCoop: true },
      ['shadow']
    );
    assertDeepEqual(coopAll, ['standard', 'shadow', 'longbow', 'brotherhood']);
    assertEqual(pickDefaultVariant({ isCoop: true }, coopAll), 'brotherhood');
    assertEqual(pickDefaultVariant({ isCoop: false }, ['standard', 'longbow']), 'longbow');
  });

  test('buildCertificateSummaryText formats singleplayer and co-op summaries accurately', () => {
    const text = buildCertificateSummaryText(
      {
        players: ['Will', 'Erag'],
        isCoop: true,
        dateLabel: '2026-12-29',
        earnedFinalOakleaf: true,
        completedCampaign: 28,
        totalCampaign: 28,
        oakleaves: 14,
        banditsDown: 12,
        headshots: 5,
        stealthRating: 'GHOST',
        clearTime: '03:42'
      },
      'brotherhood'
    );
    assert(text.includes('Order of the Ranger Brotherhood'), 'Summary missing variant title');
    assert(text.includes('Ranger(s): Will & Erag'), 'Summary missing formatted co-op names');
    assert(text.includes('Mode: Co-op Multiplayer'), 'Summary missing Co-op mode');
    assert(text.includes('Bonus Oakleaf Earned'), 'Summary missing bonus oakleaf text');
    assert(text.includes('28/28 Missions | 14 Golden Oakleaves'), 'Summary missing campaign stats');
  });

  // =========================================================================
  // 5. Runtime Mission Validation (Missions 1-28 Grounding, Stealth, Counters & Skip)
  // =========================================================================
  const createMissionTestRig = () => {
    const scene = new THREE.Scene();
    const textures = {
      ground: new THREE.CanvasTexture(),
      cobble: new THREE.CanvasTexture(),
      canyon: new THREE.CanvasTexture(),
      snow: new THREE.CanvasTexture(),
      frontier: new THREE.CanvasTexture(),
      bark: new THREE.CanvasTexture(),
      stone: new THREE.CanvasTexture(),
      glow: new THREE.CanvasTexture(),
      footprint: new THREE.CanvasTexture(),
      hoofprint: new THREE.CanvasTexture(),
      cloak: new THREE.CanvasTexture()
    };
    const sound = {
      playAlert() {},
      playPickup() {},
      playBowRelease() {},
      playImpact() {}
    };
    const world = new ForestWorld(scene, textures);
    const feed = [];
    const completions = [];
    const failures = [];
    const bandits = new BanditManager(
      scene,
      world,
      sound,
      (msg) => feed.push(msg),
      () => {}
    );
    const campaign = new CampaignManager(
      scene,
      world,
      bandits,
      sound,
      (msg) => feed.push(msg),
      (m, summary) => completions.push({ id: m.id, summary }),
      (m, reason) => failures.push({ id: m.id, reason })
    );
    const makePlayer = () => ({
      pos: new THREE.Vector3(),
      yaw: 0,
      arrows: 20,
      knives: 5,
      weapon: 'bow',
      crouched: false,
      hoodUp: true,
      mounted: false,
      airborne: false,
      speed: 0,
      sprinting: false,
      senseActive: false,
      alive: true,
      hp: 100,
      maxHp: 100
    });
    const makeTug = () => ({
      pos: new THREE.Vector3(),
      yaw: 0,
      speed: 0,
      mounted: false,
      airborne: false,
      model: { root: new THREE.Group() },
      reset() {
        this.mounted = false;
        this.airborne = false;
        this.speed = 0;
      }
    });
    return { scene, world, bandits, campaign, makePlayer, makeTug, feed, completions, failures };
  };

  test('All missions 1-28 have valid map IDs, non-empty objectives, active markers, and grounded spawns', () => {
    const rig = createMissionTestRig();
    const validMapIds = new Set(Object.keys(MAP_REGISTRY));

    for (let idx = 0; idx < MAIN_CAMPAIGN_COUNT; idx++) {
      const m = MISSIONS[idx];
      assert(validMapIds.has(m.mapId), `Mission ${m.id} has invalid mapId "${m.mapId}"`);

      const player = rig.makePlayer();
      const tug = rig.makeTug();
      rig.campaign.startMission(idx, player, tug);

      assertEqual(rig.world.mapId, m.mapId, `Mission ${m.id} loaded wrong map`);
      const maxR = m.mapId === 'castle' ? 72 : 78;

      const checkGrounded = (label, pos, maxOffsetAboveGround = 0.25) => {
        assert(
          pos && Number.isFinite(pos.x) && Number.isFinite(pos.y) && Number.isFinite(pos.z),
          `Mission ${m.id} ${label} has non-finite position`
        );
        assert(Math.hypot(pos.x, pos.z) <= maxR, `Mission ${m.id} ${label} out of arena bounds (${pos.x}, ${pos.z})`);
        const gY = getTerrainHeight(pos.x, pos.z);
        assert(
          pos.y >= gY - 0.35 && pos.y <= gY + maxOffsetAboveGround,
          `Mission ${m.id} ${label} ungrounded: y=${pos.y.toFixed(2)}, terrainY=${gY.toFixed(2)} (max +${maxOffsetAboveGround})`
        );
      };

      // Player & Tug must spawn cleanly on walkable ground
      checkGrounded('player', player.pos, 0.25);
      checkGrounded('tug', tug.pos, 0.25);

      // Every enemy (including lantern-bearers) and every patrol waypoint must be strictly grounded
      for (const b of rig.bandits.bandits) {
        checkGrounded(`enemy "${b.name}"`, b.pos, 0.25);
        if (Array.isArray(b.patrol)) {
          b.patrol.forEach((wp, wpIdx) => {
            checkGrounded(`enemy "${b.name}" patrol[${wpIdx}]`, wp, 0.25);
          });
        }
      }

      // Mission actors (villager, messenger, runawayPony) must be grounded
      if (rig.campaign.villager) checkGrounded('villager', rig.campaign.villager.pos, 0.25);
      if (rig.campaign.messenger) checkGrounded('messenger', rig.campaign.messenger.pos, 0.25);
      if (rig.campaign.runawayPony) checkGrounded('runawayPony', rig.campaign.runawayPony.pos, 0.25);

      // Grounded mission props & shootable targets (ropes, beacons, lanterns, snares, etc.)
      for (const st of rig.world.missionShootTargets) {
        const gY = getTerrainHeight(st.pos.x, st.pos.z);
        assert(
          Number.isFinite(st.pos.x) && Number.isFinite(st.pos.y) && Number.isFinite(st.pos.z),
          `Mission ${m.id} shoot target "${st.id}" non-finite`
        );
        assert(
          Math.hypot(st.pos.x, st.pos.z) <= maxR,
          `Mission ${m.id} shoot target "${st.id}" out of bounds`
        );
        const maxShootH = st.id.startsWith('citadel_beacon') ? 9.5 : 3.5;
        assert(
          st.pos.y >= gY + 0.1 && st.pos.y <= gY + maxShootH,
          `Mission ${m.id} shoot target "${st.id}" invalid height: y=${st.pos.y.toFixed(2)}, terrainY=${gY.toFixed(2)}`
        );
      }

      // First update tick must return non-empty objectives and a valid active marker/waypoint
      const info = rig.campaign.update(0.016, 0.016, player, tug, () => {}, { sense: 'Q', interact: 'G' }, 10);
      assert(
        Array.isArray(info.objectives) && info.objectives.length > 0,
        `Mission ${m.id} returned empty objectives`
      );
      for (const obj of info.objectives) {
        assert(typeof obj.text === 'string' && obj.text.trim().length > 0, `Mission ${m.id} has blank objective text`);
      }
      assert(
        info.waypoint && info.waypoint.pos && Number.isFinite(info.waypoint.pos.x) && Number.isFinite(info.waypoint.pos.z),
        `Mission ${m.id} missing active objective waypoint marker`
      );
      assert(
        typeof info.waypoint.label === 'string' && info.waypoint.label.trim().length > 0,
        `Mission ${m.id} waypoint missing label`
      );
    }
  });

  test('Mission 8 enforces spawn stealth grace window, widened cover/LOS, and prevents instant horn failure', () => {
    const rig = createMissionTestRig();
    const player = rig.makePlayer();
    const tug = rig.makeTug();

    rig.campaign.startMission(7, player, tug); // Mission 8 (0-based index 7)
    assertEqual(rig.campaign.activeMission.id, 8, 'Loaded Mission 8');
    assert(rig.bandits.isInSpawnGrace(), 'Mission 8 must start with an active stealth grace window');
    assert(rig.bandits.spawnGraceTimer >= 5.0, 'Mission 8 grace window must give at least 5 seconds');

    // Simulate 5.5 seconds standing at spawn: zero alerts and zero horn failures must occur
    let elapsed = 0;
    for (let step = 0; step < 110; step++) {
      elapsed += 0.05;
      const stealth = rig.bandits.update(0.05, elapsed, player, null);
      rig.campaign.update(0.05, elapsed, player, tug, () => {}, { sense: 'Q', interact: 'G' }, stealth.visibilityPct);
    }
    assertEqual(rig.failures.length, 0, 'Mission 8 must not fail from instant horn alarm in opening seconds');
    assertEqual(rig.bandits.alertsTriggered, 0, 'Mission 8 scouts must not alert during spawn grace window');

    // Verify cover/LOS occlusion blocks sight across a mission cover blind
    const coverBlind = rig.world.stealthBushes.find((b) => b.isMissionCover);
    assert(coverBlind, 'Mission 8 should spawn tactical cover blinds');
    const fromPos = new THREE.Vector3(coverBlind.x - 6, getTerrainHeight(coverBlind.x - 6, coverBlind.z), coverBlind.z);
    const toPos = new THREE.Vector3(coverBlind.x + 6, getTerrainHeight(coverBlind.x + 6, coverBlind.z), coverBlind.z);
    assertEqual(rig.bandits._hasLineOfSight(fromPos, toPos), false, 'Cover blind must occlude enemy line of sight');

    // Silencing all 4 scouts cleanly triggers completion listener
    for (const b of rig.bandits.bandits) {
      rig.bandits.damageBandit(b, 999, true, true, player.pos);
    }
    rig.campaign.update(0.05, elapsed + 0.05, player, tug, () => {}, { sense: 'Q', interact: 'G' }, 0);
    assert(rig.completions.some((c) => c.id === 8), 'Mission 8 must complete when all 4 scouts are defeated');
  });

  test('Broken mission wave/target counters, completions (5, 9, 11, 13, 15, 18, 24, 26, 28), and F9 skip work cleanly', () => {
    const rig = createMissionTestRig();

    // Helper: eliminate all active bandits via damageBandit
    const defeatAllBandits = (playerPos) => {
      for (const b of rig.bandits.bandits) {
        if (b.alive) rig.bandits.damageBandit(b, 9999, true, false, playerPos);
      }
      assertEqual(rig.bandits.getAliveCount(), 0, 'Defeated bandits must immediately decrement alive count to 0');
    };

    // Mission 5: 3 grounded lantern-bearers + bridge rope -> completes cleanly
    {
      const player = rig.makePlayer();
      const tug = rig.makeTug();
      rig.campaign.startMission(4, player, tug);
      assertEqual(rig.bandits.getAliveCount((b) => b.tag === 'lantern'), 3, 'Mission 5 starts with 3 lantern-bearers');
      defeatAllBandits(player.pos);
      rig.campaign.state.bridge.severRope();
      rig.campaign.update(0.05, 0.05, player, tug, () => {});
      assert(rig.completions.some((c) => c.id === 5), 'Mission 5 completes after lantern-bearers + rope severed');
    }

    // Mission 9: oil + 2 ropes + treeline escape -> completes cleanly
    {
      const player = rig.makePlayer();
      const tug = rig.makeTug();
      rig.campaign.startMission(8, player, tug);
      rig.campaign.performInteract({ action: 'place_oil' });
      for (const r of rig.campaign.state.bridge.ropes) r.sever();
      player.pos.copy(rig.campaign.state.escapePos);
      rig.campaign.update(0.05, 0.05, player, tug, () => {});
      assert(rig.completions.some((c) => c.id === 9), 'Mission 9 completes after oil, 2 ropes, and escape');
    }

    // Mission 11 (Defenders of Redmont): Wave 1 -> Wave 2 counter never stalls at 0 -> completes cleanly
    {
      const player = rig.makePlayer();
      const tug = rig.makeTug();
      rig.campaign.startMission(10, player, tug);
      assertEqual(rig.campaign.state.wave, 1, 'Mission 11 starts on Wave 1');
      defeatAllBandits(player.pos);
      const wave2Info = rig.campaign.update(0.05, 0.05, player, tug, () => {});
      assertEqual(rig.campaign.state.wave, 2, 'Mission 11 advances immediately to Wave 2');
      assert(rig.bandits.getAliveCount() > 0, 'Mission 11 Wave 2 spawns living raiders');
      assert(
        !wave2Info.objectives[0].text.includes(': 0 remaining'),
        `Mission 11 Wave 2 objective counter must not stall at 0: "${wave2Info.objectives[0].text}"`
      );
      defeatAllBandits(player.pos);
      rig.campaign.update(0.05, 0.1, player, tug, () => {});
      assert(rig.completions.some((c) => c.id === 11), 'Mission 11 completes cleanly after Wave 2');
    }

    // Mission 13: lighting all 3 beacons completes cleanly
    {
      const player = rig.makePlayer();
      const tug = rig.makeTug();
      rig.campaign.startMission(12, player, tug);
      for (const b of rig.campaign.state.signalBeacons) b.ignite(true);
      rig.campaign.update(0.05, 0.05, player, tug, () => {});
      assert(rig.completions.some((c) => c.id === 13), 'Mission 13 completes when all 3 beacons are lit');
    }

    // Mission 15: clearing both Wargal ambush squads completes cleanly
    {
      const player = rig.makePlayer();
      const tug = rig.makeTug();
      rig.campaign.startMission(14, player, tug);
      defeatAllBandits(player.pos);
      rig.campaign.update(0.05, 0.05, player, tug, () => {});
      assert(rig.completions.some((c) => c.id === 15), 'Mission 15 completes when both ambush squads are cleared');
    }

    // Mission 18: 3 waves transition with live non-zero counters and complete cleanly
    {
      const player = rig.makePlayer();
      const tug = rig.makeTug();
      rig.campaign.startMission(17, player, tug);
      for (let w = 1; w <= 2; w++) {
        defeatAllBandits(player.pos);
        const nextInfo = rig.campaign.update(0.05, w * 0.05, player, tug, () => {});
        assertEqual(rig.campaign.state.wave, w + 1, `Mission 18 advances to Wave ${w + 1}`);
        assert(
          !nextInfo.objectives[0].text.includes(': 0 remaining'),
          `Mission 18 Wave ${w + 1} counter must not show 0: "${nextInfo.objectives[0].text}"`
        );
      }
      defeatAllBandits(player.pos);
      rig.campaign.update(0.05, 0.2, player, tug, () => {});
      assert(rig.completions.some((c) => c.id === 18), 'Mission 18 completes after Wave 3');
    }

    // Mission 24: collecting both charters + exiting postern completes cleanly
    {
      const player = rig.makePlayer();
      const tug = rig.makeTug();
      rig.campaign.startMission(23, player, tug);
      for (const ch of rig.campaign.state.charters) ch.collect();
      player.pos.copy(rig.campaign.state.posternPos);
      rig.campaign.update(0.05, 0.05, player, tug, () => {});
      assert(rig.completions.some((c) => c.id === 24), 'Mission 24 completes after charters + postern exit');
    }

    // Mission 26: 2 waves advance with live counters and complete cleanly
    {
      const player = rig.makePlayer();
      const tug = rig.makeTug();
      rig.campaign.startMission(25, player, tug);
      defeatAllBandits(player.pos);
      const w2Info = rig.campaign.update(0.05, 0.05, player, tug, () => {});
      assertEqual(rig.campaign.state.wave, 2, 'Mission 26 advances to Wave 2');
      assert(
        !w2Info.objectives[0].text.includes('0 raiders left'),
        `Mission 26 Wave 2 counter must not show 0 raiders: "${w2Info.objectives[0].text}"`
      );
      defeatAllBandits(player.pos);
      rig.campaign.update(0.05, 0.1, player, tug, () => {});
      assert(rig.completions.some((c) => c.id === 26), 'Mission 26 completes cleanly after Wave 2');
    }

    // Mission 28: 3 phases (Outer Gate -> Courier Escort -> Captain Thornwall) complete cleanly
    {
      const player = rig.makePlayer();
      const tug = rig.makeTug();
      rig.campaign.startMission(27, player, tug);
      defeatAllBandits(player.pos);
      const p2Info = rig.campaign.update(0.05, 0.05, player, tug, () => {});
      assertEqual(rig.campaign.state.phase, 2, 'Mission 28 advances to Phase 2');
      assert(p2Info.objectives.length > 0 && p2Info.waypoint, 'Mission 28 Phase 2 has objectives & waypoint');
      player.pos.copy(rig.campaign.state.keepStepsPos);
      rig.campaign.villager.pos.copy(rig.campaign.state.keepStepsPos);
      const p3Info = rig.campaign.update(0.05, 0.1, player, tug, () => {});
      assertEqual(rig.campaign.state.phase, 3, 'Mission 28 advances to Phase 3');
      assert(p3Info.objectives.length > 0 && p3Info.waypoint, 'Mission 28 Phase 3 has objectives & waypoint');
      defeatAllBandits(player.pos);
      rig.campaign.update(0.05, 0.15, player, tug, () => {});
      assert(rig.completions.some((c) => c.id === 28), 'Mission 28 completes cleanly after Phase 3');
    }

    // F9 / Pause Skip fallback (forceCompleteMission) advances cleanly on any mission
    {
      const player = rig.makePlayer();
      const tug = rig.makeTug();
      const before = rig.completions.length;
      rig.campaign.startMission(10, player, tug);
      rig.campaign.forceCompleteMission();
      assertEqual(rig.completions.length, before + 1, 'F9 / Pause skip forceCompleteMission must invoke completion listener');
      assertEqual(rig.campaign.state.finished, true, 'forceCompleteMission marks mission finished');
    }
  });

  // =========================================================================
  // 6. Ranger Shop: Coin Rewards, Purchases, Mission Loadout & Persistence
  // =========================================================================
  const makeMemoryStorage = () => {
    const map = new Map();
    return {
      getItem: (k) => (map.has(k) ? map.get(k) : null),
      setItem: (k, v) => map.set(k, String(v)),
      removeItem: (k) => map.delete(k)
    };
  };

  test('Ranger Shop awards mission, stealth/headshot, first map/finale, repeat-clear, and daily stipend coins', () => {
    const storage = makeMemoryStorage();
    const shop = new ShopManager(storage);
    assertEqual(shop.getBalance(), DEFAULT_STARTING_COINS, 'Initial starting Ranger Marks balance');

    // First-time mission clear + Ghost stealth + 2 headshots + Oakleaf + First Map clear
    const m1 = MISSIONS[0];
    const r1 = shop.awardMissionReward({
      mission: m1,
      mapId: 'forest',
      headshots: 2,
      alerts: 0,
      peakVisibility: 45,
      earnedOakleaf: true
    });
    // 35 (mission) + 15 (ghost) + 8 (2 headshots) + 10 (oakleaf) + 40 (first map) = 108
    assertEqual(r1.total, 108, 'First mission clear reward total');
    assertEqual(shop.getBalance(), DEFAULT_STARTING_COINS + 108, 'Balance after first clear');

    // Repeat clear of same mission on same map still awards repeat-clear Marks without double-counting first map bonus
    const rRepeat = shop.awardMissionReward({
      mission: m1,
      mapId: 'forest',
      headshots: 1,
      alerts: 1,
      peakVisibility: 100,
      earnedOakleaf: false
    });
    // 20 (repeat) + 4 (1 headshot) = 24
    assertEqual(rRepeat.total, 24, 'Repeat mission clear reward total');

    // First-time Final Episode clear awards base 100 + first castle map 40 + first finale 120 = 260
    const mFinal = MISSIONS[FINAL_EPISODE_INDEX];
    const rFinal = shop.awardMissionReward({
      mission: mFinal,
      mapId: 'castle',
      headshots: 0,
      alerts: 1,
      peakVisibility: 100,
      earnedOakleaf: false
    });
    assertEqual(rFinal.total, 260, 'First Final Episode clear reward total');

    // Daily stipend claims once per day, blocks same-day repeat, and allows next day
    assertEqual(shop.canClaimDailyStipend('2026-12-30'), true, 'Daily stipend initially claimable');
    const s1 = shop.claimDailyStipend('2026-12-30');
    assertEqual(s1.ok, true, 'First stipend claim succeeds');
    assertEqual(s1.amount, DAILY_STIPEND_AMOUNT, 'Stipend awards exact daily amount');
    const sDup = shop.claimDailyStipend('2026-12-30');
    assertEqual(sDup.ok, false, 'Second same-day stipend claim rejected');
    assertEqual(shop.canClaimDailyStipend('2026-12-31'), true, 'Next day stipend becomes claimable');
  });

  test('Ranger Shop deducts coins on purchase, blocks insufficient funds, persists to localStorage, and equips missions', () => {
    const storage = makeMemoryStorage();
    const shop = new ShopManager(storage);
    assert(SHOP_ITEMS.length >= 6, 'Shop exposes arrow, knife, and field supply packs');

    // Starting with 50 Marks: cannot afford 80-Mark Reinforced Quiver yet
    const failRes = shop.purchaseItem('quiver_upgrade');
    assertEqual(failRes.ok, false, 'Purchase must fail when funds are insufficient');
    assertEqual(failRes.reason, 'insufficient_funds', 'Failure reason must be insufficient_funds');
    assertEqual(shop.getBalance(), DEFAULT_STARTING_COINS, 'Failed purchase must not deduct coins');

    // Claim daily stipend (+60 -> 110 Marks) and buy Arrow Bundle (30), Knife Pack (35), Healing Draught (40)
    shop.claimDailyStipend('2026-12-30');
    assertEqual(shop.getBalance(), 110, 'Balance after daily stipend');

    const buyArrows = shop.purchaseItem('arrows_15');
    assertEqual(buyArrows.ok, true, 'Arrow bundle purchase succeeds');
    assertEqual(shop.getBalance(), 80, 'Balance deducted by 30 Marks');

    const buyKnives = shop.purchaseItem('knives_5');
    assertEqual(buyKnives.ok, true, 'Knife pack purchase succeeds');
    assertEqual(shop.getBalance(), 45, 'Balance deducted by 35 Marks');

    const buyDraught = shop.purchaseItem('healing_draught');
    assertEqual(buyDraught.ok, true, 'Healing draught purchase succeeds');
    assertEqual(shop.getBalance(), 5, 'Balance deducted by 40 Marks');

    // Add coins and buy permanent Quiver Upgrade (80) + Stamina Tonic (35)
    shop.addCoins(120);
    assertEqual(shop.purchaseItem('quiver_upgrade').ok, true, 'Permanent quiver upgrade succeeds');
    assertEqual(shop.purchaseItem('stamina_tonic').ok, true, 'Stamina tonic purchase succeeds');
    const finalBal = shop.getBalance();
    assertEqual(finalBal, 10, 'Exact balance after upgrades');

    // Verify localStorage persistence by reloading a brand new ShopManager instance
    assert(storage.getItem(SHOP_STORAGE_KEY), 'Shop state persisted under SHOP_STORAGE_KEY');
    const reloaded = new ShopManager(storage);
    assertEqual(reloaded.getBalance(), finalBal, 'Reloaded balance matches saved balance');
    assertDeepEqual(reloaded.getInventory(), {
      bonusArrows: 15,
      quiverLevel: 1,
      bonusKnives: 5,
      healingDraughts: 1,
      staminaTonics: 1
    }, 'Reloaded inventory matches purchased supplies');
    assertEqual(reloaded.canClaimDailyStipend('2026-12-30'), false, 'Daily stipend date persisted across reload');

    // Verify mission loadout application on normal mission & respawn
    const player1 = { arrows: 18, knives: 5 };
    const load1 = reloaded.applyMissionLoadout(MISSIONS[0], player1);
    assertEqual(load1.arrowsAdded, 25, 'Normal mission gets +10 perm quiver + 15 reserve arrows');
    assertEqual(player1.arrows, 43, 'Player starting arrows include shop reserves');
    assertEqual(player1.knives, 10, 'Player starting knives include shop reserve');
    assertEqual(player1.healingDraughts, 1, 'Player receives carried Healing Draught');
    assertEqual(player1.staminaTonicActive, true, 'Player receives active Stamina Tonic');

    // Verify Mission 8 (knifeOnly) keeps arrows at 0 while still applying knives & field supplies
    const player8 = { arrows: 0, knives: 7 };
    const load8 = reloaded.applyMissionLoadout(MISSIONS[7], player8);
    assertEqual(load8.arrowsAdded, 0, 'Mission 8 knifeOnly keeps arrows at 0');
    assertEqual(player8.arrows, 0, 'Mission 8 player arrows remain 0');
    assertEqual(player8.knives, 12, 'Mission 8 still applies purchased knife pack');
    assertEqual(player8.healingDraughts, 1, 'Mission 8 still applies Healing Draught');

    // Verify victory supply consumption spends used consumables while keeping permanent quiver upgrade
    reloaded.consumeMissionSuppliesOnVictory({
      mission: MISSIONS[0],
      arrowsFired: 10,
      knivesSpent: 2,
      draughtsUsed: 1,
      tonicActive: true
    });
    assertDeepEqual(reloaded.getInventory(), {
      bonusArrows: 5,
      quiverLevel: 1,
      bonusKnives: 3,
      healingDraughts: 0,
      staminaTonics: 0
    }, 'Victory consumes used reserves while preserving permanent quiver upgrade');
  });

  test('Ranger Shop DOM binding opens/closes modal, buys via clickable cards, blocks double-click spam, and shows broke error', () => {
    // Verify real index.html & main.js contain required Shop modal DOM IDs & bindShopUI wiring
    if (indexHtmlSource) {
      for (const reqId of ['btn-main-shop', 'main-coin-pill', 'shop-screen', 'shop-back-btn', 'shop-balance-pill', 'shop-grid', 'shop-status', 'shop-stipend-btn']) {
        assert(indexHtmlSource.includes(`id="${reqId}"`), `index.html missing Shop element #${reqId}`);
      }
    }
    if (mainSource) {
      assert(mainSource.includes('bindShopUI('), 'src/main.js must wire Ranger Shop through bindShopUI()');
      assert(mainSource.includes('applyMissionLoadout('), 'src/main.js must apply Shop loadout when launching/respawning missions');
    }

    // Build a lightweight DOM harness (runs identically in Node 22 CI and headless browser)
    const makeEl = (tag = 'div', initialClasses = []) => {
      const classes = new Set(initialClasses);
      const listeners = new Map();
      const attrs = new Map();
      const el = {
        tagName: tag.toUpperCase(),
        children: [],
        dataset: {},
        textContent: '',
        _innerHTML: '',
        disabled: false,
        classList: {
          add: (...cs) => cs.forEach((c) => classes.add(c)),
          remove: (...cs) => cs.forEach((c) => classes.delete(c)),
          contains: (c) => classes.has(c),
          toggle: (c, force) => {
            if (force === undefined) {
              if (classes.has(c)) classes.delete(c);
              else classes.add(c);
            } else if (force) classes.add(c);
            else classes.delete(c);
          }
        },
        setAttribute: (k, v) => attrs.set(k, String(v)),
        getAttribute: (k) => attrs.get(k) || null,
        appendChild: (child) => {
          el.children.push(child);
          return child;
        },
        addEventListener: (type, fn) => {
          if (!listeners.has(type)) listeners.set(type, []);
          listeners.get(type).push(fn);
        },
        dispatch: (type, ev = {}) => {
          const eventObj = { target: el, preventDefault() {}, stopPropagation() {}, ...ev };
          for (const fn of listeners.get(type) || []) fn(eventObj);
        },
        get className() {
          return Array.from(classes).join(' ');
        },
        set className(val) {
          classes.clear();
          String(val || '').split(/\s+/).filter(Boolean).forEach((c) => classes.add(c));
        },
        get innerHTML() {
          return el._innerHTML;
        },
        set innerHTML(val) {
          el._innerHTML = String(val);
          if (val === '') el.children = [];
        }
      };
      return el;
    };

    const fakeDoc = { createElement: (tag) => makeEl(tag) };
    const fakeWin = makeEl('window');
    const shopScreen = makeEl('div', ['screen-overlay', 'shop-overlay', 'hidden']);
    const btnMainShop = makeEl('button');
    const closeBtn = makeEl('button');
    const stipendBtn = makeEl('button');
    const mainCoinPill = makeEl('button');
    const hudCoinBadge = makeEl('span');
    const shopBalancePill = makeEl('span');
    const loadoutSummary = makeEl('div');
    const statusEl = makeEl('div', ['shop-status', 'hidden']);
    const gridEl = makeEl('div');

    const storage = makeMemoryStorage();
    const shop = new ShopManager(storage);
    let fakeNow = 1000;
    let returnedTo = null;

    const ui = bindShopUI({
      shop,
      elements: {
        shopScreen,
        openTriggers: [{ el: btnMainShop, returnTo: 'MAIN_MENU' }],
        closeButton: closeBtn,
        stipendButton: stipendBtn,
        mainCoinPill,
        hudCoinBadge,
        shopBalancePill,
        loadoutSummary,
        statusEl,
        gridEl
      },
      onReturn: (state) => {
        returnedTo = state;
      },
      doc: fakeDoc,
      win: fakeWin,
      nowFn: () => fakeNow
    });

    // 1. Clicking Main Menu Shop button opens modal & renders clickable item cards
    assertEqual(ui.isOpen(), false, 'Shop starts hidden');
    btnMainShop.dispatch('click');
    assertEqual(ui.isOpen(), true, 'Clicking Main Menu Shop button opens #shop-screen');
    assertEqual(shopScreen.classList.contains('hidden'), false, '#shop-screen removes hidden class');
    assertEqual(gridEl.children.length, SHOP_ITEMS.length, 'Shop renders all item cards');

    // 2. Clicking Arrow Bundle card buys it, deducts Marks in localStorage, and updates displayed balances immediately
    const arrowCard = gridEl.children.find((c) => c.dataset.itemId === 'arrows_15');
    assert(arrowCard, 'Arrow bundle card rendered');
    arrowCard.dispatch('click');
    assertEqual(shop.getBalance(), 20, 'Buying 30-Mark Arrow Bundle deducts from 50 -> 20');
    assert(shopBalancePill.textContent.includes('20'), 'Shop balance pill updates immediately');
    assert(mainCoinPill.textContent.includes('20'), 'Main Menu coin pill updates immediately');
    assert(hudCoinBadge.textContent.includes('20'), 'HUD coin badge updates immediately');
    assertEqual(statusEl.classList.contains('hidden'), false, 'Purchase shows status feedback');
    assertEqual(statusEl.classList.contains('error'), false, 'Successful purchase status is non-error');

    // 3. Rapid double-click spam (< cooldown) on the same item card is blocked without double deduction
    shop.addCoins(100); // 120 Marks
    ui.render();
    const arrowCard2 = gridEl.children.find((c) => c.dataset.itemId === 'arrows_15');
    fakeNow += 50; // Within PURCHASE_COOLDOWN_MS
    arrowCard2.dispatch('click');
    assertEqual(shop.getBalance(), 120, 'Double-click spam within cooldown must not deduct coins');

    // After cooldown expires, buying works again
    fakeNow += PURCHASE_COOLDOWN_MS + 50;
    const arrowCard3 = gridEl.children.find((c) => c.dataset.itemId === 'arrows_15');
    arrowCard3.dispatch('click');
    assertEqual(shop.getBalance(), 90, 'Purchase succeeds once cooldown elapses');

    // 4. Clicking an unaffordable item card when broke shows clear error feedback without deducting coins
    shop.coins = 10;
    ui.render();
    fakeNow += PURCHASE_COOLDOWN_MS + 50;
    const quiverCard = gridEl.children.find((c) => c.dataset.itemId === 'quiver_upgrade');
    quiverCard.dispatch('click');
    assertEqual(shop.getBalance(), 10, 'Failed broke purchase must not deduct coins');
    assertEqual(statusEl.classList.contains('error'), true, 'Broke purchase displays error feedback');
    assert(statusEl.textContent.includes('Not enough Ranger Marks'), 'Error message explains insufficient funds');

    // 5. Close button & Escape key both close the Shop modal cleanly
    closeBtn.dispatch('click');
    assertEqual(ui.isOpen(), false, 'Close button hides #shop-screen');
    assertEqual(returnedTo, 'MAIN_MENU', 'Close returns cleanly to MAIN_MENU');

    btnMainShop.dispatch('click');
    assertEqual(ui.isOpen(), true, 'Shop re-opens cleanly');
    fakeWin.dispatch('keydown', { code: 'Escape' });
    assertEqual(ui.isOpen(), false, 'Escape key closes #shop-screen');
  });

  const results = [];
  for (const c of cases) {
    try {
      await c.fn();
      results.push({ name: c.name, passed: true });
    } catch (err) {
      results.push({ name: c.name, passed: false, error: err && err.message ? err.message : String(err) });
    }
  }
  const passed = results.filter((r) => r.passed).length;
  const failed = results.length - passed;
  return { total: results.length, passed, failed, results };
}
