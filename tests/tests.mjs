import {
  MAP_REGISTRY,
  MAP_CATALOG,
  LANDMARKS,
  normalizeMapId,
  setActiveMapId,
  getActiveMapId,
  getTerrainHeight
} from '../src/world.js';
import { MISSIONS, MAIN_CAMPAIGN_COUNT, FINAL_EPISODE_INDEX } from '../src/missions.js';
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

export async function runAllTests({ worldSource = '' } = {}) {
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
