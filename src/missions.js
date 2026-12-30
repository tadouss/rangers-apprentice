import * as THREE from 'three';
import { createVillagerModel, createBanditModel, createTugModel } from './models.js';
import { getTerrainHeight, LANDMARKS, disposeObject3D, normalizeMapId } from './world.js';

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
    mapId: 'outpost',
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
  },
  // --- NEW MISSIONS 19 THROUGH 28 ---
  {
    id: 19,
    code: 'Mission 19',
    title: 'Whispering Pines',
    tag: 'Ranger Sense & Snare Disarm',
    mapId: 'forest',
    weather: 'clear',
    haltBriefing:
      '“Brigands strung iron tripwires and snares across the Redmont supply path last night. Open your Ranger Sense, read the pine floor, and disarm all four traps before our wagons roll through.”',
    summary:
      'Activate Ranger Sense [{sense}] to locate 4 bandit tripwires/snares hidden along the forest supply path and disarm them [{interact}] (or snap their anchors from range) while evading patrols.',
    bonusLabel: 'Disarm all 4 snares with zero alarms & zero traps tripped',
    timeOfDay: 0.31,
    fogBoost: 0.0025,
    windBoost: 0.5,
    startMounted: false,
    startPos: { x: -36, z: 36, yaw: 2.32, camYaw: -0.82 },
    tugPos: { x: -31, z: 38 },
    arrows: 20,
    knives: 6
  },
  {
    id: 20,
    code: 'Mission 20',
    title: 'Lanterns on the Rampart',
    tag: 'Shadow Stealth & Water Arrows',
    mapId: 'castle',
    weather: 'clear',
    haltBriefing:
      '“Infiltrators hung five iron lanterns along Castle Redmont’s ramparts to strip away our shadow cover. Snuff all five with water/smoke arrows or quiet hands—and never step into the light.”',
    summary:
      'Extinguish 5 enemy wall lanterns across Castle Redmont using water/smoke Longbow shots or stealth interactions [{interact}] while keeping your mottled cloak concealed in stone shadows.',
    bonusLabel: 'Never reach 100% visibility (Pure Shadow)',
    timeOfDay: 0.93,
    fogBoost: 0.002,
    windBoost: 0.6,
    startMounted: false,
    startPos: { x: -34, z: 32, yaw: 2.32, camYaw: -0.82 },
    tugPos: { x: -38, z: 35 },
    arrows: 26,
    knives: 6
  },
  {
    id: 21,
    code: 'Mission 21',
    title: 'Stonefall Ambush',
    tag: 'Canyon Rockslide Ambush',
    mapId: 'wargal',
    weather: 'mist',
    haltBriefing:
      '“A raider column is marching right through Wargal Pass below the loose ridge. Loose an arrow into that timber rockslide brace to seal the choke, then pick off every last straggler from above.”',
    summary:
      'Trigger the controlled rockslide brace (shoot with your Longbow or press [{interact}]) to block the incoming raider column in Wargal Pass, then eliminate all remaining stragglers from the ridge.',
    bonusLabel: 'Trigger rockslide by bow & land 2+ headshots or stealth hits',
    timeOfDay: 0.48,
    fogBoost: 0.006,
    windBoost: 1.0,
    startMounted: false,
    startPos: { x: -24, z: 22, yaw: 2.32, camYaw: -0.82 },
    tugPos: { x: -29, z: 25 },
    arrows: 28,
    knives: 6
  },
  {
    id: 22,
    code: 'Mission 22',
    title: 'Driftwood Convoy',
    tag: 'Coastal Crate Recovery',
    mapId: 'skandia',
    weather: 'clear',
    haltBriefing:
      '“A supply skiff broke up off the Skandian Coast and three crates washed onto the shoreline. Track them along the frozen surf and recover all three before raiders haul them off to their wolfship.”',
    summary:
      'Track 3 floating supply crates along the Skandian shoreline and recover them [{interact}] before Skandian raiders haul them away or the tide timer expires.',
    bonusLabel: 'Recover all 3 supply crates with at least 35s remaining',
    timeOfDay: 0.36,
    fogBoost: 0.002,
    windBoost: 1.3,
    startMounted: false,
    startPos: { x: -20, z: 22, yaw: 2.32, camYaw: -0.82 },
    tugPos: { x: -16, z: 25 },
    arrows: 24,
    knives: 6,
    timeLimit: 115
  },
  {
    id: 23,
    code: 'Mission 23',
    title: "The Ranger's Errand",
    tag: 'Timed Tug Relay',
    mapId: 'forest',
    weather: 'clear',
    haltBriefing:
      '“One of our border scouts took a poisoned bolt past the old logging road. Ride Tug flat-out through every trail checkpoint and get these medicinal herbs to him before the clock runs dry.”',
    summary:
      'Ride Tug through 4 trail checkpoints across Redmont Forest and deliver the medicinal herbs [{interact}] to the injured scout before time expires.',
    bonusLabel: 'Deliver medicinal herbs with at least 25s remaining',
    timeOfDay: 0.3,
    fogBoost: 0.0015,
    windBoost: 0.7,
    startMounted: true,
    startPos: { x: -38, z: 38, yaw: 2.32, camYaw: -0.82 },
    tugPos: { x: -38, z: 38 },
    arrows: 24,
    knives: 6,
    timeLimit: 95
  },
  {
    id: 24,
    code: 'Mission 24',
    title: 'Vault of Ashes',
    tag: 'Zero-Alarm Archive Heist',
    mapId: 'castle',
    weather: 'clear',
    haltBriefing:
      '“Two stolen royal charters are locked inside Castle Redmont’s lower archive. Slip through the stone shadows, claim both charters, and vanish out the postern gate—one full alarm blows the whole operation.”',
    summary:
      'Sneak into Castle Redmont’s lower archive, collect 2 stolen royal charters [{interact}], and escape through the postern gate without raising a full alarm.',
    bonusLabel: 'Never exceed 60% visibility during the archive heist',
    timeOfDay: 0.94,
    fogBoost: 0.0025,
    windBoost: 0.4,
    startMounted: false,
    startPos: { x: -32, z: 30, yaw: 2.32, camYaw: -0.82 },
    tugPos: { x: -36, z: 33 },
    arrows: 18,
    knives: 6
  },
  {
    id: 25,
    code: 'Mission 25',
    title: 'Echo Ridge Duel',
    tag: 'Marksman Wind Duel',
    mapId: 'wargal',
    weather: 'clear',
    haltBriefing:
      '“A rogue marksman squad has claimed Echo Ridge in a howling crosswind. Use the boulders for cover, read the wind reticle, and show them why no archer outshoots a King’s Ranger.”',
    summary:
      'Defeat a 5-man rival marksman squad across Echo Ridge using stone cover, wind-compensated Longbow shots, and quick Saxe throwing knives [{knife}].',
    bonusLabel: 'Land at least 3 headshots or Saxe knife takedowns',
    timeOfDay: 0.56,
    fogBoost: 0.002,
    windBoost: 2.3,
    startMounted: false,
    startPos: { x: -32, z: 28, yaw: 2.32, camYaw: -0.82 },
    tugPos: { x: -36, z: 31 },
    arrows: 32,
    knives: 6
  },
  {
    id: 26,
    code: 'Mission 26',
    title: 'Icebreaker Watch',
    tag: 'Dockside Signal Defense (2 Waves)',
    mapId: 'skandia',
    weather: 'storm',
    haltBriefing:
      '“Storm’s rolling off the fjord and raiders are gunning for both dockside signal braziers. Hold both Alpha and Beta points through two short waves until the Araluen cutter clears the ice.”',
    summary:
      'Defend 2 dockside signal points on the Skandian Coast through 2 timed raider waves. Waves advance automatically when cleared or when the wave timer ends.',
    bonusLabel: 'Keep both dockside signal points above 70% integrity',
    timeOfDay: 0.78,
    fogBoost: 0.004,
    windBoost: 1.8,
    startMounted: false,
    startPos: { x: 14, z: -10, yaw: 2.32, camYaw: -0.82 },
    tugPos: { x: 10, z: -6 },
    arrows: 34,
    knives: 6
  },
  {
    id: 27,
    code: 'Mission 27',
    title: 'Shadow Over Araluen',
    tag: 'Two-Sector Saboteur Pursuit',
    mapId: 'forest',
    weather: 'mist',
    haltBriefing:
      '“A master saboteur slipped past the border watch and is running fresh tracks through the ruins toward the final ridge signal. Follow his trail across both sectors and drop him before he strikes flint.”',
    summary:
      'Activate Ranger Sense [{sense}] to track a saboteur across Sector 1 (Forest Trail → Mossy Ruins) and Sector 2 (Ruins → Final Signal Pyre), then intercept him before he lights the final signal.',
    bonusLabel: 'Intercept the saboteur before he reaches the final signal pyre',
    timeOfDay: 0.75,
    fogBoost: 0.007,
    windBoost: 0.8,
    startMounted: false,
    startPos: { x: -34, z: 34, yaw: 2.32, camYaw: -0.82 },
    tugPos: { x: -29, z: 36 },
    arrows: 26,
    knives: 6
  },
  {
    id: 28,
    code: 'Mission 28',
    title: 'Crown of Redmont',
    tag: 'Epilogue Campaign (3 Phases)',
    mapId: 'castle',
    weather: 'clear',
    haltBriefing:
      '“One last trial before you earn your Silver Oakleaf, Will. Clear the outer gate, escort the royal courier safely to the keep steps, and defeat Captain Thornwall inside Castle Redmont.”',
    summary:
      'Complete the 3-phase Epilogue Campaign at Castle Redmont: (1) Clear the outer gate, (2) Escort the Royal Courier to the Keep Steps, and (3) Defeat Captain Thornwall and his guard.',
    bonusLabel: 'Land at least 3 headshots across the 3 epilogue phases',
    timeOfDay: 0.25,
    fogBoost: 0.0015,
    windBoost: 1.0,
    startMounted: false,
    startPos: { x: -30, z: 30, yaw: 2.32, camYaw: -0.82 },
    tugPos: { x: -25, z: 33 },
    arrows: 36,
    knives: 6
  },
  // --- FINAL EPISODE (UNLOCKED UPON COMPLETING ALL 28 CAMPAIGN MISSIONS OR VIA TEST UNLOCK TOGGLE) ---
  {
    id: 29,
    code: 'Final Episode',
    title: 'The Silver Oakleaf Trial',
    tag: 'Grand Epilogue · Castle Redmont',
    isFinalEpisode: true,
    mapId: 'castle',
    weather: 'clear',
    haltBriefing:
      '“Every fief from Redmont Forest to the Skandian Coast owes you a debt. Light the three Oakleaf Ceremony Braziers in Castle Redmont’s courtyard, break the final Shadow Remnant assault, and claim your Silver Oakleaf Certificate.”',
    summary:
      'Final Episode at Castle Redmont: (1) Light all 3 Oakleaf Ceremony Braziers [{interact}] or with your Longbow while repelling Shadow Assassins, then (2) defeat the Remnant Champion to earn your official Ranger Completion Certificate.',
    bonusLabel: 'Light at least 1 ceremony brazier with your Longbow & land 2+ headshots',
    timeOfDay: 0.29,
    fogBoost: 0.001,
    windBoost: 0.9,
    startMounted: false,
    startPos: { x: -28, z: 28, yaw: 2.32, camYaw: -0.82 },
    tugPos: { x: -22, z: 32 },
    arrows: 48,
    knives: 8
  }
];

export const MAIN_CAMPAIGN_COUNT = MISSIONS.filter((m) => !m.isFinalEpisode).length;
export const FINAL_EPISODE_INDEX = MISSIONS.findIndex((m) => m.isFinalEpisode);

export class CampaignManager {
  constructor(scene, world, bandits, sound, onFeed, onMissionComplete, onMissionFail) {
    this.scene = scene;
    this.world = world;
    this.bandits = bandits;
    this.sound = sound;
    this.onFeed = onFeed;
    this.onMissionComplete = onMissionComplete;
    this.onMissionFail = onMissionFail;

    this.unlockedCount = MAIN_CAMPAIGN_COUNT; // All 28 campaign missions directly accessible; Final Episode unlocks on completion or test toggle
    this.completedIds = new Set();
    this.oakleafIds = new Set(); // Missions where Optional Bonus Objective was earned!
    this.finalEpisodeTestUnlocked = false;
    this.finalEpisodeCheckpointPhase = 1;
    this.lastCertificate = null;
    this.lastMissionIndex = 0;
    this._loadProgress();

    this.activeIndex = Math.min(this.lastMissionIndex, MISSIONS.length - 1);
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
          this.unlockedCount = Math.max(MAIN_CAMPAIGN_COUNT, Math.min(MISSIONS.length, data.unlockedCount));
        }
        if (Array.isArray(data.completedIds)) {
          this.completedIds = new Set(data.completedIds);
        }
        if (Array.isArray(data.oakleafIds)) {
          this.oakleafIds = new Set(data.oakleafIds);
        }
        if (typeof data.finalEpisodeTestUnlocked === 'boolean') {
          this.finalEpisodeTestUnlocked = data.finalEpisodeTestUnlocked;
        }
        if (typeof data.finalEpisodeCheckpointPhase === 'number') {
          this.finalEpisodeCheckpointPhase = data.finalEpisodeCheckpointPhase >= 2 ? 2 : 1;
        }
        if (data.lastCertificate && typeof data.lastCertificate === 'object') {
          this.lastCertificate = data.lastCertificate;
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
          finalEpisodeTestUnlocked: this.finalEpisodeTestUnlocked,
          finalEpisodeCheckpointPhase: this.finalEpisodeCheckpointPhase,
          lastCertificate: this.lastCertificate,
          lastMissionIndex: this.lastMissionIndex
        })
      );
    } catch (_) {}
  }

  getMainCampaignCompletedCount() {
    let n = 0;
    for (const m of MISSIONS) {
      if (!m.isFinalEpisode && this.completedIds.has(m.id)) n++;
    }
    return n;
  }

  isFinalEpisodeUnlocked() {
    return this.finalEpisodeTestUnlocked || this.getMainCampaignCompletedCount() >= MAIN_CAMPAIGN_COUNT;
  }

  toggleFinalEpisodeTestUnlock() {
    this.finalEpisodeTestUnlocked = !this.finalEpisodeTestUnlocked;
    if (this.finalEpisodeTestUnlocked) {
      this.unlockedCount = MISSIONS.length;
    }
    this._saveProgress();
    return this.finalEpisodeTestUnlocked;
  }

  saveCertificateRecord(certData) {
    this.lastCertificate = certData;
    this._saveProgress();
  }

  unlockAll() {
    this.unlockedCount = MISSIONS.length;
    this.finalEpisodeTestUnlocked = true;
    this._saveProgress();
  }

  markCompleted(missionId, earnedOakleaf = false) {
    this.completedIds.add(missionId);
    if (earnedOakleaf) {
      this.oakleafIds.add(missionId);
    }
    if (missionId === 29) {
      this.finalEpisodeCheckpointPhase = 1;
    }
    if (this.isFinalEpisodeUnlocked()) {
      this.unlockedCount = MISSIONS.length;
    }
    this.lastMissionIndex = Math.min(MISSIONS.length - 1, missionId);
    this._saveProgress();
  }

  isUnlocked(index) {
    const m = MISSIONS[index];
    if (!m) return false;
    if (m.isFinalEpisode) return this.isFinalEpisodeUnlocked();
    return true;
  }

  hasOakleaf(missionId) {
    return this.oakleafIds.has(missionId);
  }

  clearMissionActors() {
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
  }

  startMission(index, player, tug, overrideMapId = null) {
    this.activeIndex = Math.max(0, Math.min(MISSIONS.length - 1, index));
    this.lastMissionIndex = this.activeIndex;
    this._saveProgress();

    const m = MISSIONS[this.activeIndex];
    this.activeMission = m;

    // Load the selected map (or this mission's assigned home map) BEFORE spawning mission props & actors!
    const targetMap = normalizeMapId(overrideMapId || m.mapId || 'forest');
    if (this.world.mapId !== targetMap || !this.world.terrainMesh) {
      this.world.loadMap(targetMap);
    } else {
      this.world.clearMissionProps();
    }
    this.clearMissionActors();

    this.world.timeOfDay = m.timeOfDay;
    this.world.fogBoost = m.fogBoost;
    this.world.windBoost = m.windBoost;
    this.world.setWeather(m.weather || 'clear');
    this.timerRemaining = m.timeLimit || null;
    this.bandits.damageScale = m.isFinalEpisode ? 0.5 : 1.0;

    // Guaranteed safe collision-free spawns for Will & Tug on ANY map!
    const safeP = this.world.findSafeSpawn(m.startPos.x, m.startPos.z, 0.7);
    player.pos.set(safeP.x, getTerrainHeight(safeP.x, safeP.z), safeP.z);
    player.yaw = m.startPos.yaw;
    player.arrows = m.arrows;
    player.knives = m.knives;
    if (m.knifeOnly) {
      player.weapon = 'knife';
    }
    if (m.id === 8 || m.id === 24) {
      player.crouched = true;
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
      mapId: this.world.mapId,
      elapsed: 0,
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
      case 19: this._setupMission19(); break;
      case 20: this._setupMission20(); break;
      case 21: this._setupMission21(); break;
      case 22: this._setupMission22(); break;
      case 23: this._setupMission23(); break;
      case 24: this._setupMission24(); break;
      case 25: this._setupMission25(); break;
      case 26: this._setupMission26(); break;
      case 27: this._setupMission27(); break;
      case 28: this._setupMission28(); break;
      case 29: this._setupMission29(); break;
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
      case 19: return alerts === 0 && (this.state.trapsTriggered || 0) === 0;
      case 20: return peak < 100 && alerts === 0;
      case 21: return Boolean(this.state.rockslideByArrow) && (runStats.headshots || 0) + (runStats.stealthHits || 0) >= 2;
      case 22: return (this.timerRemaining || 0) >= 35;
      case 23: return (this.timerRemaining || 0) >= 25;
      case 24: return peak <= 60 && alerts === 0;
      case 25: return (runStats.headshots || 0) + (runStats.knivesRetrieved || 0) >= 3 || (runStats.headshots || 0) >= 3;
      case 26: return Array.isArray(this.state.signalPoints) && this.state.signalPoints.every((p) => p.hp >= 70);
      case 27: return !this.state.saboteurReachedPyre;
      case 28: return (runStats.headshots || 0) >= 3;
      case 29: return Boolean(this.state.litByArrow) && (runStats.headshots || 0) >= 2;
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
    this.state.outpost = this.world.spawnBaronOutpost(40, -36);
    this.world.spawnAmbushTraps([[-17, 17], [-4, 8], [15, -7], [28, -22]]);
    this.bandits.spawnSquad([
      { name: 'Bandit Outrider', isMounted: true, isArcher: true, startAlert: true, x: -26, z: 30, yaw: 2.3 },
      { name: 'Trail Pursuer', isMounted: true, isArcher: true, startAlert: true, x: -6, z: 14, yaw: 2.3 },
      { name: 'Raider Horseman', isMounted: true, isArcher: true, startAlert: true, x: 16, z: -4, yaw: 2.3 }
    ]);
  }

  _setupMission5() {
    this.state.ropeSevered = false;
    this.world.addMissionArrowRefill(16, -12);
    this.state.bridge = this.world.spawnLookoutTowerAndBridge(36, -30, () => {
      this.state.ropeSevered = true;
      this.onFeed('Bridge support rope severed! Enemy reinforcements cut off!', 'gold');
    });
    const tGuard = this.state.bridge.towerTopPos;
    this.bandits.spawnSquad([
      { name: 'Tower Lantern-Bearer', tag: 'lantern', isArcher: true, isLanternBearer: true, x: tGuard.x, z: tGuard.z, yaw: -0.8 },
      { name: 'Bridge Lantern-Bearer', tag: 'lantern', isArcher: true, isLanternBearer: true, x: 26, z: -22, yaw: -0.9, patrol: [new THREE.Vector3(24, 0, -20), new THREE.Vector3(30, 0, -25)] },
      { name: 'Outpost Lantern-Bearer', tag: 'lantern', isLanternBearer: true, x: 40, z: -36, yaw: -0.7, patrol: [new THREE.Vector3(37, 0, -35), new THREE.Vector3(43, 0, -31)] }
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
    this.bandits.setSpawnGrace(3.5);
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
    this.state.hornGraceSeconds = 8.0;
    // Fair stealth grace window on spawn + snow-pine cover blinds along the bridge approach
    this.world.spawnMissionCoverBlinds([
      [-14, 14, 2.4],
      [-8, 10, 2.2],
      [-2, 9, 2.2],
      [3, -1, 2.1],
      [11, 5, 2.2]
    ]);
    this.bandits.setSpawnGrace(6.0);
    this.bandits.spawnSquad([
      { name: 'Pine Blind Scout', tag: 'horn_scout', isArcher: true, hp: 52, hornGraceSeconds: 5.5, x: 1, z: 4, yaw: 1.65 },
      { name: 'Bridge Bush Scout', tag: 'horn_scout', hp: 52, hornGraceSeconds: 5.5, x: 6, z: -7, yaw: 2.1, patrol: [new THREE.Vector3(4, 0, -6), new THREE.Vector3(9, 0, -9)] },
      { name: 'Ridge Canopy Scout', tag: 'horn_scout', isArcher: true, hp: 52, hornGraceSeconds: 5.5, x: 14, z: 3, yaw: 1.2 },
      { name: 'East Bank Scout', tag: 'horn_scout', hp: 52, hornGraceSeconds: 5.5, x: 17, z: -9, yaw: 2.4 }
    ]);
  }

  _setupMission9() {
    this.state.oilDelivered = false;
    this.state.ropesCut = 0;
    const escSafe = this.world.findSafeSpawn(-28, 25, 2.0);
    this.state.escapePos = new THREE.Vector3(escSafe.x, getTerrainHeight(escSafe.x, escSafe.z), escSafe.z);

    this.state.bridge = this.world.spawnRiverBridge(10, -4, 0.74, true, () => {
      this.state.ropesCut = this.state.bridge ? this.state.bridge.ropes.filter((r) => r.cut).length : this.state.ropesCut + 1;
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
    this.extractionMarker.position.set(escSafe.x, this.state.escapePos.y + 2.4, escSafe.z);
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
    this.bandits.setSpawnGrace(3.5);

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
    // Grounded, active courtyard assault spawns (alwaysAggro so raiders never stall behind walls!)
    if (waveNum === 1) {
      this.bandits.spawnSquad([
        { name: 'Raider Vanguard', startAlert: true, alwaysAggro: true, x: -10, z: 12, yaw: -0.9 },
        { name: 'Raider Bowman', isArcher: true, startAlert: true, alwaysAggro: true, x: -4, z: 8, yaw: -0.8 },
        { name: 'Rear-Fence Flanker', isFlanker: true, hp: 58, startAlert: true, alwaysAggro: true, fenceTarget: fp, x: -14, z: 4, yaw: -0.6 },
        { name: 'Fence Sapper', isFlanker: true, hp: 58, startAlert: true, alwaysAggro: true, fenceTarget: fp, x: -24, z: 6, yaw: 0.25 }
      ]);
    } else {
      this.bandits.spawnSquad([
        { name: 'Raid Leader', hp: 125, startAlert: true, alwaysAggro: true, x: -6, z: 8, yaw: -0.9 },
        { name: 'Storm Archer', isArcher: true, startAlert: true, alwaysAggro: true, x: 2, z: 10, yaw: -0.8 },
        { name: 'Mounted Flanker', isMounted: true, isArcher: true, startAlert: true, alwaysAggro: true, x: 4, z: -2, yaw: -0.9 },
        { name: 'Rear-Fence Flanker', isFlanker: true, hp: 62, startAlert: true, alwaysAggro: true, fenceTarget: fp, x: -22, z: 4, yaw: 0.35 },
        { name: 'Fence Raider', isFlanker: true, hp: 62, startAlert: true, alwaysAggro: true, fenceTarget: fp, x: -10, z: 0, yaw: -0.4 }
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

    this.extractionMarker = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: this.world.textures.glow, color: 0x74d4ff, transparent: true, opacity: 0.72, depthWrite: false })
    );
    this.extractionMarker.position.set(dockSafe.x, this.state.dockPos.y + 3.0, dockSafe.z);
    this.extractionMarker.scale.set(2.8, 2.8, 1);
    this.extractionMarker.visible = true;
    this.scene.add(this.extractionMarker);

    this.state.signalBeacons = this.world.spawnSignalBeacons(
      [[-16, 18], [6, -2], [28, -22]],
      (beacon, byArrow) => {
        this.state.beaconsLit = this.state.signalBeacons.filter((b) => b.lit).length;
        if (byArrow) this.state.litByArrow = true;
        this.sound.playPickup();
        this.onFeed(
          `${beacon.label} lit${byArrow ? ' with a fire arrow' : ' with flint'}! (${this.state.beaconsLit}/3)`,
          'gold'
        );
      }
    );

    // Raiders advancing steadily toward the Skandian dock at a fair, interceptable pace
    this.bandits.spawnSquad([
      { name: 'Coastal Raider', tag: 'dock_raider', fenceTarget: this.state.dockPos, startAlert: true, alwaysAggro: true, maxSpeed: 2.35, x: -20, z: 20, yaw: 2.3 },
      { name: 'Fjord Scout', tag: 'dock_raider', isArcher: true, fenceTarget: this.state.dockPos, startAlert: true, alwaysAggro: true, maxSpeed: 2.25, x: -12, z: 14, yaw: 2.3 },
      { name: 'Dock Vanguard', tag: 'dock_raider', isFlanker: true, fenceTarget: this.state.dockPos, startAlert: true, alwaysAggro: true, maxSpeed: 2.45, x: -16, z: 8, yaw: 2.2 }
    ]);
  }

  _setupMission14() {
    this.state.letterDropped = false;
    this.state.letterRecovered = false;
    this.state.waypointsHit = 0;
    this.bandits.setSpawnGrace(3.5);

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
    this.world.addMissionArrowRefill(-20, 18);
    // 2 Ambush squads (6 enemies total) safely placed on walkable Wargal Pass floor
    this.bandits.spawnSquad([
      // Squad 1 (Lower Canyon Ledges)
      { name: 'Canyon Sniper', tag: 'squad1', isArcher: true, hp: 70, x: -12, z: 14, yaw: -0.9 },
      { name: 'Ledge Ambusher', tag: 'squad1', isFlanker: true, hp: 65, x: -3, z: 5, yaw: -0.7, patrol: [new THREE.Vector3(-6, 0, 8), new THREE.Vector3(2, 0, 1)] },
      { name: 'Pass Skirmisher', tag: 'squad1', hp: 75, x: 5, z: -3, yaw: -0.8 },
      // Squad 2 (Upper Canyon Choke)
      { name: 'Upper Bowman', tag: 'squad2', isArcher: true, hp: 70, x: 17, z: -12, yaw: -0.9 },
      { name: 'Crag Flanker', tag: 'squad2', isFlanker: true, hp: 65, x: 21, z: -19, yaw: -0.8, patrol: [new THREE.Vector3(18, 0, -16), new THREE.Vector3(26, 0, -22)] },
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
    this.bandits.setSpawnGrace(3.5);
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
        { name: 'Siege Vanguard', startAlert: true, alwaysAggro: true, x: -6, z: 10, yaw: -0.9 },
        { name: 'Gate Bowman', isArcher: true, startAlert: true, alwaysAggro: true, x: 2, z: 4, yaw: -0.8 },
        { name: 'Courtyard Flanker', isFlanker: true, hp: 62, startAlert: true, alwaysAggro: true, fenceTarget: gp, x: -12, z: 2, yaw: -0.5 }
      ]);
    } else if (waveNum === 2) {
      this.bandits.spawnSquad([
        { name: 'Mounted Raider', isMounted: true, isArcher: true, startAlert: true, alwaysAggro: true, x: 6, z: -4, yaw: -0.9 },
        { name: 'Gate Breacher', isFlanker: true, hp: 68, startAlert: true, alwaysAggro: true, fenceTarget: gp, x: -4, z: 0, yaw: -0.6 },
        { name: 'Wall Sapper', isFlanker: true, hp: 68, startAlert: true, alwaysAggro: true, fenceTarget: gp, x: -18, z: 4, yaw: 0.2 },
        { name: 'Siege Archer', isArcher: true, startAlert: true, alwaysAggro: true, x: 4, z: 8, yaw: -0.9 }
      ]);
    } else {
      this.bandits.spawnSquad([
        { name: 'Commander Varek', tag: 'boss', isBoss: true, hp: 300, startAlert: true, alwaysAggro: true, x: 4, z: -2, yaw: -0.8 },
        { name: 'Warband Outrider', isMounted: true, isArcher: true, startAlert: true, alwaysAggro: true, x: 10, z: -8, yaw: -0.9 },
        { name: 'Gate Stormer', isFlanker: true, hp: 70, startAlert: true, alwaysAggro: true, fenceTarget: gp, x: -14, z: 0, yaw: 0.1 },
        { name: 'Shadow Flanker', isFlanker: true, hp: 70, startAlert: true, alwaysAggro: true, fenceTarget: gp, x: -2, z: -4, yaw: -0.4 },
        { name: 'Royal Turncoat Archer', isArcher: true, startAlert: true, alwaysAggro: true, x: 8, z: 6, yaw: -0.9 }
      ]);
    }
  }

  // --- NEW MISSIONS 19–28 (WITH STRICT ANTI-SOFT-LOCK FAILSAFES) ---
  _setupMission19() {
    this.state.senseUsed = false;
    const snareCoords = [
      [-22, 22],
      [-7, 9],
      [9, -5],
      [23, -18]
    ];
    this.state.snares = this.world.spawnTripwireSnares(snareCoords, (snare, method) => {
      const rem = this.state.snares.filter((s) => !s.disarmed).length;
      if (method === 'tripped') {
        this.onFeed(`${snare.label} snapped! (${4 - rem}/4 cleared)`, 'warn');
      } else {
        this.sound.playPickup();
        this.onFeed(
          `${snare.label} disarmed${method === 'ranged' ? ' from range' : ''}! (${4 - rem}/4)`,
          'sense'
        );
      }
    });

    this.world.addMissionTrackTrail([
      new THREE.Vector3(-34, 0, 34),
      ...this.state.snares.map((s) => new THREE.Vector3(s.pos.x, 0, s.pos.z))
    ]);

    this.bandits.spawnSquad([
      { name: 'Pine Snare Setter', x: -12, z: 14, yaw: 1.5, patrol: [new THREE.Vector3(-16, 0, 17), new THREE.Vector3(-4, 0, 6)] },
      { name: 'Trail Lookout', isArcher: true, x: 6, z: -1, yaw: -1.3, patrol: [new THREE.Vector3(2, 0, 2), new THREE.Vector3(12, 0, -8)] },
      { name: 'Supply Path Sentry', x: 26, z: -21, yaw: 2.3 }
    ]);
  }

  _setupMission20() {
    this.bandits.setSpawnGrace(3.5);
    const lanternCoords = [
      [-20, 18],
      [-6, 10],
      [8, -2],
      [20, -14],
      [32, -26]
    ];
    this.state.wallLanterns = this.world.spawnWallLanterns(lanternCoords, (lantern, byArrow) => {
      const rem = this.state.wallLanterns.filter((l) => !l.extinguished).length;
      this.sound.playPickup();
      this.onFeed(
        `${lantern.label} extinguished${byArrow ? ' with a water/smoke arrow' : ' in shadow'}! (${5 - rem}/5)`,
        'sense'
      );
    });

    this.bandits.spawnSquad([
      { name: 'Rampart Watch', x: -12, z: 14, yaw: -1.1, patrol: [new THREE.Vector3(-16, 0, 16), new THREE.Vector3(-4, 0, 8)] },
      { name: 'Stone Courtyard Guard', isArcher: true, x: 5, z: 4, yaw: -2.1, patrol: [new THREE.Vector3(2, 0, 6), new THREE.Vector3(12, 0, -4)] },
      { name: 'Wall Sentry', x: 18, z: -10, yaw: 1.9, patrol: [new THREE.Vector3(15, 0, -8), new THREE.Vector3(24, 0, -16)] },
      { name: 'Keep Archway Archer', isArcher: true, x: 34, z: -28, yaw: 2.4 }
    ]);
  }

  _setupMission21() {
    this.state.rockslideTriggered = false;
    this.state.rockslideByArrow = false;
    this.state.phase = 1;
    this.world.addMissionArrowRefill(-22, 20);

    this.state.rockslide = this.world.spawnRockslideTrigger(4, -2, (byArrow) => {
      this.state.rockslideTriggered = true;
      this.state.rockslideByArrow = Boolean(byArrow);
      this.state.phase = 2;
      // Immediately eliminate incoming vanguard column caught beneath the controlled rockslide!
      let crushed = 0;
      for (const b of this.bandits.getAliveBandits((x) => x.tag === 'column_vanguard')) {
        b.hp = 0;
        b.alive = false;
        b.state = 'DEAD';
        b.awareness = 0;
        b.model.setStatusIcon(null);
        crushed++;
      }
      this.sound.playImpact('headshot');
      this.onFeed(
        `Rockslide triggered! ${crushed > 0 ? `${crushed} vanguard raiders crushed — ` : ''}pick off the remaining stragglers!`,
        'gold'
      );
    });

    this.bandits.spawnSquad([
      { name: 'Column Vanguard', tag: 'column_vanguard', hp: 70, x: 3, z: -1, yaw: -0.8, patrol: [new THREE.Vector3(6, 0, -4), new THREE.Vector3(0, 0, 2)] },
      { name: 'Column Spearman', tag: 'column_vanguard', hp: 70, x: 7, z: -5, yaw: -0.8, patrol: [new THREE.Vector3(9, 0, -7), new THREE.Vector3(3, 0, -1)] },
      { name: 'Column Scout', tag: 'column_vanguard', isArcher: true, hp: 65, x: 10, z: -8, yaw: -0.9 },
      { name: 'Ridge Straggler', tag: 'straggler', isArcher: true, hp: 70, x: 16, z: -14, yaw: -0.9 },
      { name: 'Pass Skirmisher', tag: 'straggler', isFlanker: true, hp: 65, x: 21, z: -19, yaw: -0.8, patrol: [new THREE.Vector3(18, 0, -16), new THREE.Vector3(25, 0, -22)] },
      { name: 'Canyon Bowman', tag: 'straggler', isArcher: true, hp: 70, x: 26, z: -24, yaw: -0.9 }
    ]);
  }

  _setupMission22() {
    const crateCoords = [
      [4, -8],
      [18, -16],
      [30, -24]
    ];
    this.state.supplyCrates = this.world.spawnShoreSupplyCrates(crateCoords, (crate) => {
      const rem = this.state.supplyCrates.filter((c) => !c.recovered).length;
      this.sound.playPickup();
      this.onFeed(`${crate.label} recovered from the shore! (${3 - rem}/3)`, 'gold');
    });

    this.world.addMissionTrackTrail([
      new THREE.Vector3(-18, 0, 20),
      ...this.state.supplyCrates.map((c) => new THREE.Vector3(c.pos.x, 0, c.pos.z))
    ]);

    this.bandits.spawnSquad([
      { name: 'Shore Hauler', x: 7, z: -5, yaw: 2.1, patrol: [new THREE.Vector3(2, 0, -6), new THREE.Vector3(10, 0, -10)] },
      { name: 'Driftwood Raider', isArcher: true, x: 21, z: -14, yaw: -1.4, patrol: [new THREE.Vector3(16, 0, -14), new THREE.Vector3(24, 0, -18)] },
      { name: 'Fjord Reaver', isFlanker: true, hp: 70, x: 32, z: -21, yaw: -0.9, patrol: [new THREE.Vector3(27, 0, -22), new THREE.Vector3(34, 0, -26)] }
    ]);
  }

  _setupMission23() {
    this.state.herbsDelivered = false;
    this.state.cpIndex = 0;

    this.state.checkpoints = this.world.spawnRideCheckpoints([
      [-20, 22],
      [-4, 8],
      [14, -6],
      [28, -22]
    ]);

    const scoutSafe = this.world.findSafeSpawn(40, -34, 1.8);
    const vModel = createVillagerModel();
    vModel.setBound(true);
    const vPos = new THREE.Vector3(scoutSafe.x, getTerrainHeight(scoutSafe.x, scoutSafe.z), scoutSafe.z);
    vModel.root.position.copy(vPos);
    this.scene.add(vModel.root);
    this.villager = { model: vModel, pos: vPos, freed: false };

    this.extractionMarker = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: this.world.textures.glow, color: 0x7ef2a6, transparent: true, opacity: 0.78, depthWrite: false })
    );
    this.extractionMarker.position.set(scoutSafe.x, vPos.y + 2.4, scoutSafe.z);
    this.extractionMarker.scale.set(2.6, 2.6, 1);
    this.extractionMarker.visible = false;
    this.scene.add(this.extractionMarker);

    this.bandits.spawnSquad([
      { name: 'Road Ambusher', isArcher: true, x: -10, z: 14, yaw: -0.9 },
      { name: 'Trail Outrider', isMounted: true, isArcher: true, x: 10, z: -2, yaw: 2.3 },
      { name: 'Ridge Skirmisher', x: 24, z: -16, yaw: -0.9, patrol: [new THREE.Vector3(20, 0, -14), new THREE.Vector3(30, 0, -20)] }
    ]);
  }

  _setupMission24() {
    this.bandits.setSpawnGrace(4.0);
    this.state.charters = this.world.spawnArchiveCharters(
      [
        [15, -11],
        [33, -29]
      ],
      (charter) => {
        const rem = this.state.charters.filter((c) => !c.collected).length;
        this.sound.playPickup();
        if (rem === 0) {
          if (this.extractionMarker) this.extractionMarker.visible = true;
          this.onFeed('Both stolen charters secured! Slip out through the postern gate unseen!', 'gold');
        } else {
          this.onFeed(`${charter.label} collected! (${2 - rem}/2)`, 'gold');
        }
      }
    );

    const gateSafe = this.world.findSafeSpawn(-32, 30, 2.0);
    this.state.posternPos = new THREE.Vector3(gateSafe.x, getTerrainHeight(gateSafe.x, gateSafe.z), gateSafe.z);
    this.extractionMarker = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: this.world.textures.glow, color: 0x7ef2a6, transparent: true, opacity: 0.82, depthWrite: false })
    );
    this.extractionMarker.position.set(gateSafe.x, this.state.posternPos.y + 2.5, gateSafe.z);
    this.extractionMarker.scale.set(2.8, 2.8, 1);
    this.extractionMarker.visible = false;
    this.scene.add(this.extractionMarker);

    this.world.spawnCampTorches([
      [6, -6],
      [24, -20]
    ]);

    this.bandits.spawnSquad([
      { name: 'Archive Door Guard', x: 1, z: -4, yaw: -1.2, patrol: [new THREE.Vector3(-2, 0, 2), new THREE.Vector3(8, 0, -8)] },
      { name: 'Vault Torch Watch', isLanternBearer: true, x: 18, z: -13, yaw: 2.2, patrol: [new THREE.Vector3(12, 0, -11), new THREE.Vector3(22, 0, -18)] },
      { name: 'Lower Archive Sentry', isArcher: true, x: 28, z: -24, yaw: -1.6, patrol: [new THREE.Vector3(25, 0, -22), new THREE.Vector3(33, 0, -26)] },
      { name: 'Charter Keeper', x: 35, z: -35, yaw: 2.4 }
    ]);
  }

  _setupMission25() {
    this.world.addMissionArrowRefill(-28, 25);
    this.bandits.spawnSquad([
      { name: 'Echo Ridge Marksman', tag: 'marksman', isArcher: true, hp: 75, x: -6, z: 8, yaw: -0.9 },
      { name: 'Canyon Sharpshooter', tag: 'marksman', isArcher: true, hp: 75, x: 6, z: -2, yaw: -0.8, patrol: [new THREE.Vector3(3, 0, 1), new THREE.Vector3(10, 0, -5)] },
      { name: 'Rival Blade Flanker', tag: 'marksman', isFlanker: true, hp: 65, x: 12, z: -10, yaw: -0.9, patrol: [new THREE.Vector3(8, 0, -6), new THREE.Vector3(16, 0, -14)] },
      { name: 'Crag Longbowman', tag: 'marksman', isArcher: true, hp: 80, x: 20, z: -16, yaw: -0.8 },
      { name: 'Marksman Captain', tag: 'marksman', isArcher: true, hp: 145, x: 28, z: -24, yaw: -0.9 }
    ]);
  }

  _setupMission26() {
    this.state.signalPoints = this.world.spawnDockSignalPoints([
      [18, -14, 'Alpha Signal'],
      [32, -28, 'Beta Signal']
    ]);
    this.state.wave = 1;
    this.state.waveTimer = 35;
    this._spawnIcebreakerWave(1);
  }

  _spawnIcebreakerWave(waveNum) {
    const pA = this.state.signalPoints[0].pos;
    const pB = this.state.signalPoints[1].pos;
    if (waveNum === 1) {
      this.bandits.spawnSquad([
        { name: 'Icebreaker Raider', startAlert: true, alwaysAggro: true, fenceTarget: pA, hp: 65, x: -2, z: 4, yaw: 2.3 },
        { name: 'Fjord Archer', isArcher: true, startAlert: true, alwaysAggro: true, hp: 65, x: 4, z: 2, yaw: 2.2 },
        { name: 'Dock Flanker', isFlanker: true, startAlert: true, alwaysAggro: true, fenceTarget: pB, hp: 60, x: 14, z: -24, yaw: 1.5 },
        { name: 'Pier Breacher', isFlanker: true, startAlert: true, alwaysAggro: true, fenceTarget: pA, hp: 62, x: 4, z: -16, yaw: 1.8 }
      ]);
    } else {
      this.bandits.spawnSquad([
        { name: 'Skandian Raid Leader', startAlert: true, alwaysAggro: true, hp: 130, fenceTarget: pB, x: 0, z: 2, yaw: 2.3 },
        { name: 'Storm Outrider', isMounted: true, isArcher: true, startAlert: true, alwaysAggro: true, hp: 75, x: -6, z: 10, yaw: 2.3 },
        { name: 'Alpha Signal Sapper', isFlanker: true, startAlert: true, alwaysAggro: true, fenceTarget: pA, hp: 65, x: 4, z: -18, yaw: 1.7 },
        { name: 'Beta Signal Sapper', isFlanker: true, startAlert: true, alwaysAggro: true, fenceTarget: pB, hp: 65, x: 18, z: -32, yaw: 1.4 },
        { name: 'Frost Bowman', isArcher: true, startAlert: true, alwaysAggro: true, hp: 70, x: 8, z: 0, yaw: 2.3 }
      ]);
    }
  }

  _setupMission27() {
    this.state.sector = 1;
    this.state.senseUsed = false;
    this.state.saboteurReachedPyre = false;
    const relaySafe = this.world.findSafeSpawn(LANDMARKS.ruins.x, LANDMARKS.ruins.z, 2.0);
    this.state.sectorRelayPos = new THREE.Vector3(relaySafe.x, getTerrainHeight(relaySafe.x, relaySafe.z), relaySafe.z);

    const pyreSafe = this.world.findSafeSpawn(34, -30, 2.2);
    this.state.finalSignal = this.world.spawnWarningBeacon(pyreSafe.x, pyreSafe.z);

    this.world.addMissionTrackTrail([
      new THREE.Vector3(-32, 0, 32),
      new THREE.Vector3(-20, 0, 21),
      new THREE.Vector3(relaySafe.x, 0, relaySafe.z),
      new THREE.Vector3(8, 0, -4),
      new THREE.Vector3(22, 0, -18),
      new THREE.Vector3(pyreSafe.x, 0, pyreSafe.z)
    ]);

    this.bandits.spawnSquad([
      { name: 'Sector 1 Scout', tag: 's1', x: -18, z: 18, yaw: -0.9, patrol: [new THREE.Vector3(-22, 0, 22), new THREE.Vector3(-12, 0, 14)] },
      { name: 'Ruins Lookout', tag: 's1', isArcher: true, x: relaySafe.x + 3, z: relaySafe.z - 2, yaw: -0.8 }
    ]);
  }

  _startMission27Sector2() {
    if (this.state.sector >= 2) return;
    this.state.sector = 2;
    this.onFeed('Sector 2: Master Saboteur spotted racing for the final signal pyre — intercept him!', 'gold');
    this.bandits.spawnSquad([
      { name: 'Master Saboteur', tag: 'saboteur', hp: 145, startAlert: true, x: 8, z: -5, yaw: 2.3 },
      { name: 'Saboteur Escort', tag: 'escort', isFlanker: true, hp: 65, startAlert: true, x: 12, z: -9, yaw: -0.8 },
      { name: 'Ridge Cover Archer', tag: 'escort', isArcher: true, hp: 70, x: 24, z: -20, yaw: -0.9 }
    ]);
  }

  _setupMission28() {
    this.state.phase = 1;
    this.world.addMissionArrowRefill(-24, 24);
    this.world.addMissionArrowRefill(6, -4);
    const keepSafe = this.world.findSafeSpawn(34, -30, 2.4);
    this.state.keepStepsPos = new THREE.Vector3(keepSafe.x, getTerrainHeight(keepSafe.x, keepSafe.z), keepSafe.z);

    this.extractionMarker = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: this.world.textures.glow, color: 0xf7d877, transparent: true, opacity: 0.85, depthWrite: false })
    );
    this.extractionMarker.position.set(keepSafe.x, this.state.keepStepsPos.y + 2.6, keepSafe.z);
    this.extractionMarker.scale.set(3.0, 3.0, 1);
    this.extractionMarker.visible = false;
    this.scene.add(this.extractionMarker);

    // Phase 1: Clear the Outer Gate (alwaysAggro so raiders never lose track behind courtyard walls)
    this.bandits.spawnSquad([
      { name: 'Outer Gate Raider', startAlert: true, alwaysAggro: true, hp: 70, x: -12, z: 12, yaw: -0.9 },
      { name: 'Outer Gate Bowman', isArcher: true, startAlert: true, alwaysAggro: true, hp: 65, x: -4, z: 6, yaw: -0.8 },
      { name: 'Gatehouse Flanker', isFlanker: true, startAlert: true, alwaysAggro: true, hp: 62, x: -8, z: 2, yaw: -0.7 },
      { name: 'Outer Gate Sergeant', startAlert: true, alwaysAggro: true, hp: 95, x: 2, z: -2, yaw: -0.9 }
    ]);
  }

  _startMission28Phase2(player) {
    this.state.phase = 2;
    const cSafe = this.world.findSafeSpawn(player.pos.x - 2.0, player.pos.z + 1.5, 0.9);
    const vModel = createVillagerModel();
    vModel.setBound(false);
    const vPos = new THREE.Vector3(cSafe.x, getTerrainHeight(cSafe.x, cSafe.z), cSafe.z);
    vModel.root.position.copy(vPos);
    this.scene.add(vModel.root);
    this.villager = { model: vModel, pos: vPos, freed: true };
    if (this.extractionMarker) this.extractionMarker.visible = true;

    player.arrows = Math.min(36, player.arrows + 12);
    this.onFeed('Phase 2: Outer gate cleared! Escort the Royal Courier to the Keep Steps!', 'gold');

    this.bandits.spawnSquad([
      { name: 'Courtyard Ambusher', isFlanker: true, hp: 65, x: 10, z: -8, yaw: -0.9, patrol: [new THREE.Vector3(6, 0, -5), new THREE.Vector3(14, 0, -12)] },
      { name: 'Keep Rampart Archer', isArcher: true, hp: 70, x: 20, z: -16, yaw: -0.8 },
      { name: 'Inner Gate Guard', hp: 80, x: 28, z: -24, yaw: -0.9 }
    ]);
  }

  _startMission28Phase3(player) {
    this.state.phase = 3;
    if (this.villager) {
      this.scene.remove(this.villager.model.root);
      disposeObject3D(this.villager.model.root, this.world.textures);
      this.villager = null;
    }
    if (this.extractionMarker) this.extractionMarker.visible = false;

    player.arrows = Math.min(36, player.arrows + 16);
    player.knives = Math.min(6, player.knives + 3);
    this.onFeed('Phase 3 FINALE: Courier safe! Defeat Captain Thornwall at the Keep!', 'gold');

    const k = this.state.keepStepsPos;
    this.bandits.spawnSquad([
      { name: 'Captain Thornwall', tag: 'boss', isBoss: true, hp: 380, startAlert: true, alwaysAggro: true, x: k.x + 2, z: k.z - 2, yaw: -0.8 },
      { name: 'Thornwall Guard', isFlanker: true, hp: 75, startAlert: true, alwaysAggro: true, x: k.x - 5, z: k.z + 3, yaw: -0.7 },
      { name: 'Keep Turncoat Archer', isArcher: true, hp: 75, startAlert: true, alwaysAggro: true, x: k.x + 6, z: k.z + 2, yaw: -0.9 }
    ]);
  }

  // --- FINAL EPISODE (MISSION 29): THE SILVER OAKLEAF TRIAL (WITH PHASE CHECKPOINTS & RESUPPLIES) ---
  _setupMission29() {
    this.state.phase = 1;
    this.state.beaconsLit = 0;
    this.state.litByArrow = false;
    // Generous courtyard arrow resupply crates so solo & co-op players never run dry
    this.world.addMissionArrowRefill(-22, 24);
    this.world.addMissionArrowRefill(4, 2);
    this.world.addMissionArrowRefill(22, -18);

    this.state.signalBeacons = this.world.spawnSignalBeacons(
      [
        [-14, 14],
        [8, -4],
        [26, -22]
      ],
      (beacon, byArrow) => {
        this.state.beaconsLit = this.state.signalBeacons.filter((b) => b.lit).length;
        if (byArrow) this.state.litByArrow = true;
        this.sound.playPickup();
        this.onFeed(
          `Oakleaf Ceremony Brazier lit${byArrow ? ' by Longbow' : ''}! (${this.state.beaconsLit}/3)`,
          'gold'
        );
      }
    );
    this.state.signalBeacons.forEach((b, idx) => {
      b.label = `Oakleaf Brazier ${idx + 1}`;
    });
    // Widen shootable brazier target radius so Longbow shots land reliably even under pressure
    for (const st of this.world.missionShootTargets) {
      if (st.id && st.id.startsWith('signal_beacon_')) {
        st.radius = 2.25;
      }
    }

    // Resume directly at Phase 2 if Phase 2 checkpoint was reached (never restart the whole finale from zero!)
    if (this.finalEpisodeCheckpointPhase >= 2) {
      for (const b of this.state.signalBeacons) {
        b.lit = true;
        b.flame.visible = true;
        b.light.intensity = 3.8;
        b.guideGlow.visible = false;
      }
      this.state.beaconsLit = 3;
      this.onFeed('Resumed from Phase 2 Checkpoint — Defeat the Remnant Champion!', 'gold');
      this._startMission29Phase2(null, true);
      return;
    }

    this.bandits.spawnSquad([
      { name: 'Shadow Remnant Scout', hp: 50, x: -4, z: 6, yaw: -0.9, patrol: [new THREE.Vector3(-8, 0, 10), new THREE.Vector3(2, 0, 0)] },
      { name: 'Courtyard Assassin', isFlanker: true, hp: 55, x: 18, z: -14, yaw: -0.8, patrol: [new THREE.Vector3(14, 0, -10), new THREE.Vector3(22, 0, -18)] }
    ]);
  }

  _startMission29Phase2(player = null, fromCheckpoint = false) {
    this.state.phase = 2;
    this.finalEpisodeCheckpointPhase = 2;
    this._saveProgress();
    if (player) {
      player.hp = player.maxHp;
      player.arrows = Math.max(player.arrows, 36);
      player.knives = Math.max(player.knives, 8);
    }
    if (!fromCheckpoint) {
      this.onFeed('Checkpoint Saved (Phase 2)! All 3 Braziers lit — defeat the Remnant Champion!', 'gold');
    }

    this.bandits.spawnSquad([
      { name: 'Remnant Champion', tag: 'boss', isBoss: true, hp: 190, startAlert: true, x: 14, z: -12, yaw: -0.8 },
      { name: 'Shadow Blade', isFlanker: true, hp: 50, startAlert: true, x: 8, z: -8, yaw: -0.7 }
    ]);
  }

  // --- Contextual Interactions (strictly filtered by activeMapId) ---
  getInteractPrompt(playerPos, interactKeyLabel = 'G') {
    const m = this.activeMission;
    if (!m || this.state.finished || this.state.mapId !== this.world.mapId) return null;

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

    if (m.id === 5 && this.state.bridge && !this.state.ropeSevered && !this.state.bridge.dropped) {
      const ropeAnchor = this.state.bridge.ropeGroundPos || this.state.bridge.ropePos;
      if (playerPos.distanceTo(ropeAnchor) < 5.2) {
        return { label: `[${interactKeyLabel}] Cut Bridge Support Rope`, action: 'cut_lookout_rope' };
      }
    }

    if (m.id === 7 && !this.state.wagonMarked && this.state.wagon) {
      if (playerPos.distanceTo(this.state.wagon.pos) < 6.5) {
        return { label: `[${interactKeyLabel}] Mark Wagon Ambush Point`, action: 'mark_wagon' };
      }
    }

    if (m.id === 9 && this.state.bridge) {
      if (!this.state.oilDelivered && playerPos.distanceTo(this.state.bridge.pos) < 8.5) {
        return { label: `[${interactKeyLabel}] Place & Ignite Oil Flasks on Bridge`, action: 'place_oil' };
      }
      if (this.state.oilDelivered && Array.isArray(this.state.bridge.ropes)) {
        for (const rope of this.state.bridge.ropes) {
          const rAnchor = rope.groundPos || rope.pos;
          if (!rope.cut && playerPos.distanceTo(rAnchor) < 4.5) {
            return { label: `[${interactKeyLabel}] Cut ${rope.label || 'Bridge Support Rope'}`, action: 'cut_bridge_rope', target: rope };
          }
        }
      }
    }

    if ((m.id === 13 || m.id === 29) && Array.isArray(this.state.signalBeacons)) {
      const interactDist = m.id === 29 ? 9.2 : 6.8;
      for (const b of this.state.signalBeacons) {
        if (!b.lit && playerPos.distanceTo(b.pos) < interactDist) {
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

    if (m.id === 19 && Array.isArray(this.state.snares)) {
      for (const s of this.state.snares) {
        if (!s.disarmed && playerPos.distanceTo(s.pos) < 4.5) {
          return { label: `[${interactKeyLabel}] Disarm ${s.label}`, action: 'disarm_snare', target: s };
        }
      }
    }

    if (m.id === 20 && Array.isArray(this.state.wallLanterns)) {
      for (const l of this.state.wallLanterns) {
        if (!l.extinguished && playerPos.distanceTo(l.pos) < 4.6) {
          return { label: `[${interactKeyLabel}] Extinguish ${l.label}`, action: 'extinguish_lantern', target: l };
        }
      }
    }

    if (m.id === 21 && this.state.rockslide && !this.state.rockslideTriggered) {
      if (playerPos.distanceTo(this.state.rockslide.pos) < 6.0) {
        return { label: `[${interactKeyLabel}] Release Rockslide Brace`, action: 'trigger_rockslide' };
      }
    }

    if (m.id === 22 && Array.isArray(this.state.supplyCrates)) {
      for (const c of this.state.supplyCrates) {
        if (!c.recovered && playerPos.distanceTo(c.pos) < 5.0) {
          return { label: `[${interactKeyLabel}] Recover ${c.label}`, action: 'recover_crate', target: c };
        }
      }
    }

    if (m.id === 23 && !this.state.herbsDelivered && this.villager && this.state.cpIndex >= 4) {
      if (playerPos.distanceTo(this.villager.pos) < 5.8) {
        return { label: `[${interactKeyLabel}] Deliver Medicinal Herbs to Scout`, action: 'deliver_herbs' };
      }
    }

    if (m.id === 24 && Array.isArray(this.state.charters)) {
      for (const ch of this.state.charters) {
        if (!ch.collected && playerPos.distanceTo(ch.pos) < 4.8) {
          return { label: `[${interactKeyLabel}] Collect ${ch.label}`, action: 'collect_charter', target: ch };
        }
      }
      for (const cf of this.world.campfires) {
        if (!cf.extinguished && Math.hypot(playerPos.x - cf.x, playerPos.z - cf.z) < 3.6) {
          return { label: `[${interactKeyLabel}] Extinguish Archive Torch`, action: 'extinguish_fire', target: cf };
        }
      }
    }

    if (m.id === 27 && this.state.finalSignal && !this.state.finalSignal.lit && !this.state.finalSignal.sabotaged) {
      if (playerPos.distanceTo(this.state.finalSignal.pos) < 4.2) {
        return { label: `[${interactKeyLabel}] Sabotage Final Signal Pyre`, action: 'sabotage_final_signal' };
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

    if (prompt.action === 'cut_lookout_rope' && this.state.bridge) {
      if (typeof this.state.bridge.severRope === 'function') {
        this.sound.playPickup();
        return this.state.bridge.severRope();
      }
    }

    if (prompt.action === 'cut_bridge_rope' && prompt.target) {
      if (typeof prompt.target.sever === 'function') {
        this.sound.playPickup();
        return prompt.target.sever();
      }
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

    if (prompt.action === 'disarm_snare' && prompt.target) {
      return prompt.target.disarm('interact');
    }

    if (prompt.action === 'extinguish_lantern' && prompt.target) {
      return prompt.target.extinguish(false);
    }

    if (prompt.action === 'trigger_rockslide' && this.state.rockslide) {
      return this.state.rockslide.trigger(false);
    }

    if (prompt.action === 'recover_crate' && prompt.target) {
      return prompt.target.recover();
    }

    if (prompt.action === 'deliver_herbs' && !this.state.herbsDelivered) {
      this.state.herbsDelivered = true;
      this.sound.playPickup();
      if (this.villager) this.villager.model.setBound(false);
      this._complete(
        `Medicinal herbs delivered to the injured scout with ${Math.ceil(this.timerRemaining || 0)}s remaining!`
      );
      return true;
    }

    if (prompt.action === 'collect_charter' && prompt.target) {
      return prompt.target.collect();
    }

    if (prompt.action === 'sabotage_final_signal' && this.state.finalSignal) {
      this.state.finalSignal.sabotaged = true;
      this.sound.playPickup();
      this.onFeed('Final signal pyre sabotaged! Now neutralize the Master Saboteur!', 'gold');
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
    if (!this.state || this.state.mapId !== this.world.mapId) return [];
    const alive = this.bandits.getAliveBandits();
    // Highlight the final 1-2 enemies on the HUD compass when players are finishing up!
    if (alive.length > 0 && alive.length <= 2) {
      return alive.map((b) => ({ pos: b.pos, label: b.name }));
    }
    return [];
  }

  ensureGuestVillager(vState) {
    if (this.villager || !vState) return;
    const vModel = createVillagerModel();
    vModel.setBound(!vState.freed);
    const vPos = new THREE.Vector3(vState.x, vState.y, vState.z);
    vModel.root.position.copy(vPos);
    this.scene.add(vModel.root);
    this.villager = { model: vModel, pos: vPos, freed: Boolean(vState.freed) };
  }

  clearVillager() {
    if (!this.villager) return;
    this.scene.remove(this.villager.model.root);
    disposeObject3D(this.villager.model.root, this.world.textures);
    this.villager = null;
  }

  getBossState() {
    if (!this.state || this.state.mapId !== this.world.mapId) return null;
    const boss = this.bandits.getAliveBandits((b) => b.isBoss)[0];
    if (!boss) return null;
    return { name: boss.name, hp: Math.max(0, Math.ceil(boss.hp)), maxHp: boss.maxHp };
  }

  _anyRangerNear(player, partnerState, pos, radius) {
    if (player.pos.distanceTo(pos) < radius) return true;
    if (partnerState && partnerState.alive && partnerState.pos.distanceTo(pos) < radius) return true;
    return false;
  }

  update(dt, elapsed, player, tug, onPlayerDamage, keyLabels = { sense: 'Q', interact: 'G' }, currentVisPct = 0, partnerState = null) {
    const m = this.activeMission;
    if (!m || this.state.finished || this.state.mapId !== this.world.mapId) {
      return { objectives: [], waypoint: null, remainingTargets: [] };
    }
    const kSense = keyLabels.sense || 'Q';
    const kUse = keyLabels.interact || 'G';

    this.state.elapsed = (this.state.elapsed || 0) + dt;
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
      if (this._anyRangerNear(player, partnerState, this.state.outpost.pos, 10.0)) {
        this._complete(`Sealed dispatch delivered to the Baron’s Outpost with ${Math.ceil(this.timerRemaining)}s to spare!`);
        return { objectives: [], waypoint: null };
      }
      objectives = [
        { text: `Reach Baron’s Outpost (${Math.ceil(this.timerRemaining)}s left)`, done: false },
        { text: `Pursuing riders: ${ridersAlive} remaining`, done: ridersAlive === 0 }
      ];
      waypoint = { pos: this.state.outpost.pos, label: "Baron's Outpost" };
    } else if (m.id === 5) {
      if (this.state.bridge && this.state.bridge.dropped) {
        this.state.ropeSevered = true;
      }
      const aliveLanterns = this.bandits.getAliveBandits((b) => b.tag === 'lantern');
      const lanternsLeft = aliveLanterns.length;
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
        : aliveLanterns[0]
        ? { pos: aliveLanterns[0].pos, label: aliveLanterns[0].name }
        : null;
      const targets5 = [];
      if (!this.state.ropeSevered && this.state.bridge) {
        targets5.push({ pos: this.state.bridge.ropePos, label: 'Bridge Rope' });
      }
      for (const nl of aliveLanterns.slice(0, 2)) {
        targets5.push({ pos: nl.pos, label: nl.name });
      }
      return { objectives, waypoint, remainingTargets: targets5.slice(0, 2) };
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
      const graceGuard = (this.state.elapsed || 0) < (this.state.hornGraceSeconds || 8.0) || this.bandits.isInSpawnGrace();
      if (graceGuard) {
        for (const b of this.bandits.bandits) {
          if (b.tag === 'horn_scout') {
            b.hornBlown = false;
            b.hornTimer = 0;
          }
        }
      }
      const hornBlown = !graceGuard && this.bandits.bandits.some((b) => b.alive && b.hornBlown);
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
        {
          text: this.bandits.isInSpawnGrace()
            ? `Stealth Grace Window (${Math.ceil(this.bandits.spawnGraceTimer)}s) — move into cover`
            : 'Prevent warning horns (Saxe Knives only)',
          done: true
        }
      ];
      waypoint = nextScout ? { pos: nextScout.pos, label: nextScout.name } : null;
    } else if (m.id === 9) {
      if (this.state.bridge && Array.isArray(this.state.bridge.ropes)) {
        this.state.ropesCut = this.state.bridge.ropes.filter((r) => r.cut).length;
      }
      if (this.state.oilDelivered && this.state.ropesCut >= 2) {
        if (this.state.bridge && !this.state.bridge.collapsed) {
          this.state.bridge.collapsed = true;
        }
        if (this.extractionMarker) this.extractionMarker.visible = true;
        if (this._anyRangerNear(player, partnerState, this.state.escapePos, 8.5)) {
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
        waypoint = nextRope ? { pos: nextRope.pos, label: nextRope.label || 'Support Rope' } : { pos: this.state.bridge.pos, label: 'Bridge' };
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
      let aliveList = this.bandits.getAliveBandits();
      let alive = aliveList.length;
      if (alive === 0) {
        if (this.state.wave === 1) {
          this.state.wave = 2;
          this._spawnDefenseWave(2);
          if (player.arrows < 14) {
            player.arrows += 12;
          }
          this.onFeed('Wave 1 cleared! Wave 2 raiders approaching — defend the rear fence!', 'gold');
          aliveList = this.bandits.getAliveBandits();
          alive = aliveList.length;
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
      waypoint = threat ? { pos: threat.pos, label: threat.fenceTarget ? 'Fence Flanker!' : threat.name } : { pos: this.state.fencePos, label: 'Rear Fence' };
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
      this.state.beaconsLit = lit;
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

      let aliveList = this.bandits.getAliveBandits();
      let alive = aliveList.length;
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
          aliveList = this.bandits.getAliveBandits();
          alive = aliveList.length;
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
      waypoint = threat
        ? { pos: threat.pos, label: threat.isBoss ? threat.name : threat.fenceTarget ? 'Gate Breacher!' : threat.name }
        : { pos: this.state.gatePos, label: 'Castle Outer Gate' };
    } else if (m.id === 19) {
      if (player.senseActive && !this.state.senseUsed) this.state.senseUsed = true;
      for (const s of this.state.snares) {
        if (s.disarmed) continue;
        // Brighten snare beacon noticeably under Ranger Sense
        if (s.glow) {
          s.glow.material.opacity = this.world.senseActive ? 0.92 : 0.35 + Math.sin(elapsed * 3) * 0.1;
        }
        // Walking straight over an armed snare while standing/running triggers it (auto-clears it so zero soft-lock!)
        if (!player.crouched && !player.airborne && player.pos.distanceTo(s.pos) < 1.25) {
          this.state.trapsTriggered = (this.state.trapsTriggered || 0) + 1;
          s.disarm('tripped');
          onPlayerDamage(12, 'Bandit Tripwire Snare');
          this.bandits.notifySound(player.pos, 22, false);
        }
      }
      const remSnares = this.state.snares.filter((s) => !s.disarmed);
      if (remSnares.length === 0) {
        this._complete('All 4 bandit tripwires/snares along Whispering Pines cleared — the supply path is safe!');
        return { objectives: [], waypoint: null };
      }
      objectives = [
        { text: `Use Ranger Sense [${kSense}] to spot snares (${this.state.senseUsed ? 1 : 0}/1)`, done: this.state.senseUsed },
        { text: `Disarm tripwires/snares [${kUse}] or Bow: ${remSnares.length} remaining (${4 - remSnares.length}/4)`, done: false }
      ];
      waypoint = { pos: remSnares[0].pos, label: remSnares[0].label };
      return {
        objectives,
        waypoint,
        remainingTargets: remSnares.length <= 2 ? remSnares.map((s) => ({ pos: s.pos, label: s.label })) : []
      };
    } else if (m.id === 20) {
      const remLanterns = this.state.wallLanterns.filter((l) => !l.extinguished);
      if (remLanterns.length === 0) {
        this._complete('All 5 rampart lanterns extinguished — Castle Redmont is cloaked in shadow once more!');
        return { objectives: [], waypoint: null };
      }
      objectives = [
        { text: `Extinguish wall lanterns (Bow or [${kUse}]): ${remLanterns.length} remaining (${5 - remLanterns.length}/5)`, done: false },
        { text: 'Stay concealed in stone shadows', done: (this.state.peakVisibility || 0) < 100 }
      ];
      waypoint = { pos: remLanterns[0].pos, label: remLanterns[0].label };
      return {
        objectives,
        waypoint,
        remainingTargets: remLanterns.length <= 2 ? remLanterns.map((l) => ({ pos: l.pos, label: l.label })) : []
      };
    } else if (m.id === 21) {
      const aliveList = this.bandits.getAliveBandits();
      const alive = aliveList.length;
      if (this.state.rockslideTriggered && alive === 0) {
        this._complete('Controlled rockslide sealed Wargal Pass and every straggler was picked off from the ridge!');
        return { objectives: [], waypoint: null };
      }
      // Failsafe: if player cleared all raiders directly before pulling the rockslide, auto-trigger it for them cleanly!
      if (!this.state.rockslideTriggered && alive === 0 && this.state.rockslide) {
        this.state.rockslide.trigger(false);
        this._complete('Raider column shattered and Wargal Pass sealed by the rockslide!');
        return { objectives: [], waypoint: null };
      }
      objectives = [
        { text: `Trigger rockslide brace (Bow or [${kUse}]) (${this.state.rockslideTriggered ? 1 : 0}/1)`, done: this.state.rockslideTriggered },
        { text: `Pick off stragglers from ridge: ${alive} remaining`, done: alive === 0 }
      ];
      waypoint = !this.state.rockslideTriggered
        ? { pos: this.state.rockslide.pos, label: 'Rockslide Brace' }
        : aliveList[0]
        ? { pos: aliveList[0].pos, label: aliveList[0].name }
        : null;
    } else if (m.id === 22) {
      // Allow both [G] interact AND walk-over touch (<2.5m) by either Ranger so crate recovery feels snappy!
      for (const c of this.state.supplyCrates) {
        if (!c.recovered && this._anyRangerNear(player, partnerState, c.pos, 2.5)) {
          c.recover();
        }
      }
      const remCrates = this.state.supplyCrates.filter((c) => !c.recovered);
      if (remCrates.length === 0) {
        this._complete(`All 3 floating supply crates recovered from the Skandian shore with ${Math.ceil(this.timerRemaining || 0)}s left!`);
        return { objectives: [], waypoint: null };
      }
      objectives = [
        { text: `Recover shore supply crates [${kUse}]: ${remCrates.length} remaining (${3 - remCrates.length}/3)`, done: false },
        { text: `Beat raider convoy haul (${Math.ceil(this.timerRemaining || 0)}s left)`, done: false }
      ];
      waypoint = { pos: remCrates[0].pos, label: remCrates[0].label };
      return {
        objectives,
        waypoint,
        remainingTargets: remCrates.length <= 2 ? remCrates.map((c) => ({ pos: c.pos, label: c.label })) : []
      };
    } else if (m.id === 23) {
      const cps = this.state.checkpoints;
      if (this.state.cpIndex < cps.length) {
        const cur = cps[this.state.cpIndex];
        cur.glow.material.opacity = 0.85 + Math.sin(elapsed * 5) * 0.12;
        if (this._anyRangerNear(player, partnerState, cur.pos, 7.2)) {
          cur.cleared = true;
          cur.glow.visible = false;
          this.state.cpIndex++;
          this.sound.playPickup();
          if (this.state.cpIndex >= cps.length) {
            if (this.extractionMarker) this.extractionMarker.visible = true;
            this.onFeed(`All 4 trail checkpoints cleared! Deliver the medicinal herbs to the injured scout [${kUse}]!`, 'gold');
          } else {
            this.onFeed(`Checkpoint ${this.state.cpIndex}/4 cleared! Ride on!`, 'gold');
          }
        }
      } else if (!this.state.herbsDelivered && this.villager) {
        // Also auto-deliver if either Ranger rides right up to the injured scout (<4.0m)
        if (this._anyRangerNear(player, partnerState, this.villager.pos, 4.0)) {
          this.state.herbsDelivered = true;
          this.sound.playPickup();
          this.villager.model.setBound(false);
          this._complete(`Medicinal herbs delivered to the injured scout with ${Math.ceil(this.timerRemaining || 0)}s left!`);
          return { objectives: [], waypoint: null };
        }
      }
      const nextCp = cps[this.state.cpIndex];
      objectives = [
        { text: `Ride Tug through checkpoints: ${this.state.cpIndex}/4 cleared`, done: this.state.cpIndex >= 4 },
        { text: `Deliver medicinal herbs [${kUse}] (${Math.ceil(this.timerRemaining || 0)}s left)`, done: this.state.herbsDelivered }
      ];
      waypoint = nextCp
        ? { pos: nextCp.pos, label: nextCp.label }
        : this.villager
        ? { pos: this.villager.pos, label: 'Injured Scout' }
        : null;
      return {
        objectives,
        waypoint,
        remainingTargets: waypoint ? [waypoint] : []
      };
    } else if (m.id === 24) {
      if (this.bandits.alertsTriggered > 0 && !this.bandits.isInSpawnGrace()) {
        this._fail('A fortress guard raised a full alarm inside the Vault of Ashes!');
        return { objectives: [], waypoint: null };
      }
      const remCharters = this.state.charters.filter((c) => !c.collected);
      if (remCharters.length === 0) {
        if (this.extractionMarker) this.extractionMarker.visible = true;
        if (this._anyRangerNear(player, partnerState, this.state.posternPos, 7.5)) {
          this._complete('Both stolen royal charters recovered and you slipped out the postern gate with zero alarms!');
          return { objectives: [], waypoint: null };
        }
      }
      objectives = [
        { text: `Collect stolen charters [${kUse}]: ${remCharters.length} remaining (${2 - remCharters.length}/2)`, done: remCharters.length === 0 },
        { text: 'Exit through postern gate without full alarm', done: false }
      ];
      waypoint = remCharters[0]
        ? { pos: remCharters[0].pos, label: remCharters[0].label }
        : { pos: this.state.posternPos, label: 'Postern Gate Exit' };
      return {
        objectives,
        waypoint,
        remainingTargets: remCharters.length > 0 ? remCharters.map((c) => ({ pos: c.pos, label: c.label })) : [waypoint]
      };
    } else if (m.id === 25) {
      const aliveList = this.bandits.getAliveBandits();
      const alive = aliveList.length;
      if (alive === 0) {
        this._complete('Echo Ridge Duel won! The rival marksman squad has been completely outshot.');
        return { objectives: [], waypoint: null };
      }
      objectives = [
        { text: `Defeat rival marksman squad: ${alive} remaining (${5 - alive}/5)`, done: false },
        { text: 'Use cover, wind-compensated Longbow & Saxe knives', done: true }
      ];
      waypoint = { pos: aliveList[0].pos, label: aliveList[0].name };
    } else if (m.id === 26) {
      for (const sp of this.state.signalPoints) {
        for (const b of this.bandits.getAliveBandits()) {
          if (b.pos.distanceTo(sp.pos) < 3.4) {
            sp.hp = Math.max(0, sp.hp - dt * 6.0);
          }
        }
        if (sp.hp <= 0) {
          this._fail(`${sp.label} was destroyed by Skandian raiders!`);
          return { objectives: [], waypoint: null };
        }
      }

      this.state.waveTimer = Math.max(0, this.state.waveTimer - dt);
      let aliveList = this.bandits.getAliveBandits();
      let alive = aliveList.length;

      // Auto-advance wave when 0 active targets remain OR when the short wave hold timer completes!
      if (alive === 0 || this.state.waveTimer <= 0) {
        if (this.state.wave < 2) {
          this.state.wave = 2;
          this.state.waveTimer = 40;
          this._spawnIcebreakerWave(2);
          player.arrows = Math.min(36, player.arrows + 14);
          this.onFeed('Wave 1 held! Wave 2 raiders advancing on Alpha & Beta signal points!', 'gold');
          aliveList = this.bandits.getAliveBandits();
          alive = aliveList.length;
        } else {
          this._complete(
            `Icebreaker Watch complete! Both dockside signal points held (Alpha ${Math.round(this.state.signalPoints[0].hp)}% · Beta ${Math.round(this.state.signalPoints[1].hp)}%).`
          );
          return { objectives: [], waypoint: null };
        }
      }

      const threat = aliveList.find((b) => b.fenceTarget) || aliveList[0];
      objectives = [
        { text: `Hold Wave ${this.state.wave}/2 (${Math.ceil(this.state.waveTimer)}s · ${alive} raiders left)`, done: false },
        {
          text: `Alpha: ${Math.round(this.state.signalPoints[0].hp)}% · Beta: ${Math.round(this.state.signalPoints[1].hp)}%`,
          done: this.state.signalPoints[0].hp > 0 && this.state.signalPoints[1].hp > 0
        }
      ];
      waypoint = threat ? { pos: threat.pos, label: threat.name } : { pos: this.state.signalPoints[0].pos, label: 'Alpha Signal' };
    } else if (m.id === 27) {
      if (player.senseActive && !this.state.senseUsed) this.state.senseUsed = true;
      if (this.state.finalSignal && this.state.finalSignal.lit) {
        this._fail('The Master Saboteur lit the final signal pyre!');
        return { objectives: [], waypoint: null };
      }

      if (this.state.sector === 1) {
        const s1Left = this.bandits.getAliveCount((b) => b.tag === 's1');
        if (
          this._anyRangerNear(player, partnerState, this.state.sectorRelayPos, 10.0) ||
          this._anyRangerNear(player, partnerState, this.state.finalSignal.pos, 32.0) ||
          s1Left === 0
        ) {
          this._startMission27Sector2();
        }
        objectives = [
          { text: `Sector 1: Track trail to Mossy Ruins [${kSense}] (0/1)`, done: false },
          { text: 'Sector 2: Intercept Master Saboteur before final signal', done: false }
        ];
        waypoint = { pos: this.state.sectorRelayPos, label: 'Sector 1 Relay (Ruins)' };
      } else {
        const saboteur = this.bandits.bandits.find((b) => b.tag === 'saboteur');
        if (saboteur && saboteur.alive && saboteur.pos.distanceTo(this.state.finalSignal.pos) < 3.0) {
          this.state.saboteurReachedPyre = true;
        }
        const sabAlive = this.bandits.getAliveCount((b) => b.tag === 'saboteur');
        if (sabAlive === 0) {
          this._complete('Master Saboteur intercepted across both sectors — the final signal remains dark!');
          return { objectives: [], waypoint: null };
        }
        objectives = [
          { text: 'Sector 1: Trail tracked through Mossy Ruins', done: true },
          { text: `Sector 2: Intercept Master Saboteur (${sabAlive} remaining)`, done: false }
        ];
        waypoint = saboteur && saboteur.alive
          ? { pos: saboteur.pos, label: 'Master Saboteur' }
          : { pos: this.state.finalSignal.pos, label: 'Final Signal Pyre' };
      }
    } else if (m.id === 28) {
      const aliveList = this.bandits.getAliveBandits();
      const alive = aliveList.length;

      if (this.state.phase === 1) {
        if (alive === 0) {
          this._startMission28Phase2(player);
        } else {
          objectives = [
            { text: `Phase 1: Clear Outer Gate (${alive} raiders remaining)`, done: false },
            { text: 'Phase 2: Escort Royal Courier to Keep Steps', done: false },
            { text: 'Phase 3: Defeat Captain Thornwall', done: false }
          ];
          waypoint = { pos: aliveList[0].pos, label: aliveList[0].name };
        }
      }

      if (this.state.phase === 2) {
        if (this.villager) {
          const toP = new THREE.Vector3(player.pos.x - this.villager.pos.x, 0, player.pos.z - this.villager.pos.z);
          const dist = toP.length();
          if (dist > 16) {
            const safeV = this.world.findSafeSpawn(player.pos.x - 1.8, player.pos.z + 1.8, 0.7);
            this.villager.pos.set(safeV.x, getTerrainHeight(safeV.x, safeV.z), safeV.z);
            this.villager.model.root.position.copy(this.villager.pos);
          } else if (dist > 2.6) {
            toP.normalize();
            const spd = Math.min(5.8, dist * 1.55);
            this.villager.pos.x += toP.x * spd * dt;
            this.villager.pos.z += toP.z * spd * dt;
            this.world.resolveCollisions(this.villager.pos, 0.44, this.villager.pos.y, false);
            this.villager.pos.y = getTerrainHeight(this.villager.pos.x, this.villager.pos.z);
            this.villager.model.root.position.copy(this.villager.pos);
            this.villager.model.root.rotation.y = Math.atan2(toP.x, toP.z);
            const sw = Math.sin(elapsed * 9) * 0.5;
            this.villager.model.leftLeg.rotation.x = sw;
            this.villager.model.rightLeg.rotation.x = -sw;
          }

          if (
            this.villager.pos.distanceTo(this.state.keepStepsPos) < 8.5 ||
            (this._anyRangerNear(player, partnerState, this.state.keepStepsPos, 7.2) && dist < 14)
          ) {
            this._startMission28Phase3(player);
          }
        }
        if (this.state.phase === 2) {
          objectives = [
            { text: 'Phase 1: Outer Gate cleared', done: true },
            { text: 'Phase 2: Escort Royal Courier to Keep Steps', done: false },
            { text: 'Phase 3: Defeat Captain Thornwall', done: false }
          ];
          waypoint = { pos: this.state.keepStepsPos, label: 'Keep Steps (Courier)' };
        }
      }

      if (this.state.phase === 3) {
        const p3Alive = this.bandits.getAliveBandits();
        const boss = this.bandits.bandits.find((b) => b.isBoss);
        if (p3Alive.length === 0) {
          this._complete('Crown of Redmont secured! Captain Thornwall is defeated and your Ranger campaign stands triumphant!');
          return { objectives: [], waypoint: null };
        }
        objectives = [
          { text: 'Phase 1: Outer Gate cleared', done: true },
          { text: 'Phase 2: Royal Courier escorted to Keep Steps', done: true },
          { text: `Phase 3: Defeat Captain Thornwall & guard (${p3Alive.length} remaining)`, done: false }
        ];
        waypoint = boss && boss.alive ? { pos: boss.pos, label: boss.name } : { pos: p3Alive[0].pos, label: p3Alive[0].name };
      }
    } else if (m.id === 29) {
      // Generous auto-resupply failsafe during Final Episode so ammo never stalls completion
      if (player.arrows < 8) {
        player.arrows += 16;
        this.onFeed('Ranger Quiver Resupplied (+16 Arrows)', 'gold');
      }

      if (this.state.phase === 1) {
        // Also allow walk-up auto-ignition (< 3.2m) by either Ranger so lighting braziers is effortless!
        for (const b of this.state.signalBeacons) {
          if (!b.lit && this._anyRangerNear(player, partnerState, b.pos, 3.2)) {
            b.ignite(false);
          }
        }
        const unlit = this.state.signalBeacons.filter((b) => !b.lit);
        const lit = 3 - unlit.length;
        if (unlit.length === 0) {
          this._startMission29Phase2(player, false);
        } else {
          objectives = [
            { text: `Phase 1: Light Oakleaf Braziers (${lit}/3 · ${unlit.length} left — [${kUse}] or Bow)`, done: false },
            { text: 'Phase 2: Defeat the Remnant Champion (Checkpoint)', done: false }
          ];
          waypoint = { pos: unlit[0].pos, label: unlit[0].label };
          return {
            objectives,
            waypoint,
            remainingTargets: unlit.length <= 2 ? unlit.map((b) => ({ pos: b.pos, label: b.label })) : []
          };
        }
      }

      if (this.state.phase === 2) {
        const p2Alive = this.bandits.getAliveBandits();
        const boss = p2Alive.find((b) => b.isBoss);

        // Pull any far-wandering Phase 2 enemy back into courtyard sightlines after 6s
        for (const b of p2Alive) {
          if (b.pos.distanceTo(player.pos) > 42) {
            b.farTime = (b.farTime || 0) + dt;
            if (b.farTime > 6.0) {
              b.farTime = 0;
              const pulled = this.world.findSafeSpawn(player.pos.x + 12, player.pos.z - 12, 0.9);
              b.pos.set(pulled.x, getTerrainHeight(pulled.x, pulled.z), pulled.z);
            }
          } else {
            b.farTime = 0;
          }
        }

        // Defeating the Remnant Champion (or clearing all Phase 2 targets) cleanly completes the trial and opens the Certificate!
        if (!boss || p2Alive.length === 0) {
          for (const rem of p2Alive) {
            rem.alive = false;
            rem.hp = 0;
            rem.state = 'DEAD';
            rem.model.setStatusIcon(null);
          }
          this._complete(
            'The Silver Oakleaf Trial is complete! You have earned your official King’s Ranger Completion Certificate!'
          );
          return { objectives: [], waypoint: null };
        }
        objectives = [
          { text: 'Phase 1: All 3 Oakleaf Braziers lit (Checkpoint ✓)', done: true },
          { text: `Phase 2: Defeat Remnant Champion (${Math.ceil(boss.hp)} HP · ${p2Alive.length} target(s) left)`, done: false }
        ];
        waypoint = { pos: boss.pos, label: boss.name };
        return {
          objectives,
          waypoint,
          remainingTargets: p2Alive.slice(0, 2).map((b) => ({ pos: b.pos, label: b.name }))
        };
      }
    }

    // Universal mission objective & marker guardrail: active missions never render empty objectives or drop markers
    if (!this.state.finished) {
      if (objectives.length === 0) {
        objectives = [{ text: `Complete ${m.title}`, done: false }];
      }
      if (!waypoint) {
        const fallbackEnemy = this.bandits.getAliveBandits()[0];
        waypoint = fallbackEnemy
          ? { pos: fallbackEnemy.pos, label: fallbackEnemy.name }
          : { pos: new THREE.Vector3(LANDMARKS.camp.x, getTerrainHeight(LANDMARKS.camp.x, LANDMARKS.camp.z), LANDMARKS.camp.z), label: m.title };
      }
    }

    return {
      objectives,
      waypoint,
      remainingTargets: this.getRemainingHighlights()
    };
  }
}
