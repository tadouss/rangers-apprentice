import * as THREE from 'three';
import { createVillagerModel, createBanditModel, createTugModel } from './models.js';
import { getTerrainHeight, LANDMARKS, disposeObject3D } from './world.js';

const STORAGE_KEY = 'rangers_apprentice_campaign_v3';

export const MISSIONS = [
  {
    id: 1,
    code: 'Mission 1',
    title: 'The Vanishing Scout',
    tag: 'Tracking & Stealth',
    mapId: 'forest',
    weather: 'clear',
    haltBriefing:
      '“One of Crowley’s border scouts missed his dawn report, Will. Find his camp, let your eyes read the dirt, and bring back his cipher without stirring the woods.”',
    summary:
      'Locate a missing royal scout’s campsite, activate Ranger Sense [{sense}] to trace faint footprints and broken twigs through the pines, and recover his hidden message [{interact}] without alerting nearby patrols.',
    bonusLabel: 'Never reach 100% visibility (No alarms raised)',
    timeOfDay: 0.27,
    fogBoost: 0.002,
    windBoost: 0,
    startMounted: false,
    startPos: { x: -38, z: 38, yaw: 2.3, camYaw: -0.84 },
    tugPos: { x: -32, z: 36 },
    arrows: 18,
    knives: 5
  },
  {
    id: 2,
    code: 'Mission 2',
    title: 'Shadows on the Road',
    tag: 'Ambush & Distraction',
    mapId: 'forest',
    weather: 'clear',
    haltBriefing:
      '“Brigands have posted a fire beacon along the trade road. A clever Ranger uses a thrown pebble or a quiet Saxe blade—don’t let a single spark reach that pitch.”',
    summary:
      'Bandit sentries patrol the forest trade road beside a warning beacon. Use your mottled cloak, Saxe knives [{knife}], or pebble distractions [{pebble}] to slip past or neutralize the patrol and sabotage the beacon [{interact}] before it is lit.',
    bonusLabel: 'Complete with zero alarms raised',
    timeOfDay: 0.57,
    fogBoost: 0.001,
    windBoost: 0.4,
    startMounted: false,
    startPos: { x: -24, z: 22, yaw: 2.32, camYaw: -0.82 },
    tugPos: { x: -29, z: 25 },
    arrows: 16,
    knives: 5
  },
  {
    id: 3,
    code: 'Mission 3',
    title: 'The Midnight Rescue',
    tag: 'Camp Infiltration',
    mapId: 'forest',
    weather: 'clear',
    haltBriefing:
      '“They took a farmhand from Redmont at dusk and chained him by the central tent. Kill their campfires if you must, keep your hood low, and get him back to the treeline alive.”',
    summary:
      'Infiltrate the bandit camp under moonlight. Extinguish campfires and torches [{interact}] to stay unseen, free the captured villager [{interact}] tied near the central tent, and escort them safely back to the treeline.',
    bonusLabel: 'Never reach 100% visibility & douse 2+ fires',
    timeOfDay: 0.94,
    fogBoost: 0.003,
    windBoost: 0.2,
    startMounted: false,
    startPos: { x: 16, z: -14, yaw: 2.35, camYaw: -0.8 },
    tugPos: { x: 11, z: -9 },
    arrows: 18,
    knives: 5
  },
  {
    id: 4,
    code: 'Mission 4',
    title: 'Urgent Dispatch',
    tag: 'Horseback Chase on Tug',
    mapId: 'skandia',
    weather: 'clear',
    haltBriefing:
      '“Raiders are riding hard for the Baron’s outpost, and Tug is the fastest mount in the fief. Jump the timber, watch for trail spikes, and loose from the saddle if they close in.”',
    summary:
      'Gallop Tug along the winding trail to deliver a sealed warning to the Baron’s outpost before time expires. Leap fallen logs [{jump}], dodge ambush traps, and shoot pursuing riders from horseback.',
    bonusLabel: 'Deliver with at least 20 seconds remaining',
    timeOfDay: 0.71,
    fogBoost: 0.001,
    windBoost: 1.0,
    startMounted: true,
    startPos: { x: -40, z: 39, yaw: 2.32, camYaw: -0.82 },
    tugPos: { x: -40, z: 39 },
    arrows: 24,
    knives: 5,
    timeLimit: 75
  },
  {
    id: 5,
    code: 'Mission 5',
    title: 'Sabotage the Outpost',
    tag: 'Longbow Mastery',
    mapId: 'castle',
    weather: 'clear',
    haltBriefing:
      '“Crosswind’s howling off the ridge today—just the kind of shot that separates an apprentice from a full Ranger. Snuff their three lantern-bearers and sever that bridge rope.”',
    summary:
      'Approach the enemy hillside lookout tower from long range in stiff forest winds. Use wind-compensated Longbow shots to take out the 3 lantern-bearers and sever the bridge support rope.',
    bonusLabel: 'Finish using fewer than 8 arrows',
    timeOfDay: 0.34,
    fogBoost: 0.002,
    windBoost: 2.4,
    startMounted: false,
    startPos: { x: 11, z: -8, yaw: 2.34, camYaw: -0.8 },
    tugPos: { x: 5, z: -3 },
    arrows: 26,
    knives: 5
  },
  {
    id: 6,
    code: 'Mission 6',
    title: "The Warlord's Clearing",
    tag: 'Boss Encounter',
    mapId: 'wargal',
    weather: 'mist',
    haltBriefing:
      '“Warlord Kael thinks the ruins and evening fog will hide him. Drop his fast flankers with your Saxe knife, vanish back into the mist, and make every arrow count.”',
    summary:
      'Track the bandit warlord into the mist-shrouded mossy ruins. Blend into the fog to reposition, use Saxe knives against fast flankers, and land stealth Longbow shots to defeat the Warlord.',
    bonusLabel: 'Land at least 3 headshots during the encounter',
    timeOfDay: 0.77,
    fogBoost: 0.0095,
    windBoost: 0.8,
    startMounted: false,
    startPos: { x: -30, z: 27, yaw: 2.32, camYaw: -0.82 },
    tugPos: { x: -35, z: 30 },
    arrows: 26,
    knives: 6
  },
  // --- NEW MISSIONS 7 THROUGH 12 ---
  {
    id: 7,
    code: 'Mission 7',
    title: 'Shadows in the Mist',
    tag: 'Dense Fog Tracking',
    mapId: 'wargal',
    weather: 'mist',
    haltBriefing:
      '“Valley fog’s thick as mutton broth this morning—neither you nor their sentries will see ten paces. Follow the mud ruts with Ranger Sense and mark their stolen supply wagon without starting a brawl.”',
    summary:
      'Thick morning fog blankets the valley, lowering sightlines for everyone. Activate Ranger Sense [{sense}] to track the stolen supply wagon across muddy trails and mark the ambush point [{interact}] without engaging.',
    bonusLabel: 'Zero combat engagements & no alarms raised',
    timeOfDay: 0.24,
    fogBoost: 0.022,
    windBoost: 0.3,
    startMounted: false,
    startPos: { x: -34, z: 30, yaw: 2.32, camYaw: -0.82 },
    tugPos: { x: -38, z: 34 },
    arrows: 14,
    knives: 5
  },
  {
    id: 8,
    code: 'Mission 8',
    title: 'Silence the Scouts',
    tag: 'Saxe Knife Challenge',
    mapId: 'skandia',
    weather: 'clear',
    haltBriefing:
      '“Four scouts are nestled in the bushes and brush overlooking the border bridge, horns at their lips. Leave your bow strung on your back—quiet steel and Saxe knives only, Will.”',
    summary:
      'Four enemy scouts watch the border bridge with warning horns. Silently neutralize all four using ONLY Saxe throwing knives [{knife}] and stealth takedowns before any scout blows their horn.',
    bonusLabel: 'No alarms raised & retrieve 2+ Saxe knives',
    knifeOnly: true,
    timeOfDay: 0.44,
    fogBoost: 0.002,
    windBoost: 0.5,
    startMounted: false,
    startPos: { x: -16, z: 16, yaw: 2.32, camYaw: -0.82 },
    tugPos: { x: -22, z: 20 },
    arrows: 0,
    knives: 7
  },
  {
    id: 9,
    code: 'Mission 9',
    title: 'The Burning Bridge',
    tag: 'Timed Sabotage',
    mapId: 'skandia',
    weather: 'clear',
    haltBriefing:
      '“An enemy vanguard is marching on the wooden river bridge at dusk. Ride Tug down with the oil flasks, cut both support ropes with your longbow, and clear the treeline before the whole span drops.”',
    summary:
      'At dusk, ride Tug to deliver oil flasks to the wooden river bridge [{interact}], sever both support ropes with precise Longbow shots, and escape back across the treeline before time expires.',
    bonusLabel: 'Finish with at least 25 seconds remaining',
    timeOfDay: 0.72,
    fogBoost: 0.0025,
    windBoost: 1.5,
    startMounted: true,
    startPos: { x: -28, z: 25, yaw: 2.32, camYaw: -0.82 },
    tugPos: { x: -28, z: 25 },
    arrows: 22,
    knives: 5,
    timeLimit: 90
  },
  {
    id: 10,
    code: 'Mission 10',
    title: 'Through the Wargal Pass',
    tag: 'High-Risk Stealth',
    mapId: 'wargal',
    weather: 'clear',
    haltBriefing:
      '“Too many blades hold Wargal Pass for a straight fight. Hug the canyon rock shadows, keep your mottled cloak still, and toss a pebble [{pebble}] whenever a patrol blocks the ledge.”',
    summary:
      'Sneak through the narrow, heavily guarded rocky canyon at night. Blend into shadows and rock ledges with your mottled cloak, lure patrols with pebble distractions [{pebble}], and reach the far pass exit.',
    bonusLabel: 'Never reach 100% visibility (Pure Ghost)',
    timeOfDay: 0.95,
    fogBoost: 0.004,
    windBoost: 0.6,
    startMounted: false,
    startPos: { x: -32, z: 28, yaw: 2.32, camYaw: -0.82 },
    tugPos: { x: -37, z: 32 },
    arrows: 16,
    knives: 5
  },
  {
    id: 11,
    code: 'Mission 11',
    title: 'Defenders of Redmont',
    tag: 'Village Defense',
    mapId: 'castle',
    weather: 'rain',
    haltBriefing:
      '“Raiders are hitting the border farmstead in the rain! Hold the high ground with your longbow, and stay ready to swing onto Tug when their flankers rush the rear fence.”',
    summary:
      'Bandits launch a rainy assault on the border farmstead. Hold the high ground with your Longbow, reposition between cover, and ride Tug to intercept fast flankers trying to breach the rear fence.',
    bonusLabel: 'Keep farmstead rear fence above 75% integrity',
    timeOfDay: 0.52,
    fogBoost: 0.005,
    windBoost: 1.6,
    startMounted: false,
    startPos: { x: -32, z: 33, yaw: 2.34, camYaw: -0.8 },
    tugPos: { x: -27, z: 36 },
    arrows: 32,
    knives: 6
  },
  {
    id: 12,
    code: 'Mission 12',
    title: 'Citadel of the Shadow',
    tag: 'Grand Finale',
    mapId: 'castle',
    weather: 'storm',
    haltBriefing:
      '“This is where it ends, apprentice. Use the storm to mask your cloak, spot their pressure plates with Ranger Sense, kill both lookout beacons from range, and bring down Commander Malakor.”',
    summary:
      'Infiltrate the ruined stone fortress during a heavy storm. Track hidden pressure traps [{sense}], snipe both corner lookout beacons from range, slip past torchlight patrols, and defeat Commander Malakor in the courtyard.',
    bonusLabel: 'Use fewer than 18 arrows & trigger zero traps',
    timeOfDay: 0.92,
    fogBoost: 0.006,
    windBoost: 2.2,
    startMounted: false,
    startPos: { x: 10, z: -8, yaw: 2.34, camYaw: -0.8 },
    tugPos: { x: 4, z: -3 },
    arrows: 30,
    knives: 6
  },
  // --- NEW MISSIONS 13 THROUGH 18 ---
  {
    id: 13,
    code: 'Mission 13',
    title: 'The Signal Fire',
    tag: 'Coastal Beacon Race',
    mapId: 'skandia',
    weather: 'clear',
    haltBriefing:
      '“Skandian raiders are making for the frozen docks at dusk. Light all three coastal signal beacons with flint [{interact}] or fire arrows before their vanguard reaches the pier.”',
    summary:
      'Light 3 unlit coastal beacons along the Skandian Coast using flint [{interact}] or Longbow fire arrows from range before approaching raiders reach the dock.',
    bonusLabel: 'Light at least 1 beacon with a Longbow shot',
    timeOfDay: 0.74,
    fogBoost: 0.002,
    windBoost: 1.2,
    startMounted: true,
    startPos: { x: -34, z: 32, yaw: 2.32, camYaw: -0.82 },
    tugPos: { x: -34, z: 32 },
    arrows: 24,
    knives: 5
  },
  {
    id: 14,
    code: 'Mission 14',
    title: 'Courtyard Conspiracy',
    tag: 'Shadow Tailing',
    mapId: 'castle',
    weather: 'clear',
    haltBriefing:
      '“A courier inside Castle Redmont is passing Baron’s patrol schedules to a traitor. Tail him through the torch-lit stone alcoves without being seen, and claim the letter he drops.”',
    summary:
      'Tail a suspicious messenger through the torch-lit Castle Redmont courtyard using your mottled cloak without getting spotted, then recover his dropped conspiracy letter [{interact}].',
    bonusLabel: 'Never reach 100% visibility while tailing',
    timeOfDay: 0.93,
    fogBoost: 0.002,
    windBoost: 0.4,
    startMounted: false,
    startPos: { x: -24, z: 24, yaw: 2.32, camYaw: -0.82 },
    tugPos: { x: -30, z: 28 },
    arrows: 16,
    knives: 5
  },
  {
    id: 15,
    code: 'Mission 15',
    title: 'Echoes in the Canyon',
    tag: 'Ambush Clearing',
    mapId: 'wargal',
    weather: 'mist',
    haltBriefing:
      '“Two ambush squads have dug in along the rocky ledges of Wargal Pass. Pick them off with your longbow or Saxe knives—and trust your Ranger Sense to track down any stragglers.”',
    summary:
      'Clear 2 enemy ambush squads hidden along the misty ledges of Wargal Pass using Longbow shots or Saxe throwing knives. Compass pulses highlight the final 1–2 targets.',
    bonusLabel: 'Land at least 3 headshots or unseen stealth hits',
    timeOfDay: 0.42,
    fogBoost: 0.0075,
    windBoost: 1.1,
    startMounted: false,
    startPos: { x: -32, z: 29, yaw: 2.32, camYaw: -0.82 },
    tugPos: { x: -37, z: 33 },
    arrows: 26,
    knives: 6
  },
  {
    id: 16,
    code: 'Mission 16',
    title: 'The Runaway Pony',
    tag: 'Tracking & Escort',
    mapId: 'forest',
    weather: 'clear',
    haltBriefing:
      '“A royal courier’s horse bolted into Redmont Forest after a skirmish. Follow the disturbed hoofprints with Ranger Sense [{sense}], calm the pony [{interact}], and ride Tug beside it back to camp.”',
    summary:
      'Track disturbed hoofprints through the pine forest with Ranger Sense [{sense}] to locate and calm a frightened messenger horse [{interact}], then guide it beside Tug back to the safe camp.',
    bonusLabel: 'Calm and return the pony with zero alarms raised',
    timeOfDay: 0.29,
    fogBoost: 0.002,
    windBoost: 0.4,
    startMounted: false,
    startPos: { x: -34, z: 32, yaw: 2.32, camYaw: -0.82 },
    tugPos: { x: -29, z: 35 },
    arrows: 18,
    knives: 5
  },
  {
    id: 17,
    code: 'Mission 17',
    title: 'Frostbite Outpost',
    tag: 'Snowy Infiltration',
    mapId: 'skandia',
    weather: 'clear',
    haltBriefing:
      '“Raiders have set up a snowy watchtower outpost by the fjord with their winter sea charts on the central table. Distract the lookouts with pebbles [{pebble}] or silent steel, steal the chart [{interact}], and vanish.”',
    summary:
      'Infiltrate the snowy Skandian watchtower outpost, silently neutralize or distract the lookouts [{pebble}], steal the enemy sea chart from the central table [{interact}], and reach the extraction ridge.',
    bonusLabel: 'Never reach 100% visibility (No alarms raised)',
    timeOfDay: 0.90,
    fogBoost: 0.0025,
    windBoost: 1.4,
    startMounted: false,
    startPos: { x: 12, z: -10, yaw: 2.34, camYaw: -0.8 },
    tugPos: { x: 6, z: -5 },
    arrows: 20,
    knives: 6
  },
  {
    id: 18,
    code: 'Mission 18',
    title: 'Dawn of the Ranger',
    tag: 'Castle Gate Finale (3 Waves)',
    mapId: 'castle',
    weather: 'clear',
    haltBriefing:
      '“First light is breaking over Castle Redmont, and three waves of raiders are charging the outer gate. Hold them with longbow, Saxe knives, and Tug—show them what a true Ranger can do.”',
    summary:
      'Defend the Castle Redmont outer gate at dawn against 3 escalating waves of raiders using your Longbow, Saxe knives, and Tug on the courtyard approach.',
    bonusLabel: 'Keep Castle Gate above 75% integrity across all 3 waves',
    timeOfDay: 0.21,
    fogBoost: 0.0015,
    windBoost: 1.1,
    startMounted: false,
    startPos: { x: -28, z: 29, yaw: 2.34, camYaw: -0.8 },
    tugPos: { x: -23, z: 32 },
    arrows: 34,
    knives: 6
  }
];

export class CampaignManager {
  constructor(scene, world, bandits, sound, onFeed, onMissionComplete, onMissionFail) {
    this.scene = scene;
    this.world = world;
    this.bandits = bandits;
    this.sound = sound;
    this.onFeed = onFeed;
    this.onMissionComplete = onMissionComplete;
    this.onMissionFail = onMissionFail;

    this.unlockedCount = 1; // 1..12
    this.completedIds = new Set();
    this.oakleafIds = new Set(); // Missions where Optional Bonus Objective was earned!
    this.lastMissionIndex = 0;
    this._loadProgress();

    this.activeIndex = Math.min(this.lastMissionIndex, this.unlockedCount - 1);
    this.activeMission = MISSIONS[this.activeIndex];
    this.state = {};
    this.villager = null;
    this.messenger = null;
    this.runawayPony = null;
    this.extractionMarker = null;
    this.timerRemaining = null;
  }

  _loadProgress() {
    try {
      const raw =
        localStorage.getItem(STORAGE_KEY) ||
        localStorage.getItem('rangers_apprentice_campaign_v2') ||
        localStorage.getItem('rangers_apprentice_campaign_v1');
      if (raw) {
        const data = JSON.parse(raw);
        if (typeof data.unlockedCount === 'number') {
          this.unlockedCount = Math.max(1, Math.min(MISSIONS.length, data.unlockedCount));
        }
        if (Array.isArray(data.completedIds)) {
          this.completedIds = new Set(data.completedIds);
        }
        if (Array.isArray(data.oakleafIds)) {
          this.oakleafIds = new Set(data.oakleafIds);
        }
        if (typeof data.lastMissionIndex === 'number') {
          this.lastMissionIndex = Math.max(0, Math.min(MISSIONS.length - 1, data.lastMissionIndex));
        }
      }
    } catch (_) {}
  }

  _saveProgress() {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          unlockedCount: this.unlockedCount,
          completedIds: Array.from(this.completedIds),
          oakleafIds: Array.from(this.oakleafIds),
          lastMissionIndex: this.lastMissionIndex
        })
      );
    } catch (_) {}
  }

  unlockAll() {
    this.unlockedCount = MISSIONS.length;
    this._saveProgress();
  }

  markCompleted(missionId, earnedOakleaf = false) {
    this.completedIds.add(missionId);
    if (earnedOakleaf) {
      this.oakleafIds.add(missionId);
    }
    const nextUnlock = Math.min(MISSIONS.length, missionId + 1);
    if (nextUnlock > this.unlockedCount) {
      this.unlockedCount = nextUnlock;
    }
    this.lastMissionIndex = Math.min(MISSIONS.length - 1, missionId);
    this._saveProgress();
  }

  isUnlocked(index) {
    return index < this.unlockedCount;
  }

  hasOakleaf(missionId) {
    return this.oakleafIds.has(missionId);
  }

  startMission(index, player, tug, overrideMapId = null) {
    this.activeIndex = Math.max(0, Math.min(MISSIONS.length - 1, index));
    this.lastMissionIndex = this.activeIndex;
    this._saveProgress();

    const m = MISSIONS[this.activeIndex];
    this.activeMission = m;

    // Load the selected map (or this mission's assigned home map) BEFORE spawning mission props & actors!
    const targetMap = overrideMapId || m.mapId || 'forest';
    if (this.world.mapId !== targetMap) {
      this.world.loadMap(targetMap);
    } else {
      this.world.clearMissionProps();
    }
    if (this.villager) {
      this.scene.remove(this.villager.model.root);
      disposeObject3D(this.villager.model.root, this.world.textures);
      this.villager = null;
    }
    if (this.messenger) {
      this.scene.remove(this.messenger.model.root);
      disposeObject3D(this.messenger.model.root, this.world.textures);
      this.messenger = null;
    }
    if (this.runawayPony) {
      this.scene.remove(this.runawayPony.model.root);
      disposeObject3D(this.runawayPony.model.root, this.world.textures);
      this.runawayPony = null;
    }
    if (this.extractionMarker) {
      this.scene.remove(this.extractionMarker);
      disposeObject3D(this.extractionMarker, this.world.textures);
      this.extractionMarker = null;
    }
    if (this.world.lootChest) {
      this.world.lootChest.group.visible = false;
    }

    this.world.timeOfDay = m.timeOfDay;
    this.world.fogBoost = m.fogBoost;
    this.world.windBoost = m.windBoost;
    this.world.setWeather(m.weather || 'clear');
    this.timerRemaining = m.timeLimit || null;

    // Guaranteed safe collision-free spawns for Will & Tug on ANY map!
    const safeP = this.world.findSafeSpawn(m.startPos.x, m.startPos.z, 0.7);
    player.pos.set(safeP.x, getTerrainHeight(safeP.x, safeP.z), safeP.z);
    player.yaw = m.startPos.yaw;
    player.arrows = m.arrows;
    player.knives = m.knives;
    if (m.knifeOnly) {
      player.weapon = 'knife';
    }

    tug.reset();
    const safeT = m.startMounted
      ? safeP
      : this.world.findSafeSpawn(m.tugPos.x, m.tugPos.z, 0.9);
    tug.pos.set(safeT.x, getTerrainHeight(safeT.x, safeT.z), safeT.z);
    tug.yaw = m.startPos.yaw;
    tug.model.root.position.copy(tug.pos);
    tug.model.root.rotation.y = tug.yaw;
    if (m.startMounted) {
      player.mounted = true;
      tug.mounted = true;
    }

    this.state = {
      finished: false,
      peakVisibility: 0,
      arrowsFired: 0,
      trapsTriggered: 0,
      shotsHitEnemy: 0
    };

    switch (m.id) {
      case 1: this._setupMission1(); break;
      case 2: this._setupMission2(); break;
      case 3: this._setupMission3(); break;
      case 4: this._setupMission4(); break;
      case 5: this._setupMission5(); break;
      case 6: this._setupMission6(); break;
      case 7: this._setupMission7(); break;
      case 8: this._setupMission8(); break;
      case 9: this._setupMission9(); break;
      case 10: this._setupMission10(); break;
      case 11: this._setupMission11(); break;
      case 12: this._setupMission12(); break;
      case 13: this._setupMission13(); break;
      case 14: this._setupMission14(); break;
      case 15: this._setupMission15(); break;
      case 16: this._setupMission16(); break;
      case 17: this._setupMission17(); break;
      case 18: this._setupMission18(); break;
    }

    return m;
  }

  recordArrowFired() {
    this.state.arrowsFired = (this.state.arrowsFired || 0) + 1;
  }

  recordEnemyHit() {
    this.state.shotsHitEnemy = (this.state.shotsHitEnemy || 0) + 1;
  }

  evaluateBonusObjective(runStats) {
    const id = this.activeMission.id;
    const peak = this.state.peakVisibility || 0;
    const alerts = this.bandits.alertsTriggered || 0;
    const arrows = this.state.arrowsFired || 0;

    switch (id) {
      case 1: return peak < 100 && alerts === 0;
      case 2: return alerts === 0;
      case 3: return peak < 100 && (this.state.firesDoused || 0) >= 2;
      case 4: return (this.timerRemaining || 0) >= 20;
      case 5: return arrows < 8;
      case 6: return (runStats.headshots || 0) >= 3;
      case 7: return alerts === 0 && (this.state.shotsHitEnemy || 0) === 0;
      case 8: return alerts === 0 && (runStats.knivesRetrieved || 0) >= 2;
      case 9: return (this.timerRemaining || 0) >= 25;
      case 10: return peak < 100 && alerts === 0;
      case 11: return (this.state.fenceHp || 0) >= 75;
      case 12: return arrows < 18 && (this.state.trapsTriggered || 0) === 0;
      case 13: return Boolean(this.state.litByArrow);
      case 14: return peak < 100 && alerts === 0;
      case 15: return (runStats.headshots || 0) + (runStats.stealthHits || 0) >= 3;
      case 16: return alerts === 0;
      case 17: return peak < 100 && alerts === 0;
      case 18: return (this.state.gateHp || 0) >= 75;
      default: return false;
    }
  }

  // --- Missions 1–6 ---
  _setupMission1() {
    this.state.campFound = false;
    this.state.senseUsed = false;
    this.state.messageFound = false;
    const cSafe = this.world.findSafeSpawn(-22, 24, 2.0);
    const mSafe = this.world.findSafeSpawn(15, -11, 1.8);
    this.state.campsite = this.world.spawnScoutCampsite(cSafe.x, cSafe.z);
    this.state.messageObj = this.world.spawnHiddenMessage(mSafe.x, mSafe.z);

    this.world.addMissionTrackTrail([
      new THREE.Vector3(cSafe.x, 0, cSafe.z),
      new THREE.Vector3(-15, 0, 17),
      new THREE.Vector3(-8, 0, 10),
      new THREE.Vector3(2, 0, 1),
      new THREE.Vector3(10, 0, -6),
      new THREE.Vector3(mSafe.x, 0, mSafe.z)
    ]);

    this.bandits.spawnSquad([
      { name: 'Forest Patrolman', x: -3, z: 6, yaw: 1.5, patrol: [new THREE.Vector3(-10, 0, 13), new THREE.Vector3(2, 0, 2), new THREE.Vector3(8, 0, -4)] },
      { name: 'Ruins Sentry', isArcher: true, x: 9, z: -5, yaw: -2.2, patrol: [new THREE.Vector3(13, 0, -8), new THREE.Vector3(4, 0, -1), new THREE.Vector3(12, 0, -14)] },
      { name: 'Pine Scout', x: 19, z: -16, yaw: 2.5 }
    ]);
  }

  _setupMission2() {
    const bSafe = this.world.findSafeSpawn(19, -11, 2.2);
    this.state.beacon = this.world.spawnWarningBeacon(bSafe.x, bSafe.z);
    this.state.beaconSabotaged = false;

    this.bandits.spawnSquad([
      { name: 'Road Sentry', x: -7, z: 9, yaw: -0.9, patrol: [new THREE.Vector3(-12, 0, 14), new THREE.Vector3(1, 0, 3)] },
      { name: 'Road Marauder', x: 6, z: -1, yaw: 2.2, patrol: [new THREE.Vector3(1, 0, 3), new THREE.Vector3(13, 0, -7)] },
      { name: 'Beacon Runner', tag: 'beacon_runner', x: 14, z: -8, yaw: 2.5, patrol: [new THREE.Vector3(11, 0, -5), new THREE.Vector3(17, 0, -10)] },
      { name: 'Beacon Bowman', isArcher: true, tag: 'beacon_runner', x: 22, z: -13, yaw: 2.4 }
    ]);
  }

  _setupMission3() {
    const c = LANDMARKS.camp;
    this.state.firesDoused = 0;
    this.state.villagerFreed = false;
    const exSafe = this.world.findSafeSpawn(14, -12, 2.0);
    this.state.extractPos = new THREE.Vector3(exSafe.x, getTerrainHeight(exSafe.x, exSafe.z), exSafe.z);

    this.world.spawnCampTorches([
      [c.x - 8, c.z + 6],
      [c.x + 5, c.z - 2],
      [c.x - 1, c.z - 6]
    ]);

    const vSafe = this.world.findSafeSpawn(c.x + 2.5, c.z - 5.0, 1.4);
    const vModel = createVillagerModel();
    vModel.setBound(true);
    const vPos = new THREE.Vector3(vSafe.x, getTerrainHeight(vSafe.x, vSafe.z), vSafe.z);
    vModel.root.position.copy(vPos);
    this.scene.add(vModel.root);
    this.villager = { model: vModel, pos: vPos, freed: false };

    this.extractionMarker = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: this.world.textures.glow, color: 0x7ef2a6, transparent: true, opacity: 0.72, depthWrite: false })
    );
    this.extractionMarker.position.set(exSafe.x, getTerrainHeight(exSafe.x, exSafe.z) + 2.2, exSafe.z);
    this.extractionMarker.scale.set(2.4, 2.4, 1);
    this.extractionMarker.visible = false;
    this.scene.add(this.extractionMarker);

    this.bandits.spawnSquad([
      { name: 'Night Gate Guard', x: c.x - 10, z: c.z + 8, yaw: 2.3, patrol: [new THREE.Vector3(c.x - 12, 0, c.z + 10), new THREE.Vector3(c.x - 6, 0, c.z + 6)] },
      { name: 'Campfire Watcher', x: c.x - 3, z: c.z + 2, yaw: -1.1 },
      { name: 'Torch Bowman', isArcher: true, x: c.x + 5, z: c.z + 2, yaw: 2.9 },
      { name: 'Prisoner Guard', x: c.x + 1, z: c.z - 2, yaw: 0.4, patrol: [new THREE.Vector3(c.x - 2, 0, c.z - 4), new THREE.Vector3(c.x + 6, 0, c.z - 5)] },
      { name: 'Perimeter Sentry', x: c.x + 9, z: c.z - 4, yaw: -1.6 }
    ]);
  }

  _setupMission4() {
    this.state.outpost = this.world.spawnBaronOutpost(45, -41);
    this.world.spawnAmbushTraps([[-17, 17], [-4, 8], [15, -7], [30, -24]]);
    this.bandits.spawnSquad([
      { name: 'Bandit Outrider', isMounted: true, isArcher: true, startAlert: true, x: -26, z: 30, yaw: 2.3 },
      { name: 'Trail Pursuer', isMounted: true, isArcher: true, startAlert: true, x: -6, z: 14, yaw: 2.3 },
      { name: 'Raider Horseman', isMounted: true, isArcher: true, startAlert: true, x: 16, z: -4, yaw: 2.3 }
    ]);
  }

  _setupMission5() {
    this.state.ropeSevered = false;
    this.state.bridge = this.world.spawnLookoutTowerAndBridge(38, -32, () => {
      this.state.ropeSevered = true;
      this.onFeed('Bridge support rope severed! Enemy reinforcements cut off!', 'gold');
    });
    const tTop = this.state.bridge.towerTopPos;
    this.bandits.spawnSquad([
      { name: 'Tower Lantern-Bearer', tag: 'lantern', isArcher: true, isLanternBearer: true, fixedY: tTop.y, x: tTop.x, z: tTop.z, yaw: -0.8 },
      { name: 'Bridge Lantern-Bearer', tag: 'lantern', isArcher: true, isLanternBearer: true, x: 29, z: -25, yaw: -0.9, patrol: [new THREE.Vector3(27, 0, -23), new THREE.Vector3(33, 0, -28)] },
      { name: 'Outpost Lantern-Bearer', tag: 'lantern', isLanternBearer: true, x: 42, z: -38, yaw: -0.7, patrol: [new THREE.Vector3(39, 0, -37), new THREE.Vector3(45, 0, -33)] }
    ]);
  }

  _setupMission6() {
    this.state.clearingReached = false;
    const r = LANDMARKS.ruins;
    this.world.addMissionTrackTrail([
      new THREE.Vector3(-28, 0, 25),
      new THREE.Vector3(-20, 0, 19),
      new THREE.Vector3(-13, 0, 14),
      new THREE.Vector3(r.x, 0, r.z)
    ]);
    this.bandits.spawnSquad([
      { name: 'Warlord Kael', tag: 'boss', isBoss: true, hp: 320, x: r.x + 1, z: r.z - 2, yaw: -0.9, patrol: [new THREE.Vector3(r.x - 2, 0, r.z - 1), new THREE.Vector3(r.x + 4, 0, r.z - 3)] },
      { name: 'Shadow Flanker', tag: 'flanker', isFlanker: true, hp: 55, x: r.x - 6, z: r.z + 4, yaw: -0.6, patrol: [new THREE.Vector3(r.x - 8, 0, r.z + 5), new THREE.Vector3(r.x - 2, 0, r.z + 6)] },
      { name: 'Blade Skirmisher', tag: 'flanker', isFlanker: true, hp: 55, x: r.x + 7, z: r.z + 2, yaw: -1.4 },
      { name: 'Mist Flanker', tag: 'flanker', isFlanker: true, hp: 55, x: r.x + 2, z: r.z - 9, yaw: 0.4 }
    ]);
  }

  // --- NEW MISSIONS 7–12 ---
  _setupMission7() {
    this.state.senseUsed = false;
    this.state.wagonMarked = false;
    const wSafe = this.world.findSafeSpawn(22, -20, 2.5);
    this.state.wagon = this.world.spawnStolenWagon(wSafe.x, wSafe.z);

    this.world.addMissionTrackTrail([
      new THREE.Vector3(-30, 0, 27),
      new THREE.Vector3(-18, 0, 17),
      new THREE.Vector3(-4, 0, 5),
      new THREE.Vector3(9, 0, -6),
      new THREE.Vector3(wSafe.x, 0, wSafe.z)
    ]);

    this.bandits.spawnSquad([
      { name: 'Mist Outrider', x: -8, z: 10, yaw: 1.8, patrol: [new THREE.Vector3(-14, 0, 14), new THREE.Vector3(-2, 0, 4)] },
      { name: 'Fog Patrolman', x: 8, z: -5, yaw: -0.6, patrol: [new THREE.Vector3(4, 0, -1), new THREE.Vector3(14, 0, -11)] },
      { name: 'Wagon Guard', x: 25, z: -18, yaw: -1.2, patrol: [new THREE.Vector3(24, 0, -16), new THREE.Vector3(18, 0, -23)] },
      { name: 'Wagon Lookout', isArcher: true, x: 20, z: -24, yaw: 2.5 }
    ]);
  }

  _setupMission8() {
    this.state.bridge = this.world.spawnRiverBridge(8, -2, 0.72, false);
    this.bandits.spawnSquad([
      { name: 'Pine Blind Scout', tag: 'horn_scout', isArcher: true, hp: 60, x: -1, z: 5, yaw: -0.8 },
      { name: 'Bridge Bush Scout', tag: 'horn_scout', hp: 60, x: 6, z: -7, yaw: 2.1, patrol: [new THREE.Vector3(4, 0, -6), new THREE.Vector3(9, 0, -9)] },
      { name: 'Ridge Canopy Scout', tag: 'horn_scout', isArcher: true, hp: 60, x: 14, z: 3, yaw: -1.7 },
      { name: 'East Bank Scout', tag: 'horn_scout', hp: 60, x: 17, z: -9, yaw: 2.4 }
    ]);
  }

  _setupMission9() {
    this.state.oilDelivered = false;
    this.state.ropesCut = 0;
    this.state.escapePos = new THREE.Vector3(-28, getTerrainHeight(-28, 25), 25);

    this.state.bridge = this.world.spawnRiverBridge(10, -4, 0.74, true, () => {
      this.state.ropesCut++;
      this.onFeed(`Bridge support rope cut (${this.state.ropesCut}/2)!`, 'gold');
      if (this.state.ropesCut >= 2 && this.state.oilDelivered) {
        this.state.bridge.collapsed = true;
        if (this.extractionMarker) this.extractionMarker.visible = true;
        this.onFeed('Bridge collapsing! Gallop back across the treeline!', 'gold');
      }
    });

    this.extractionMarker = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: this.world.textures.glow, color: 0x7ef2a6, transparent: true, opacity: 0.78, depthWrite: false })
    );
    this.extractionMarker.position.set(-28, getTerrainHeight(-28, 25) + 2.4, 25);
    this.extractionMarker.scale.set(2.8, 2.8, 1);
    this.extractionMarker.visible = false;
    this.scene.add(this.extractionMarker);

    this.bandits.spawnSquad([
      { name: 'Vanguard Scout', x: 17, z: -10, yaw: -0.8, patrol: [new THREE.Vector3(14, 0, -8), new THREE.Vector3(22, 0, -14)] },
      { name: 'Vanguard Archer', isArcher: true, x: 20, z: -6, yaw: -1.1 },
      { name: 'Vanguard Raider', x: 25, z: -16, yaw: -0.9, patrol: [new THREE.Vector3(18, 0, -11), new THREE.Vector3(26, 0, -18)] },
      { name: 'Vanguard Outrider', isMounted: true, isArcher: true, x: 30, z: -22, yaw: -0.8 }
    ]);
  }

  _setupMission10() {
    const canyon = this.world.spawnWargalCanyon();
    this.state.exitPos = canyon.exitPos;

    this.bandits.spawnSquad([
      { name: 'Pass Gatekeeper', x: -19, z: 18, yaw: -0.8, patrol: [new THREE.Vector3(-22, 0, 20), new THREE.Vector3(-14, 0, 14)] },
      { name: 'Canyon Bowman', isArcher: true, x: -9, z: 11, yaw: -0.9 },
      { name: 'Ledge Patrol', x: 0, z: 3, yaw: 2.3, patrol: [new THREE.Vector3(-5, 0, 7), new THREE.Vector3(5, 0, -1)] },
      { name: 'Shadow Stalker', isFlanker: true, x: 9, z: -5, yaw: -1.0, patrol: [new THREE.Vector3(6, 0, -2), new THREE.Vector3(14, 0, -10)] },
      { name: 'Pass Captain', hp: 110, x: 18, z: -15, yaw: -0.8, patrol: [new THREE.Vector3(15, 0, -12), new THREE.Vector3(22, 0, -18)] },
      { name: 'Exit Sentry', isArcher: true, x: 25, z: -21, yaw: -0.9 }
    ]);
  }

  _setupMission11() {
    const def = this.world.spawnFarmsteadDefenses();
    this.state.fencePos = def.fencePos;
    this.state.fenceHp = 100;
    this.state.wave = 1;
    this._spawnDefenseWave(1);
  }

  _spawnDefenseWave(waveNum) {
    const fp = this.state.fencePos;
    // All raiders spawn cleanly inside courtyard bounds (34m-48m away) so Will has tactical time to shoot & mount Tug!
    if (waveNum === 1) {
      this.bandits.spawnSquad([
        { name: 'Raider Vanguard', startAlert: true, x: 4, z: 4, yaw: -0.9 },
        { name: 'Raider Bowman', isArcher: true, startAlert: true, x: 10, z: -2, yaw: -0.8 },
        { name: 'Rear-Fence Flanker', isFlanker: true, hp: 58, startAlert: true, fenceTarget: fp, x: -4, z: -4, yaw: -0.6 },
        { name: 'Fence Sapper', isFlanker: true, hp: 58, startAlert: true, fenceTarget: fp, x: -24, z: -6, yaw: 0.25 }
      ]);
    } else {
      this.bandits.spawnSquad([
        { name: 'Raid Leader', hp: 125, startAlert: true, x: 12, z: -4, yaw: -0.9 },
        { name: 'Storm Archer', isArcher: true, startAlert: true, x: 14, z: 6, yaw: -0.8 },
        { name: 'Mounted Flanker', isMounted: true, isArcher: true, startAlert: true, x: 18, z: -12, yaw: -0.9 },
        { name: 'Rear-Fence Flanker', isFlanker: true, hp: 62, startAlert: true, fenceTarget: fp, x: -22, z: -10, yaw: 0.35 },
        { name: 'Fence Raider', isFlanker: true, hp: 62, startAlert: true, fenceTarget: fp, x: -6, z: -12, yaw: -0.4 }
      ]);
    }
  }

  _setupMission12() {
    const c = LANDMARKS.camp;
    this.state.beaconsDisabled = 0;
    const citadel = this.world.spawnShadowCitadel(() => {
      this.state.beaconsDisabled++;
      this.onFeed(`Lookout beacon extinguished from range (${this.state.beaconsDisabled}/2)!`, 'gold');
    });
    this.state.beacons = citadel.beacons;

    this.world.spawnCampTorches([
      [c.x - 7, c.z + 5],
      [c.x + 6, c.z + 2],
      [c.x, c.z - 7]
    ]);

    this.bandits.spawnSquad([
      { name: 'Commander Malakor', tag: 'boss', isBoss: true, hp: 420, x: c.x + 1, z: c.z - 2, yaw: -0.8, patrol: [new THREE.Vector3(c.x - 3, 0, c.z - 2), new THREE.Vector3(c.x + 4, 0, c.z - 4)] },
      { name: 'Citadel Torch Patrol', isLanternBearer: true, x: c.x - 9, z: c.z + 7, yaw: 2.3, patrol: [new THREE.Vector3(c.x - 11, 0, c.z + 9), new THREE.Vector3(c.x - 4, 0, c.z + 4)] },
      { name: 'Storm Archer', isArcher: true, x: c.x + 8, z: c.z + 4, yaw: -1.1 },
      { name: 'Shadow Guard', isFlanker: true, hp: 65, x: c.x - 6, z: c.z - 5, yaw: 0.9, patrol: [new THREE.Vector3(c.x - 8, 0, c.z - 3), new THREE.Vector3(c.x - 2, 0, c.z - 8)] },
      { name: 'Courtyard Stalker', isFlanker: true, hp: 65, x: c.x + 7, z: c.z - 6, yaw: -1.5 }
    ]);
  }

  // --- NEW MISSIONS 13–18 ---
  _setupMission13() {
    this.state.beaconsLit = 0;
    this.state.litByArrow = false;
    const dockSafe = this.world.findSafeSpawn(44, -40, 2.5);
    this.state.dockPos = new THREE.Vector3(dockSafe.x, getTerrainHeight(dockSafe.x, dockSafe.z), dockSafe.z);

    this.state.signalBeacons = this.world.spawnSignalBeacons(
      [[-16, 18], [6, -2], [28, -22]],
      (beacon, byArrow) => {
        this.state.beaconsLit++;
        if (byArrow) this.state.litByArrow = true;
        this.sound.playPickup();
        this.onFeed(
          `${beacon.label} lit${byArrow ? ' with a fire arrow' : ' with flint'}! (${this.state.beaconsLit}/3)`,
          'gold'
        );
      }
    );

    // Raiders advancing steadily toward the Skandian dock
    this.bandits.spawnSquad([
      { name: 'Coastal Raider', tag: 'dock_raider', fenceTarget: this.state.dockPos, startAlert: true, x: -6, z: 12, yaw: 2.3 },
      { name: 'Fjord Scout', tag: 'dock_raider', isArcher: true, fenceTarget: this.state.dockPos, startAlert: true, x: 2, z: 6, yaw: 2.3 },
      { name: 'Dock Vanguard', tag: 'dock_raider', isFlanker: true, fenceTarget: this.state.dockPos, startAlert: true, x: -12, z: 2, yaw: 2.2 }
    ]);
  }

  _setupMission14() {
    this.state.letterDropped = false;
    this.state.letterRecovered = false;
    this.state.waypointsHit = 0;

    const route = [
      this.world.findSafeSpawn(-16, 18, 0.8),
      this.world.findSafeSpawn(-4, 7, 0.8),
      this.world.findSafeSpawn(10, -4, 0.8),
      this.world.findSafeSpawn(22, -16, 0.8),
      this.world.findSafeSpawn(30, -24, 0.8)
    ].map((pt) => new THREE.Vector3(pt.x, getTerrainHeight(pt.x, pt.z), pt.z));

    const mModel = createBanditModel({ isArcher: true });
    mModel.root.position.copy(route[0]);
    this.scene.add(mModel.root);
    this.messenger = {
      model: mModel,
      pos: route[0].clone(),
      yaw: 2.3,
      route,
      wpIndex: 1,
      stuckTime: 0,
      done: false
    };

    this.bandits.spawnSquad([
      { name: 'Courtyard Watch', x: 2, z: 12, yaw: -1.6, patrol: [new THREE.Vector3(-4, 0, 14), new THREE.Vector3(8, 0, 8)] },
      { name: 'Alcove Sentry', isArcher: true, x: 18, z: -8, yaw: -2.2, patrol: [new THREE.Vector3(14, 0, -10), new THREE.Vector3(24, 0, -12)] },
      { name: 'Gate Guard', x: 34, z: -28, yaw: 2.4 }
    ]);
  }

  _setupMission15() {
    // 2 Ambush squads (6 enemies total) safely placed on walkable Wargal Pass ledges
    this.bandits.spawnSquad([
      // Squad 1 (Lower Canyon Ledges)
      { name: 'Canyon Sniper', tag: 'squad1', isArcher: true, hp: 70, x: -12, z: 14, yaw: -0.9 },
      { name: 'Ledge Ambusher', tag: 'squad1', isFlanker: true, hp: 65, x: -4, z: 5, yaw: -0.7, patrol: [new THREE.Vector3(-8, 0, 9), new THREE.Vector3(2, 0, 1)] },
      { name: 'Pass Skirmisher', tag: 'squad1', hp: 75, x: 5, z: -3, yaw: -0.8 },
      // Squad 2 (Upper Canyon Choke)
      { name: 'Upper Bowman', tag: 'squad2', isArcher: true, hp: 70, x: 16, z: -11, yaw: -0.9 },
      { name: 'Crag Flanker', tag: 'squad2', isFlanker: true, hp: 65, x: 23, z: -18, yaw: -0.8, patrol: [new THREE.Vector3(19, 0, -15), new THREE.Vector3(27, 0, -21)] },
      { name: 'Ambush Leader', tag: 'squad2', hp: 110, x: 29, z: -24, yaw: -0.8 }
    ]);
  }

  _setupMission16() {
    this.state.senseUsed = false;
    this.state.ponyCalmed = false;
    const campSafe = this.world.findSafeSpawn(-34, 34, 2.5);
    const ponySafe = this.world.findSafeSpawn(20, -16, 1.5);
    this.state.safeCampPos = new THREE.Vector3(campSafe.x, getTerrainHeight(campSafe.x, campSafe.z), campSafe.z);

    // Disturbed hoofprint trail leading straight to the frightened messenger pony!
    this.world.addMissionTrackTrail([
      new THREE.Vector3(-30, 0, 28),
      new THREE.Vector3(-18, 0, 18),
      new THREE.Vector3(-6, 0, 8),
      new THREE.Vector3(8, 0, -5),
      new THREE.Vector3(ponySafe.x, 0, ponySafe.z)
    ]);

    const pModel = createTugModel(this.world.textures);
    const pPos = new THREE.Vector3(ponySafe.x, getTerrainHeight(ponySafe.x, ponySafe.z), ponySafe.z);
    pModel.root.position.copy(pPos);
    pModel.root.rotation.y = -0.8;
    this.scene.add(pModel.root);
    this.runawayPony = { model: pModel, pos: pPos, yaw: -0.8, calmed: false };

    this.extractionMarker = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: this.world.textures.glow, color: 0x7ef2a6, transparent: true, opacity: 0.78, depthWrite: false })
    );
    this.extractionMarker.position.set(campSafe.x, getTerrainHeight(campSafe.x, campSafe.z) + 2.4, campSafe.z);
    this.extractionMarker.scale.set(2.8, 2.8, 1);
    this.extractionMarker.visible = false;
    this.scene.add(this.extractionMarker);

    this.bandits.spawnSquad([
      { name: 'Forest Marauder', x: -2, z: 4, yaw: 1.4, patrol: [new THREE.Vector3(-7, 0, 9), new THREE.Vector3(4, 0, -1)] },
      { name: 'Trail Scout', isArcher: true, x: 12, z: -8, yaw: -1.5 }
    ]);
  }

  _setupMission17() {
    this.state.chartStolen = false;
    this.state.chartTable = this.world.spawnSeaChartTable(41, -37);
    const exSafe = this.world.findSafeSpawn(13, -11, 2.2);
    this.state.extractPos = new THREE.Vector3(exSafe.x, getTerrainHeight(exSafe.x, exSafe.z), exSafe.z);

    this.extractionMarker = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: this.world.textures.glow, color: 0x7ef2a6, transparent: true, opacity: 0.78, depthWrite: false })
    );
    this.extractionMarker.position.set(exSafe.x, getTerrainHeight(exSafe.x, exSafe.z) + 2.4, exSafe.z);
    this.extractionMarker.scale.set(2.6, 2.6, 1);
    this.extractionMarker.visible = false;
    this.scene.add(this.extractionMarker);

    this.bandits.spawnSquad([
      { name: 'Snowy Gate Lookout', x: 30, z: -27, yaw: -0.9, patrol: [new THREE.Vector3(27, 0, -24), new THREE.Vector3(34, 0, -30)] },
      { name: 'Watchtower Bowman', isArcher: true, x: 34, z: -41, yaw: -0.7 },
      { name: 'Chart Room Guard', x: 43, z: -34, yaw: 2.3, patrol: [new THREE.Vector3(39, 0, -35), new THREE.Vector3(45, 0, -39)] },
      { name: 'Dockside Sentry', isArcher: true, x: 46, z: -43, yaw: -1.4 }
    ]);
  }

  _setupMission18() {
    const def = this.world.spawnCastleGateDefense();
    this.state.gatePos = def.gatePos;
    this.state.gateHp = 100;
    this.state.wave = 1;
    this._spawnCastleFinaleWave(1);
  }

  _spawnCastleFinaleWave(waveNum) {
    const gp = this.state.gatePos;
    if (waveNum === 1) {
      this.bandits.spawnSquad([
        { name: 'Siege Vanguard', startAlert: true, x: 6, z: 4, yaw: -0.9 },
        { name: 'Gate Bowman', isArcher: true, startAlert: true, x: 12, z: -4, yaw: -0.8 },
        { name: 'Courtyard Flanker', isFlanker: true, hp: 62, startAlert: true, fenceTarget: gp, x: -6, z: -6, yaw: -0.5 }
      ]);
    } else if (waveNum === 2) {
      this.bandits.spawnSquad([
        { name: 'Mounted Raider', isMounted: true, isArcher: true, startAlert: true, x: 16, z: -12, yaw: -0.9 },
        { name: 'Gate Breacher', isFlanker: true, hp: 68, startAlert: true, fenceTarget: gp, x: 2, z: -8, yaw: -0.6 },
        { name: 'Wall Sapper', isFlanker: true, hp: 68, startAlert: true, fenceTarget: gp, x: -16, z: -6, yaw: 0.2 },
        { name: 'Siege Archer', isArcher: true, startAlert: true, x: 14, z: 4, yaw: -0.9 }
      ]);
    } else {
      this.bandits.spawnSquad([
        { name: 'Commander Varek', tag: 'boss', isBoss: true, hp: 300, startAlert: true, x: 14, z: -10, yaw: -0.8 },
        { name: 'Warband Outrider', isMounted: true, isArcher: true, startAlert: true, x: 22, z: -18, yaw: -0.9 },
        { name: 'Gate Stormer', isFlanker: true, hp: 70, startAlert: true, fenceTarget: gp, x: -12, z: -10, yaw: 0.1 },
        { name: 'Shadow Flanker', isFlanker: true, hp: 70, startAlert: true, fenceTarget: gp, x: 4, z: -12, yaw: -0.4 },
        { name: 'Royal Turncoat Archer', isArcher: true, startAlert: true, x: 18, z: 2, yaw: -0.9 }
      ]);
    }
  }

  // --- Contextual Interactions ---
  getInteractPrompt(playerPos, interactKeyLabel = 'G') {
    const m = this.activeMission;
    if (!m || this.state.finished) return null;

    if (m.id === 1 && !this.state.messageFound && this.state.messageObj) {
      if (playerPos.distanceTo(this.state.messageObj.pos) < 3.4) {
        return { label: `[${interactKeyLabel}] Recover Royal Scout Message`, action: 'pickup_message' };
      }
    }

    if (m.id === 2 && this.state.beacon && !this.state.beaconSabotaged && !this.state.beacon.lit) {
      if (playerPos.distanceTo(this.state.beacon.pos) < 3.8) {
        return { label: `[${interactKeyLabel}] Sabotage Warning Beacon`, action: 'sabotage_beacon' };
      }
    }

    if (m.id === 3 || m.id === 12) {
      if (m.id === 3 && this.villager && !this.villager.freed && playerPos.distanceTo(this.villager.pos) < 3.4) {
        return { label: `[${interactKeyLabel}] Free Captured Villager`, action: 'free_villager' };
      }
      for (const cf of this.world.campfires) {
        if (!cf.extinguished && Math.hypot(playerPos.x - cf.x, playerPos.z - cf.z) < 3.5) {
          return { label: `[${interactKeyLabel}] Extinguish Fire / Torch`, action: 'extinguish_fire', target: cf };
        }
      }
    }

    if (m.id === 7 && !this.state.wagonMarked && this.state.wagon) {
      if (playerPos.distanceTo(this.state.wagon.pos) < 6.5) {
        return { label: `[${interactKeyLabel}] Mark Wagon Ambush Point`, action: 'mark_wagon' };
      }
    }

    if (m.id === 9 && this.state.bridge && !this.state.oilDelivered) {
      if (playerPos.distanceTo(this.state.bridge.pos) < 7.8) {
        return { label: `[${interactKeyLabel}] Place & Ignite Oil Flasks on Bridge`, action: 'place_oil' };
      }
    }

    if (m.id === 13 && Array.isArray(this.state.signalBeacons)) {
      for (const b of this.state.signalBeacons) {
        if (!b.lit && playerPos.distanceTo(b.pos) < 6.8) {
          return { label: `[${interactKeyLabel}] Light ${b.label} with Flint`, action: 'light_signal_beacon', target: b };
        }
      }
    }

    if (m.id === 14 && this.state.letterDropped && !this.state.letterRecovered && this.state.letterObj) {
      if (playerPos.distanceTo(this.state.letterObj.pos) < 4.5) {
        return { label: `[${interactKeyLabel}] Recover Conspiracy Letter`, action: 'pickup_conspiracy' };
      }
    }

    if (m.id === 16 && this.runawayPony && !this.runawayPony.calmed) {
      if (playerPos.distanceTo(this.runawayPony.pos) < 5.5) {
        return { label: `[${interactKeyLabel}] Calm Frightened Messenger Pony`, action: 'calm_pony' };
      }
    }

    if (m.id === 17 && !this.state.chartStolen && this.state.chartTable) {
      if (playerPos.distanceTo(this.state.chartTable.pos) < 4.8) {
        return { label: `[${interactKeyLabel}] Steal Enemy Sea Chart`, action: 'steal_chart' };
      }
    }

    return null;
  }

  performInteract(prompt) {
    if (!prompt) return false;

    if (prompt.action === 'pickup_message') {
      this.state.campFound = true;
      this.state.senseUsed = true;
      this.state.messageFound = true;
      this.sound.playPickup();
      if (this.state.messageObj) this.state.messageObj.group.visible = false;
      this._complete('You recovered the royal scout’s hidden message and slipped past the patrols.');
      return true;
    }

    if (prompt.action === 'sabotage_beacon') {
      this.state.beaconSabotaged = true;
      this.state.beacon.sabotaged = true;
      this.sound.playPickup();
      this._complete('Warning beacon sabotaged! The trade road is safe from bandit reinforcements.');
      return true;
    }

    if (prompt.action === 'free_villager') {
      this.villager.freed = true;
      this.state.villagerFreed = true;
      this.villager.model.setBound(false);
      if (this.extractionMarker) this.extractionMarker.visible = true;
      this.sound.playPickup();
      this.onFeed('Villager freed! Escort them safely back to the glowing treeline.', 'gold');
      return true;
    }

    if (prompt.action === 'extinguish_fire') {
      if (this.world.extinguishFire(prompt.target)) {
        this.state.firesDoused = (this.state.firesDoused || 0) + 1;
        this.sound.playPickup();
        this.onFeed('Fire extinguished — darkness restores your cloak camouflage!', 'sense');
        return true;
      }
    }

    if (prompt.action === 'mark_wagon') {
      this.state.wagonMarked = true;
      this.sound.playPickup();
      this._complete('Ambush point marked in the dense fog! Redmont’s Rangers can intercept the stolen wagon at dawn.');
      return true;
    }

    if (prompt.action === 'place_oil') {
      this.state.oilDelivered = true;
      this.state.bridge.oilPlaced = true;
      if (this.state.bridge.oilFlame) this.state.bridge.oilFlame.visible = true;
      this.sound.playPickup();
      if (this.state.ropesCut >= 2) {
        this.state.bridge.collapsed = true;
        if (this.extractionMarker) this.extractionMarker.visible = true;
        this.onFeed('Oil ignited & ropes cut! Escape across the treeline!', 'gold');
      } else {
        this.onFeed('Oil flasks lit! Now sever both bridge support ropes with your Longbow!', 'gold');
      }
      return true;
    }

    if (prompt.action === 'light_signal_beacon' && prompt.target) {
      return prompt.target.ignite(false);
    }

    if (prompt.action === 'pickup_conspiracy') {
      this.state.letterRecovered = true;
      this.sound.playPickup();
      if (this.state.letterObj) this.state.letterObj.group.visible = false;
      this._complete('Conspiracy letter recovered! The traitor inside Castle Redmont has been exposed.');
      return true;
    }

    if (prompt.action === 'calm_pony' && this.runawayPony) {
      this.runawayPony.calmed = true;
      this.state.ponyCalmed = true;
      if (this.extractionMarker) this.extractionMarker.visible = true;
      this.sound.playPickup();
      this.onFeed('Messenger pony calmed! Ride Tug beside it back to the safe camp!', 'gold');
      return true;
    }

    if (prompt.action === 'steal_chart' && this.state.chartTable) {
      this.state.chartStolen = true;
      this.state.chartTable.chart.visible = false;
      this.state.chartTable.glow.visible = false;
      if (this.extractionMarker) this.extractionMarker.visible = true;
      this.sound.playPickup();
      this.onFeed('Sea chart stolen! Slip back to the snowy extraction ridge!', 'gold');
      return true;
    }

    return false;
  }

  _complete(summaryText) {
    if (this.state.finished) return;
    this.state.finished = true;
    this.onMissionComplete(this.activeMission, summaryText);
  }

  _fail(reasonText) {
    if (this.state.finished) return;
    this.state.finished = true;
    this.onMissionFail(this.activeMission, reasonText);
  }

  /**
   * Debug/failsafe immediate mission completion (Pause menu button or F9 in Singleplayer).
   */
  forceCompleteMission() {
    if (!this.activeMission || this.state.finished) return;
    this._complete(`${this.activeMission.code} completed via Ranger Field Override — next mission unlocked!`);
  }

  getRemainingHighlights() {
    const alive = this.bandits.getAliveBandits();
    // Highlight the final 1-2 enemies on the HUD compass when players are finishing up!
    if (alive.length > 0 && alive.length <= 2) {
      return alive.map((b) => ({ pos: b.pos, label: b.name }));
    }
    return [];
  }

  getBossState() {
    if (this.activeMission.id !== 6 && this.activeMission.id !== 12 && this.activeMission.id !== 18) return null;
    const boss = this.bandits.bandits.find((b) => b.isBoss);
    if (!boss || !boss.alive) return null;
    return { name: boss.name, hp: Math.max(0, Math.ceil(boss.hp)), maxHp: boss.maxHp };
  }

  update(dt, elapsed, player, tug, onPlayerDamage, keyLabels = { sense: 'Q', interact: 'G' }, currentVisPct = 0) {
    const m = this.activeMission;
    if (!m || this.state.finished) return { objectives: [], waypoint: null };
    const kSense = keyLabels.sense || 'Q';
    const kUse = keyLabels.interact || 'G';

    this.state.peakVisibility = Math.max(this.state.peakVisibility || 0, currentVisPct);

    if (this.timerRemaining !== null) {
      this.timerRemaining = Math.max(0, this.timerRemaining - dt);
      if (this.timerRemaining <= 0) {
        this._fail('Time expired before the mission could be completed!');
        return { objectives: [], waypoint: null };
      }
    }

    let objectives = [];
    let waypoint = null;

    if (m.id === 1) {
      if (!this.state.campFound && player.pos.distanceTo(this.state.campsite.pos) < 6.5) {
        this.state.campFound = true;
        this.state.campsite.beacon.visible = false;
        this.onFeed(`Scout campsite found! Activate Ranger Sense [${kSense}] to trace the faint tracks.`, 'sense');
      }
      if (player.senseActive && !this.state.senseUsed) this.state.senseUsed = true;
      objectives = [
        { text: `Find scout’s campsite (${this.state.campFound ? 1 : 0}/1)`, done: this.state.campFound },
        { text: `Use Ranger Sense [${kSense}] to track clues (${this.state.senseUsed ? 1 : 0}/1)`, done: this.state.senseUsed },
        { text: `Recover hidden message [${kUse}] (${this.state.messageFound ? 1 : 0}/1)`, done: this.state.messageFound }
      ];
      waypoint = !this.state.campFound
        ? { pos: this.state.campsite.pos, label: 'Scout Campsite' }
        : { pos: this.state.messageObj.pos, label: 'Hidden Message' };
    } else if (m.id === 2) {
      if (this.state.beacon && this.state.beacon.lit) {
        this._fail('A bandit lit the warning beacon and alerted the entire valley!');
        return { objectives: [], waypoint: null };
      }
      const alive = this.bandits.getAliveCount();
      if (alive === 0 && !this.state.beaconSabotaged) {
        this._complete('All road sentries silently neutralized — the warning beacon remains unlit!');
        return { objectives: [], waypoint: null };
      }
      objectives = [
        { text: 'Keep warning beacon unlit', done: this.state.beaconSabotaged || alive === 0 },
        { text: `Defeat road sentries: ${alive} remaining (or sabotage [${kUse}])`, done: this.state.beaconSabotaged || alive === 0 }
      ];
      waypoint = { pos: this.state.beacon.pos, label: 'Warning Beacon' };
    } else if (m.id === 3) {
      if (this.villager && this.villager.freed) {
        const toP = new THREE.Vector3(player.pos.x - this.villager.pos.x, 0, player.pos.z - this.villager.pos.z);
        const dist = toP.length();
        // Anti-stuck catch-up if villager ever snags behind a wall/palisade!
        if (dist > 18) {
          const safeV = this.world.findSafeSpawn(player.pos.x - 1.8, player.pos.z - 1.8, 0.5);
          this.villager.pos.set(safeV.x, getTerrainHeight(safeV.x, safeV.z), safeV.z);
          this.villager.model.root.position.copy(this.villager.pos);
        } else if (dist > 2.4) {
          toP.normalize();
          const spd = Math.min(5.6, dist * 1.5);
          this.villager.pos.x += toP.x * spd * dt;
          this.villager.pos.z += toP.z * spd * dt;
          this.world.resolveCollisions(this.villager.pos, 0.42, this.villager.pos.y, false);
          this.villager.pos.y = getTerrainHeight(this.villager.pos.x, this.villager.pos.z);
          this.villager.model.root.position.copy(this.villager.pos);
          this.villager.model.root.rotation.y = Math.atan2(toP.x, toP.z);
          const sw = Math.sin(elapsed * 9) * 0.5;
          this.villager.model.leftLeg.rotation.x = sw;
          this.villager.model.rightLeg.rotation.x = -sw;
        }
        if (
          this.villager.pos.distanceTo(this.state.extractPos) < 7.5 ||
          (player.pos.distanceTo(this.state.extractPos) < 6.5 && dist < 12)
        ) {
          this._complete(`The captured villager reached the treeline safely! (${this.state.firesDoused} fire(s) doused.)`);
          return { objectives: [], waypoint: null };
        }
      }
      objectives = [
        { text: `Douse campfires/torches [${kUse}]: ${this.state.firesDoused} doused`, done: this.state.firesDoused > 0 },
        { text: `Free captured villager [${kUse}] (${this.state.villagerFreed ? 1 : 0}/1)`, done: this.state.villagerFreed },
        { text: 'Escort villager to the treeline', done: false }
      ];
      waypoint = !this.state.villagerFreed
        ? { pos: this.villager.pos, label: 'Captured Villager' }
        : { pos: this.state.extractPos, label: 'Treeline Extraction' };
    } else if (m.id === 4) {
      for (const tr of this.world.missionTraps) {
        tr.cooldown = Math.max(0, tr.cooldown - dt);
        if (Math.hypot(player.pos.x - tr.x, player.pos.z - tr.z) < tr.r && !tug.airborne && tr.cooldown <= 0) {
          tr.cooldown = 2.0;
          tug.speed *= 0.35;
          onPlayerDamage(14, 'Ambush Spike Trap');
          this.onFeed('Hit an ambush trap! Jump logs & dodge spike barricades!', 'warn');
        }
      }
      const ridersAlive = this.bandits.getAliveCount();
      if (player.pos.distanceTo(this.state.outpost.pos) < 8.5) {
        this._complete(`Sealed dispatch delivered to the Baron’s Outpost with ${Math.ceil(this.timerRemaining)}s to spare!`);
        return { objectives: [], waypoint: null };
      }
      objectives = [
        { text: `Reach Baron’s Outpost (${Math.ceil(this.timerRemaining)}s left)`, done: false },
        { text: `Pursuing riders: ${ridersAlive} remaining`, done: ridersAlive === 0 }
      ];
      waypoint = { pos: this.state.outpost.pos, label: "Baron's Outpost" };
    } else if (m.id === 5) {
      const lanternsLeft = this.bandits.getAliveCount((b) => b.tag === 'lantern');
      if (lanternsLeft === 0 && this.state.ropeSevered) {
        this._complete('All lantern-bearers neutralized and the reinforcement bridge dropped cleanly!');
        return { objectives: [], waypoint: null };
      }
      objectives = [
        { text: `Lantern-bearers: ${lanternsLeft} remaining (${3 - lanternsLeft}/3)`, done: lanternsLeft === 0 },
        { text: `Sever bridge rope (${this.state.ropeSevered ? 1 : 0}/1)`, done: this.state.ropeSevered }
      ];
      waypoint = !this.state.ropeSevered
        ? { pos: this.state.bridge.ropePos, label: 'Bridge Rope' }
        : (() => {
            const nl = this.bandits.getAliveBandits((b) => b.tag === 'lantern')[0];
            return nl ? { pos: nl.pos, label: nl.name } : null;
          })();
    } else if (m.id === 6) {
      const boss = this.bandits.bandits.find((b) => b.isBoss);
      const flankersAlive = this.bandits.getAliveCount((b) => b.tag === 'flanker');
      if (!this.state.clearingReached && player.pos.distanceTo(LANDMARKS.ruins) < 18) {
        this.state.clearingReached = true;
        this.onFeed('Warlord Kael spotted in the misty ruins! Use fog & cloak cover!', 'warn');
      }
      if (boss && !boss.alive) {
        this._complete('Warlord Kael is defeated! The mossy clearing is secured.');
        return { objectives: [], waypoint: null };
      }
      objectives = [
        { text: `Track Warlord to Mossy Ruins (${this.state.clearingReached ? 1 : 0}/1)`, done: this.state.clearingReached },
        { text: `Fast flankers: ${flankersAlive} remaining`, done: flankersAlive === 0 },
        { text: `Defeat Warlord Kael (${boss ? Math.max(0, Math.ceil(boss.hp)) : 0} HP)`, done: Boolean(boss && !boss.alive) }
      ];
      waypoint = boss && boss.alive ? { pos: boss.pos, label: 'Warlord Kael' } : { pos: LANDMARKS.ruins, label: 'Mossy Ruins' };
    } else if (m.id === 7) {
      if (player.senseActive && !this.state.senseUsed) this.state.senseUsed = true;
      objectives = [
        { text: `Use Ranger Sense [${kSense}] in fog (${this.state.senseUsed ? 1 : 0}/1)`, done: this.state.senseUsed },
        { text: `Mark stolen wagon [${kUse}] (${this.state.wagonMarked ? 1 : 0}/1)`, done: this.state.wagonMarked }
      ];
      waypoint = { pos: this.state.wagon.pos, label: 'Stolen Supply Wagon' };
    } else if (m.id === 8) {
      const hornBlown = this.bandits.bandits.some((b) => b.alive && b.hornBlown);
      if (hornBlown) {
        this._fail('An enemy scout blew their warning horn and alerted the border garrison!');
        return { objectives: [], waypoint: null };
      }
      const left = this.bandits.getAliveCount();
      if (left === 0) {
        this._complete('All four border scouts silently silenced with Saxe knives before a single horn sounded!');
        return { objectives: [], waypoint: null };
      }
      const nextScout = this.bandits.getAliveBandits()[0];
      objectives = [
        { text: `Silence border scouts: ${left} remaining (${4 - left}/4)`, done: left === 0 },
        { text: 'Prevent warning horns (Saxe Knives only)', done: true }
      ];
      waypoint = nextScout ? { pos: nextScout.pos, label: nextScout.name } : null;
    } else if (m.id === 9) {
      if (this.state.oilDelivered && this.state.ropesCut >= 2) {
        if (player.pos.distanceTo(this.state.escapePos) < 8.0) {
          this._complete(`The wooden river bridge collapsed into flames behind you with ${Math.ceil(this.timerRemaining)}s left!`);
          return { objectives: [], waypoint: null };
        }
      }
      objectives = [
        { text: `Deliver oil flasks [${kUse}] (${this.state.oilDelivered ? 1 : 0}/1)`, done: this.state.oilDelivered },
        { text: `Cut support ropes: ${Math.max(0, 2 - this.state.ropesCut)} remaining (${this.state.ropesCut}/2)`, done: this.state.ropesCut >= 2 },
        { text: `Escape across treeline (${Math.ceil(this.timerRemaining)}s left)`, done: false }
      ];
      if (!this.state.oilDelivered) {
        waypoint = { pos: this.state.bridge.pos, label: 'River Bridge (Oil)' };
      } else if (this.state.ropesCut < 2) {
        const nextRope = this.state.bridge.ropes.find((r) => !r.cut);
        waypoint = nextRope ? { pos: nextRope.pos, label: 'Support Rope' } : { pos: this.state.bridge.pos, label: 'Bridge' };
      } else {
        waypoint = { pos: this.state.escapePos, label: 'Treeline Escape' };
      }
    } else if (m.id === 10) {
      if (player.pos.distanceTo(this.state.exitPos) < 7.5) {
        this._complete('You slipped cleanly through the guarded shadows of Wargal Pass!');
        return { objectives: [], waypoint: null };
      }
      objectives = [
        { text: 'Stay unseen in canyon shadows & brush', done: (this.state.peakVisibility || 0) < 100 },
        { text: 'Reach Wargal Pass exit (0/1)', done: false }
      ];
      waypoint = { pos: this.state.exitPos, label: 'Wargal Pass Exit' };
    } else if (m.id === 11) {
      for (const b of this.bandits.getAliveBandits()) {
        if (b.fenceTarget && b.pos.distanceTo(b.fenceTarget) < 2.8) {
          this.state.fenceHp = Math.max(0, this.state.fenceHp - dt * 7.5);
        }
      }
      if (this.state.fenceHp <= 0) {
        this._fail('Bandit flankers breached the farmstead rear fence!');
        return { objectives: [], waypoint: null };
      }

      // Automatic Wave Progression Failsafe: advances immediately when 0 living raiders remain!
      const aliveList = this.bandits.getAliveBandits();
      const alive = aliveList.length;
      if (alive === 0) {
        if (this.state.wave === 1) {
          this.state.wave = 2;
          this._spawnDefenseWave(2);
          if (player.arrows < 14) {
            player.arrows += 12;
          }
          this.onFeed('Wave 1 cleared! Wave 2 raiders approaching — defend the rear fence!', 'gold');
        } else {
          this._complete(`Border farmstead defended! Rear fence held at ${Math.round(this.state.fenceHp)}% integrity.`);
          return { objectives: [], waypoint: null };
        }
      }

      const threat = aliveList.find((b) => b.fenceTarget) || aliveList[0];
      objectives = [
        { text: `Defeat raiders (Wave ${this.state.wave}/2): ${alive} remaining`, done: false },
        { text: `Rear fence integrity: ${Math.round(this.state.fenceHp)}%`, done: this.state.fenceHp > 0 }
      ];
      waypoint = threat ? { pos: threat.pos, label: threat.fenceTarget ? 'Fence Flanker!' : threat.name } : null;
    } else if (m.id === 12) {
      for (const tr of this.world.missionTraps) {
        if (tr.hidden && !tr.triggered && Math.hypot(player.pos.x - tr.x, player.pos.z - tr.z) < tr.r) {
          tr.triggered = true;
          this.state.trapsTriggered++;
          onPlayerDamage(18, 'Hidden Pressure Trap');
          this.bandits.notifySound(player.pos, 26, false);
          this.onFeed('Triggered a hidden pressure trap! Use Ranger Sense to spot traps!', 'warn');
        }
      }

      const boss = this.bandits.bandits.find((b) => b.isBoss);
      const beaconsLeft = Math.max(0, 2 - this.state.beaconsDisabled);
      if (beaconsLeft === 0 && boss && !boss.alive) {
        this._complete('Commander Malakor has fallen and the Citadel of the Shadow is broken! Redmont Fief is free!');
        return { objectives: [], waypoint: null };
      }

      objectives = [
        { text: `Lookout beacons: ${beaconsLeft} remaining (${this.state.beaconsDisabled}/2)`, done: beaconsLeft === 0 },
        { text: `Hidden traps triggered: ${this.state.trapsTriggered} (spot with [${kSense}])`, done: this.state.trapsTriggered === 0 },
        { text: `Defeat Commander Malakor (${boss ? Math.max(0, Math.ceil(boss.hp)) : 0} HP)`, done: Boolean(boss && !boss.alive) }
      ];

      const nextBeacon = this.state.beacons.find((b) => !b.disabled);
      if (nextBeacon) {
        waypoint = { pos: nextBeacon.pos, label: 'Lookout Beacon' };
      } else if (boss && boss.alive) {
        waypoint = { pos: boss.pos, label: 'Commander Malakor' };
      }
    } else if (m.id === 13) {
      const lit = this.state.signalBeacons.filter((b) => b.lit).length;
      if (lit >= 3) {
        this._complete('All 3 coastal signal fires are blazing across the fjord — Redmont is warned!');
        return { objectives: [], waypoint: null };
      }
      const raiders = this.bandits.getAliveBandits((b) => b.tag === 'dock_raider');
      for (const r of raiders) {
        if (r.pos.distanceTo(this.state.dockPos) < 4.5) {
          this._fail('Raiders reached the Skandian dock before all three signal fires were lit!');
          return { objectives: [], waypoint: null };
        }
      }
      const unlit = this.state.signalBeacons.filter((b) => !b.lit);
      objectives = [
        { text: `Coastal beacons: ${lit}/3 lit (${3 - lit} remaining — [${kUse}] or Bow)`, done: lit >= 3 },
        { text: `Dock raiders advancing: ${raiders.length} remaining`, done: raiders.length === 0 }
      ];
      waypoint = unlit[0] ? { pos: unlit[0].pos, label: unlit[0].label } : null;
      return {
        objectives,
        waypoint,
        remainingTargets: unlit.length <= 2 ? unlit.map((b) => ({ pos: b.pos, label: b.label })) : []
      };
    } else if (m.id === 14) {
      const msg = this.messenger;
      if (msg && !msg.done) {
        const targetWp = msg.route[msg.wpIndex];
        const toWp = new THREE.Vector3(targetWp.x - msg.pos.x, 0, targetWp.z - msg.pos.z);
        const dWp = toWp.length();
        if (dWp < 1.8) {
          msg.wpIndex++;
          this.state.waypointsHit = Math.min(4, msg.wpIndex - 1);
          if (msg.wpIndex >= msg.route.length) {
            msg.done = true;
            this.state.letterDropped = true;
            const dropSafe = this.world.findSafeSpawn(msg.pos.x, msg.pos.z, 1.5);
            this.state.letterObj = this.world.spawnHiddenMessage(dropSafe.x, dropSafe.z);
            msg.model.root.visible = false;
            this.onFeed(`The messenger dropped a sealed conspiracy letter! Recover it [${kUse}]!`, 'gold');
          }
        } else {
          const prevX = msg.pos.x;
          const prevZ = msg.pos.z;
          toWp.normalize();
          msg.yaw = Math.atan2(toWp.x, toWp.z);
          msg.pos.x += toWp.x * 2.85 * dt;
          msg.pos.z += toWp.z * 2.85 * dt;
          this.world.resolveCollisions(msg.pos, 0.48, msg.pos.y, false);
          const moved = Math.hypot(msg.pos.x - prevX, msg.pos.z - prevZ);
          // Auto-nudge failsafe so messenger NEVER gets stuck on courtyard geometry!
          if (moved < 0.02) {
            msg.stuckTime += dt;
            if (msg.stuckTime > 1.3) {
              msg.stuckTime = 0;
              const nudged = this.world.findSafeSpawn(msg.pos.x + toWp.x * 2.5, msg.pos.z + toWp.z * 2.5, 0.7);
              msg.pos.x = nudged.x;
              msg.pos.z = nudged.z;
            }
          } else {
            msg.stuckTime = 0;
          }
          msg.pos.y = getTerrainHeight(msg.pos.x, msg.pos.z);
          msg.model.root.position.copy(msg.pos);
          msg.model.root.rotation.y = msg.yaw;
          const sw = Math.sin(elapsed * 7) * 0.45;
          msg.model.leftLeg.rotation.x = sw;
          msg.model.rightLeg.rotation.x = -sw;
        }
      }
      objectives = [
        { text: `Tail messenger unseen (${this.state.waypointsHit}/4 checkpoints)`, done: this.state.letterDropped },
        { text: `Recover conspiracy letter [${kUse}] (${this.state.letterRecovered ? 1 : 0}/1)`, done: this.state.letterRecovered }
      ];
      waypoint = !this.state.letterDropped && msg
        ? { pos: msg.pos, label: 'Suspicious Messenger' }
        : this.state.letterObj
        ? { pos: this.state.letterObj.pos, label: 'Conspiracy Letter' }
        : null;
    } else if (m.id === 15) {
      const s1 = this.bandits.getAliveCount((b) => b.tag === 'squad1');
      const s2 = this.bandits.getAliveCount((b) => b.tag === 'squad2');
      const totalLeft = this.bandits.getAliveCount();
      if (totalLeft === 0) {
        this._complete('Both canyon ambush squads silenced — Wargal Pass is clear!');
        return { objectives: [], waypoint: null };
      }
      const nextTarget = this.bandits.getAliveBandits()[0];
      objectives = [
        { text: `Lower canyon ambush squad: ${s1} remaining`, done: s1 === 0 },
        { text: `Upper ridge ambush squad: ${s2} remaining`, done: s2 === 0 }
      ];
      waypoint = nextTarget ? { pos: nextTarget.pos, label: nextTarget.name } : null;
    } else if (m.id === 16) {
      if (player.senseActive && !this.state.senseUsed) this.state.senseUsed = true;
      const pony = this.runawayPony;
      if (pony) {
        if (pony.calmed) {
          const toP = new THREE.Vector3(player.pos.x - pony.pos.x, 0, player.pos.z - pony.pos.z);
          const dist = toP.length();
          if (dist > 18) {
            const catchSafe = this.world.findSafeSpawn(player.pos.x - 2.2, player.pos.z - 2.2, 0.9);
            pony.pos.set(catchSafe.x, getTerrainHeight(catchSafe.x, catchSafe.z), catchSafe.z);
          } else if (dist > 3.2) {
            toP.normalize();
            const spd = Math.min(11.5, dist * 1.8);
            pony.pos.x += toP.x * spd * dt;
            pony.pos.z += toP.z * spd * dt;
            this.world.resolveCollisions(pony.pos, 0.65, pony.pos.y, true);
            pony.yaw = Math.atan2(toP.x, toP.z);
            pony.model.updateAnimation({ speed: spd, airborne: false, time: elapsed });
          } else {
            pony.model.updateAnimation({ speed: 0, airborne: false, time: elapsed });
          }
          pony.pos.y = getTerrainHeight(pony.pos.x, pony.pos.z);
          pony.model.root.position.copy(pony.pos);
          pony.model.root.rotation.y = pony.yaw;

          if (
            pony.pos.distanceTo(this.state.safeCampPos) < 8.5 ||
            (player.pos.distanceTo(this.state.safeCampPos) < 7.0 && dist < 14)
          ) {
            this._complete('The frightened messenger horse returned safely to camp alongside Tug!');
            return { objectives: [], waypoint: null };
          }
        } else {
          pony.model.updateAnimation({ speed: 0, airborne: false, time: elapsed });
        }
      }
      objectives = [
        { text: `Track disturbed hoofprints [${kSense}] (${this.state.senseUsed ? 1 : 0}/1)`, done: this.state.senseUsed },
        { text: `Calm messenger pony [${kUse}] (${this.state.ponyCalmed ? 1 : 0}/1)`, done: this.state.ponyCalmed },
        { text: 'Guide pony beside Tug to safe camp', done: false }
      ];
      waypoint = !this.state.ponyCalmed && pony
        ? { pos: pony.pos, label: 'Runaway Pony' }
        : { pos: this.state.safeCampPos, label: 'Safe Camp Zone' };
    } else if (m.id === 17) {
      if (this.state.chartStolen && player.pos.distanceTo(this.state.extractPos) < 8.0) {
        this._complete('Enemy winter sea chart stolen from Frostbite Outpost — Skandian raid routes revealed!');
        return { objectives: [], waypoint: null };
      }
      const lookouts = this.bandits.getAliveCount();
      objectives = [
        { text: `Steal sea chart from central table [${kUse}] (${this.state.chartStolen ? 1 : 0}/1)`, done: this.state.chartStolen },
        { text: `Escape to snowy ridge (Outpost lookouts: ${lookouts} active)`, done: false }
      ];
      waypoint = !this.state.chartStolen
        ? { pos: this.state.chartTable.pos, label: 'Enemy Sea Chart' }
        : { pos: this.state.extractPos, label: 'Snowy Extraction Ridge' };
    } else if (m.id === 18) {
      for (const b of this.bandits.getAliveBandits()) {
        if (b.fenceTarget && b.pos.distanceTo(b.fenceTarget) < 3.4) {
          this.state.gateHp = Math.max(0, this.state.gateHp - dt * 6.5);
        }
      }
      if (this.state.gateHp <= 0) {
        this._fail('Raiders broke through the Castle Redmont outer gate!');
        return { objectives: [], waypoint: null };
      }

      const aliveList = this.bandits.getAliveBandits();
      const alive = aliveList.length;
      if (alive === 0) {
        if (this.state.wave < 3) {
          this.state.wave++;
          this._spawnCastleFinaleWave(this.state.wave);
          player.arrows = Math.min(36, player.arrows + 14);
          player.knives = Math.min(6, player.knives + 2);
          this.onFeed(
            this.state.wave === 3
              ? 'Wave 3 FINALE! Commander Varek is storming the castle gate!'
              : `Wave ${this.state.wave}/3 raiders charging the outer approach!`,
            'gold'
          );
        } else {
          this._complete(
            `Dawn of the Ranger! All 3 waves shattered and Castle Redmont stands at ${Math.round(this.state.gateHp)}% gate integrity!`
          );
          return { objectives: [], waypoint: null };
        }
      }

      const threat = aliveList.find((b) => b.isBoss) || aliveList.find((b) => b.fenceTarget) || aliveList[0];
      objectives = [
        { text: `Defend Castle Gate (Wave ${this.state.wave}/3): ${alive} remaining`, done: false },
        { text: `Castle Gate integrity: ${Math.round(this.state.gateHp)}%`, done: this.state.gateHp > 0 }
      ];
      waypoint = threat ? { pos: threat.pos, label: threat.isBoss ? threat.name : threat.fenceTarget ? 'Gate Breacher!' : threat.name } : null;
    }

    return {
      objectives,
      waypoint,
      remainingTargets: this.getRemainingHighlights()
    };
  }
}
