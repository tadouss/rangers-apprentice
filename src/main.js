import * as THREE from 'three';
import { createTextures } from './textures.js';
import { SoundEngine } from './audio.js';
import { createWillModel } from './models.js';
import { ForestWorld, getTerrainHeight, LANDMARKS, MAP_CATALOG, normalizeMapId } from './world.js';
import { TugHorse } from './horse.js';
import { BanditManager } from './ai.js';
import { WeaponSystem } from './weapons.js';
import { CampaignManager, MISSIONS, MAIN_CAMPAIGN_COUNT, FINAL_EPISODE_INDEX } from './missions.js';
import { CoopManager, generateRoomCode } from './coop.js';
import { ControlsManager, CONTROL_GROUPS, formatKeyCode } from './controls.js';
import {
  CERTIFICATE_VARIANTS,
  VARIANT_ORDER,
  evaluateUnlockedVariants,
  pickDefaultVariant,
  getVariantMeta,
  renderCertificateCanvas,
  downloadCertificatePng,
  buildCertificateSummaryText,
  formatPlayersDisplay
} from './certificate.js';
import { BadgeManager, BADGE_CATALOG } from './badges.js';
import { ShopManager, SHOP_ITEMS, DAILY_STIPEND_AMOUNT } from './shop.js';

// --- DOM References ---
const container = document.getElementById('game-container');
const hud = document.getElementById('hud');

const mainMenuScreen = document.getElementById('main-menu-screen');
const mainPlayerNameInput = document.getElementById('main-player-name-input');
const coopPlayerNameInput = document.getElementById('coop-player-name-input');
const settingsPlayerNameInput = document.getElementById('settings-player-name-input');
const playerNamePill = document.getElementById('player-name-pill');
const btnSingleplayer = document.getElementById('btn-singleplayer');
const btnMultiplayer = document.getElementById('btn-multiplayer');
const btnMainMaps = document.getElementById('btn-main-maps');
const btnMainShop = document.getElementById('btn-main-shop');
const mainCoinPill = document.getElementById('main-coin-pill');
const btnMainBadges = document.getElementById('btn-main-badges');
const btnMainControls = document.getElementById('btn-main-controls');
const campaignShopBtn = document.getElementById('campaign-shop-btn');
const campaignBadgesBtn = document.getElementById('campaign-badges-btn');

const mapScreen = document.getElementById('map-screen');
const mapScreenSubtitle = document.getElementById('map-screen-subtitle');
const mapBackBtn = document.getElementById('map-back-btn');
const mapGridEl = document.getElementById('map-grid');
const mapOverrideToggle = document.getElementById('map-override-toggle');
const mapLaunchNowBtn = document.getElementById('map-launch-now-btn');
const mapContinueBtn = document.getElementById('map-continue-btn');
const coopSelectedMapEl = document.getElementById('coop-selected-map');
const coopChooseMapBtn = document.getElementById('coop-choose-map-btn');
const campaignMapSelectBtn = document.getElementById('campaign-map-select-btn');
const mapBadgeEl = document.getElementById('map-badge');

const controlsScreen = document.getElementById('controls-screen');
const controlsCloseBtn = document.getElementById('controls-close-btn');
const tabBtnControls = document.getElementById('tab-btn-controls');
const tabBtnAudio = document.getElementById('tab-btn-audio');
const tabBtnDisplay = document.getElementById('tab-btn-display');
const tabPanelControls = document.getElementById('tab-panel-controls');
const tabPanelAudio = document.getElementById('tab-panel-audio');
const tabPanelDisplay = document.getElementById('tab-panel-display');
const touchModeBtns = Array.from(document.querySelectorAll('[data-touch-mode]'));
const qualityBtns = Array.from(document.querySelectorAll('[data-quality]'));
const keybindGroupsEl = document.getElementById('keybind-groups');
const keybindWarningEl = document.getElementById('keybind-warning');
const btnControlsReset = document.getElementById('btn-controls-reset');
const controlsHintEl = document.getElementById('controls-hint');
const audioMuteToggle = document.getElementById('audio-mute-toggle');
const audioMuteLabel = document.getElementById('audio-mute-label');
const sliderMaster = document.getElementById('slider-master');
const sliderSfx = document.getElementById('slider-sfx');
const sliderAmbient = document.getElementById('slider-ambient');
const sliderUi = document.getElementById('slider-ui');
const valMaster = document.getElementById('val-master');
const valSfx = document.getElementById('val-sfx');
const valAmbient = document.getElementById('val-ambient');
const valUi = document.getElementById('val-ui');
const btnTestSfx = document.getElementById('btn-test-sfx');
const btnTestUi = document.getElementById('btn-test-ui');
const btnAudioReset = document.getElementById('btn-audio-reset');

const coopScreen = document.getElementById('coop-screen');
const coopBackBtn = document.getElementById('coop-back-btn');
const hostRoomCodeEl = document.getElementById('host-room-code');
const hostShareUrlEl = document.getElementById('host-share-url');
const copyShareBtn = document.getElementById('copy-share-btn');
const rosterP1El = document.getElementById('roster-p1');
const rosterP2El = document.getElementById('roster-p2');
const hostCreateBtn = document.getElementById('host-create-btn');
const hostDeployBtn = document.getElementById('host-deploy-btn');
const joinHostInput = document.getElementById('join-host-input');
const joinCodeInput = document.getElementById('join-code-input');
const joinRoomBtn = document.getElementById('join-room-btn');
const coopStatusEl = document.getElementById('coop-status');

const overlayScreen = document.getElementById('overlay-screen');
const campaignModeSubtitle = document.getElementById('campaign-mode-subtitle');
const campaignMainMenuBtn = document.getElementById('campaign-main-menu-btn');
const startBtn = document.getElementById('start-btn');
const unlockAllBtn = document.getElementById('unlock-all-btn');

const pauseScreen = document.getElementById('pause-screen');
const pauseModeKicker = document.getElementById('pause-mode-kicker');
const pauseMissionTitle = document.getElementById('pause-mission-title');
const pauseResumeBtn = document.getElementById('pause-resume-btn');
const pauseUnstuckBtn = document.getElementById('pause-unstuck-btn');
const pauseControlsBtn = document.getElementById('pause-controls-btn');
const pauseRestartBtn = document.getElementById('pause-restart-btn');
const pauseMissionsBtn = document.getElementById('pause-missions-btn');
const pauseMainMenuBtn = document.getElementById('pause-main-menu-btn');
const pauseFinalEpBtn = document.getElementById('pause-final-ep-btn');
const pauseSkipBtn = document.getElementById('pause-skip-btn');

const endScreen = document.getElementById('end-screen');
const endCertificateBtn = document.getElementById('end-certificate-btn');
const nextMissionBtn = document.getElementById('next-mission-btn');
const restartBtn = document.getElementById('restart-btn');
const endShopBtn = document.getElementById('end-shop-btn');
const campaignBtn = document.getElementById('campaign-btn');
const endMainMenuBtn = document.getElementById('end-main-menu-btn');

const shopScreen = document.getElementById('shop-screen');
const shopBalancePill = document.getElementById('shop-balance-pill');
const shopBackBtn = document.getElementById('shop-back-btn');
const shopStipendBtn = document.getElementById('shop-stipend-btn');
const shopLoadoutSummary = document.getElementById('shop-loadout-summary');
const shopStatusEl = document.getElementById('shop-status');
const shopGridEl = document.getElementById('shop-grid');

const certificateScreen = document.getElementById('certificate-screen');
const certSubtitleKicker = document.getElementById('cert-subtitle-kicker');
const certTitleHeading = document.getElementById('cert-title-heading');
const certVariantSwitcher = document.getElementById('cert-variant-switcher');
const certificateCanvas = document.getElementById('certificate-canvas');
const certCopyStatus = document.getElementById('cert-copy-status');
const certDownloadBtn = document.getElementById('cert-download-btn');
const certCopyBtn = document.getElementById('cert-copy-btn');
const certBadgesBtn = document.getElementById('cert-badges-btn');
const certMissionsBtn = document.getElementById('cert-missions-btn');
const certMenuBtn = document.getElementById('cert-menu-btn');

const badgesScreen = document.getElementById('badges-screen');
const badgesSummaryPill = document.getElementById('badges-summary-pill');
const badgesBackBtn = document.getElementById('badges-back-btn');
const badgesGridEl = document.getElementById('badges-grid');

const finalEpisodeStatusEl = document.getElementById('final-episode-status');
const btnFinalEpisodeToggle = document.getElementById('btn-final-episode-toggle');
const btnPlayFinalEpisode = document.getElementById('btn-play-final-episode');
const btnViewCertificate = document.getElementById('btn-view-certificate');

const missionGrid = document.getElementById('mission-grid');
const oakleafSummaryEl = document.getElementById('oakleaf-summary');
const briefCode = document.getElementById('brief-code');
const briefTitle = document.getElementById('brief-title');
const briefOakleafStatus = document.getElementById('brief-oakleaf-status');
const briefHalt = document.getElementById('brief-halt');
const briefDesc = document.getElementById('brief-desc');

const haltBriefingScreen = document.getElementById('halt-briefing-screen');
const haltKicker = document.getElementById('halt-kicker');
const haltTitle = document.getElementById('halt-title');
const haltSpeech = document.getElementById('halt-speech');
const haltBonusBox = document.getElementById('halt-bonus-box');
const haltBeginBtn = document.getElementById('halt-begin-btn');
const haltBackBtn = document.getElementById('halt-back-btn');

const trackerCode = document.getElementById('tracker-code');
const trackerTitle = document.getElementById('tracker-title');
const trackerList = document.getElementById('tracker-list');
const trackerBonusEl = document.getElementById('tracker-bonus');
const missionTimerEl = document.getElementById('mission-timer');
const coopHudPill = document.getElementById('coop-hud-pill');

const bossBarWrap = document.getElementById('boss-bar-wrap');
const bossNameEl = document.getElementById('boss-name');
const bossHpText = document.getElementById('boss-hp-text');
const bossFill = document.getElementById('boss-fill');

const waypointMarker = document.getElementById('waypoint-marker');
const wpLabelEl = document.getElementById('wp-label');
const wpDistEl = document.getElementById('wp-dist');
const targetMarkers = [
  document.getElementById('target-marker-1'),
  document.getElementById('target-marker-2')
];

const senseVignette = document.getElementById('sense-vignette');
const stealthVignette = document.getElementById('stealth-vignette');
const damageFlash = document.getElementById('damage-flash');

const eyeOutline = document.getElementById('eye-outline');
const eyeClipPath = document.getElementById('eye-clip-path');
const eyeIris = document.getElementById('eye-iris');
const eyeSlit = document.getElementById('eye-slit');
const unseenLeaf = document.getElementById('unseen-leaf');
const visibilityPctEl = document.getElementById('visibility-pct');
const visibilityBarFill = document.getElementById('visibility-bar-fill');
const stealthLabel = document.getElementById('stealth-label');
const coverLabelEl = document.getElementById('cover-label');

const timeBadge = document.getElementById('time-badge');
const banditCountEl = document.getElementById('bandit-count');
const hudCoinBadge = document.getElementById('hud-coin-badge');
const windArrowSvg = document.getElementById('wind-arrow-svg');
const windSpeedEl = document.getElementById('wind-speed');

const reticle = document.getElementById('reticle');
const windReticlePip = document.getElementById('wind-reticle-pip');
const staminaWheel = document.getElementById('stamina-wheel');
const stamArc = document.getElementById('stam-arc');
const hitmarker = document.getElementById('hitmarker');

const feedLog = document.getElementById('feed-log');
const watchdogBanner = document.getElementById('watchdog-banner');
const watchdogText = document.getElementById('watchdog-text');
const watchdogDismissBtn = document.getElementById('watchdog-dismiss-btn');
const interactPrompt = document.getElementById('interact-prompt');
const touchControlsEl = document.getElementById('touch-controls');
const touchLookZone = document.getElementById('touch-look-zone');
const touchJoyZone = document.getElementById('touch-joy-zone');
const touchJoyKnob = document.getElementById('touch-joy-knob');
const tbtnPause = document.getElementById('tbtn-pause');
const tbtnHood = document.getElementById('tbtn-hood');
const tbtnStealth = document.getElementById('tbtn-stealth');
const tbtnSense = document.getElementById('tbtn-sense');
const tbtnTug = document.getElementById('tbtn-tug');
const tbtnInteract = document.getElementById('tbtn-interact');
const tbtnJump = document.getElementById('tbtn-jump');
const tbtnKnife = document.getElementById('tbtn-knife');
const tbtnBow = document.getElementById('tbtn-bow');
const badgeStance = document.getElementById('badge-stance');
const badgeHood = document.getElementById('badge-hood');
const badgeSense = document.getElementById('badge-sense');
const badgeHorse = document.getElementById('badge-horse');
const badgeSupplies = document.getElementById('badge-supplies');

const healthFill = document.getElementById('health-fill');
const healthVal = document.getElementById('health-val');
const slotBow = document.getElementById('slot-bow');
const slotKnife = document.getElementById('slot-knife');
const arrowCountEl = document.getElementById('arrow-count');
const knifeCountEl = document.getElementById('knife-count');

const endKicker = document.getElementById('end-kicker');
const endTitle = document.getElementById('end-title');
const oakleafAwardEl = document.getElementById('oakleaf-award');
const coinRewardBannerEl = document.getElementById('coin-reward-banner');
const unlockBanner = document.getElementById('unlock-banner');
const endDesc = document.getElementById('end-desc');
const endStats = document.getElementById('end-stats');

// --- Core Three.js Setup (with graceful WebGL fallback) ---
let renderer;
try {
  renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
} catch (err) {
  mainMenuScreen.innerHTML = `
    <div class="overlay-card">
      <p class="subtitle">WEBGL REQUIRED</p>
      <h1>Unable to Start 3D Graphics</h1>
      <p class="story">Please enable hardware acceleration or open this game in a modern desktop browser (Chrome, Edge, Firefox, or Safari).</p>
    </div>`;
  throw err;
}
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.06;
container.appendChild(renderer.domElement);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.15, 280);

const textures = createTextures();
const sound = new SoundEngine();
const controls = new ControlsManager();
const badges = new BadgeManager();
const shop = new ShopManager();
const world = new ForestWorld(scene, textures);
const will = createWillModel(textures);
scene.add(will.root);

const tug = new TugHorse(scene, textures, sound);

// --- Game State ---
// MAIN_MENU | COOP_LOBBY | CAMPAIGN_MAP | PLAYING | PAUSED | ENDED
let gameState = 'MAIN_MENU';
let controlsReturnState = 'MAIN_MENU';
let mapReturnState = 'MAIN_MENU';
let badgesReturnState = 'MAIN_MENU';
let shopReturnState = 'MAIN_MENU';
let selectedMapId = 'forest';
let overrideMissionMap = false;
let listeningAction = null;
let selectedMissionIndex = 0;
let elapsed = 0;
let missionTime = 0;
let footstepTimer = 0;
let snowTrackTimer = 0;
let lastTrackerHtml = '';
let animFrameId = null;
let pausedRenderedOnce = false;
let draftHostCode = generateRoomCode();
let lastSyncedMissionInfo = { objectives: [], waypoint: null };
let latestBanditSnapshot = null;

// --- Player Profile Name (persisted in localStorage & synced in Co-op) ---
const PLAYER_NAME_STORAGE_KEY = 'rangers_apprentice_player_name_v1';
function loadPlayerName() {
  try {
    const raw = localStorage.getItem(PLAYER_NAME_STORAGE_KEY);
    const clean = String(raw || '').trim().slice(0, 20);
    if (clean) return clean;
  } catch (_) {}
  return 'Will';
}
let localPlayerName = loadPlayerName();
let activeCertificateData = null;
let activeCertificateVariant = 'standard';

function setLocalPlayerName(rawName, sourceEl = null) {
  const trimmed = String(rawName || '').trim().slice(0, 20);
  localPlayerName = trimmed || 'Will';
  try {
    localStorage.setItem(PLAYER_NAME_STORAGE_KEY, localPlayerName);
  } catch (_) {}
  for (const inp of [mainPlayerNameInput, coopPlayerNameInput, settingsPlayerNameInput]) {
    if (inp && inp !== sourceEl) inp.value = localPlayerName;
  }
  if (playerNamePill) playerNamePill.textContent = `Ranger: ${localPlayerName}`;
  if (typeof coop !== 'undefined' && coop) {
    coop.setLocalName(localPlayerName);
  }
  updateLobbyRosterNames();
}

function updateLobbyRosterNames() {
  if (rosterP1El) {
    rosterP1El.textContent = `● Player 1: ${localPlayerName} (Host)`;
  }
  if (rosterP2El && typeof coop !== 'undefined' && coop) {
    rosterP2El.textContent = coop.peerConnected
      ? `● Player 2: ${coop.getPartnerName()} (Connected!)`
      : '○ Player 2: Waiting for partner to join...';
    rosterP2El.className = coop.peerConnected ? 'roster-item ready' : 'roster-item waiting';
  }
}

// --- Display / Quality / Touch Settings & Watchdog State ---
const DISPLAY_STORAGE_KEY = 'rangers_apprentice_display_v1';
const isLikelyTouchDevice = () =>
  window.matchMedia('(pointer: coarse)').matches ||
  'ontouchstart' in window ||
  (navigator.maxTouchPoints || 0) > 0 ||
  window.innerWidth <= 900;

function loadDisplaySettings() {
  const defaults = {
    touchMode: 'auto',
    quality: window.matchMedia('(pointer: coarse)').matches || window.innerWidth <= 768 ? 'low' : 'high'
  };
  try {
    const raw = localStorage.getItem(DISPLAY_STORAGE_KEY);
    if (raw) {
      const p = JSON.parse(raw);
      if (['auto', 'on', 'off'].includes(p.touchMode)) defaults.touchMode = p.touchMode;
      if (['low', 'medium', 'high'].includes(p.quality)) defaults.quality = p.quality;
    }
  } catch (_) {}
  return defaults;
}

const displaySettings = loadDisplaySettings();
function saveDisplaySettings() {
  try {
    localStorage.setItem(DISPLAY_STORAGE_KEY, JSON.stringify(displaySettings));
  } catch (_) {}
}

let mapWatchdogTimer = null;
let mapLoadToken = 0;
let awaitingFirstMissionFrame = false;

const touchInput = {
  moveX: 0,
  moveY: 0,
  sprint: false,
  joyPointerId: null,
  joyCenterX: 0,
  joyCenterY: 0,
  lookPointerId: null,
  lookLastX: 0,
  lookLastY: 0,
  bowPointerId: null
};

const stats = {
  stealthHits: 0,
  headshots: 0,
  banditsDown: 0,
  knivesRetrieved: 0,
  shotsFired: 0,
  shotsHit: 0
};

const player = {
  pos: new THREE.Vector3(),
  velY: 0,
  yaw: 2.29,
  speed: 0,
  airborne: false,
  crouched: false,
  hoodUp: true,
  mounted: false,
  hp: 100,
  maxHp: 100,
  alive: true,
  weapon: 'bow',
  arrows: 20,
  knives: 5,
  healingDraughts: 0,
  draughtsUsedThisRun: 0,
  staminaTonicActive: false,
  startArrowsWithShop: 20,
  startKnivesWithShop: 5,
  drawing: false,
  drawTime: 0,
  rightAiming: false,
  throwCooldown: 0,
  senseActive: false,
  inBush: false,
  sprinting: false,
  lastHitTime: -10
};

const stamina = {
  value: 100,
  max: 100,
  exhausted: false,
  regenDelay: 0,
  canUse() {
    return !this.exhausted && this.value > 2;
  },
  drain(amount) {
    this.value = Math.max(0, this.value - amount);
    this.regenDelay = 0.65;
    if (this.value <= 0.5) {
      this.exhausted = true;
    }
  },
  update(dt) {
    if (this.regenDelay > 0) {
      this.regenDelay -= dt;
    } else {
      this.value = Math.min(this.max, this.value + dt * 24);
      if (this.exhausted && this.value >= 28) {
        this.exhausted = false;
      }
    }
  }
};

const camState = {
  yaw: -0.85,
  pitch: 0.16,
  currentPos: new THREE.Vector3(),
  currentLook: new THREE.Vector3(),
  zoomBlend: 0,
  pointerLocked: false
};

const keys = {};

function pushFeed(text, style = '') {
  const item = document.createElement('div');
  item.className = `feed-item ${style}`;
  item.textContent = text;
  feedLog.appendChild(item);
  while (feedLog.children.length > 4) {
    feedLog.removeChild(feedLog.firstChild);
  }
  setTimeout(() => item.remove(), 2550);
}

let hitmarkerTimer = 0;
function showHitmarker(isCrit = false) {
  hitmarker.classList.add('show');
  hitmarker.classList.toggle('crit', isCrit);
  hitmarkerTimer = 0.22;
}

let damageFlashTimer = 0;
function onPlayerDamage(amount, attackerName) {
  if (!player.alive || gameState !== 'PLAYING') return;
  player.hp = Math.max(0, player.hp - amount);
  player.lastHitTime = elapsed;
  sound.playPlayerHit();
  damageFlash.style.opacity = '1';
  damageFlashTimer = 0.24;

  // Auto-consume a carried Healing Draught from the Ranger Shop when health drops below 45% (or lethal hit!)
  if (player.hp <= 45 && player.healingDraughts > 0) {
    player.healingDraughts--;
    player.draughtsUsedThisRun = (player.draughtsUsedThisRun || 0) + 1;
    player.hp = Math.min(player.maxHp, Math.max(1, player.hp) + 45);
    sound.playPickup();
    pushFeed(`Drank Healing Draught (+45 HP · ${player.healingDraughts} left)!`, 'gold');
  }

  if (player.hp <= 0) {
    player.alive = false;
    onMissionFail(
      campaign.activeMission,
      `You fell in combat against ${attackerName}. Use cloak stealth, brush cover, and Ranger precision to turn the tide.`
    );
  }
}

const bandits = new BanditManager(scene, world, sound, pushFeed, onPlayerDamage);
const weapons = new WeaponSystem(scene, world, bandits, textures, sound, {
  onHit({ isHeadshot, isStealth, killed, weapon, targetName }) {
    showHitmarker(isHeadshot || isStealth);
    stats.shotsHit++;
    if (isHeadshot) stats.headshots++;
    if (isStealth) stats.stealthHits++;
    if (killed) stats.banditsDown++;
    campaign.recordEnemyHit();

    const label = weapon === 'knife' ? 'SAXE KNIFE' : 'LONGBOW';
    let msg = '';
    if (isHeadshot && isStealth) {
      msg = `${label} · STEALTH HEADSHOT ×2.5${killed ? ` — ${targetName} Down!` : ''}`;
    } else if (isHeadshot) {
      msg = `HEADSHOT ×2.5${killed ? ` — ${targetName} Down!` : ''}`;
    } else if (isStealth) {
      msg = `UNSEEN STRIKE ×1.75${killed ? ` — ${targetName} Neutralized!` : ''}`;
    } else if (killed) {
      msg = `${targetName} Neutralized`;
    }
    if (msg) pushFeed(msg, isHeadshot || isStealth ? 'gold' : '');

    if (coop.isHost()) {
      coop.send({ type: 'coop_hit', isCrit: isHeadshot || isStealth, msg });
    }
  },
  onFeed: pushFeed,
  onKnifeRetrieved() {
    player.knives++;
    stats.knivesRetrieved++;
    pushFeed('Saxe Knife Retrieved (+1)', 'sense');
  }
});

// --- Screen Transitions ---
function hideAllOverlays() {
  mainMenuScreen.classList.add('hidden');
  mapScreen.classList.add('hidden');
  coopScreen.classList.add('hidden');
  overlayScreen.classList.add('hidden');
  haltBriefingScreen.classList.add('hidden');
  pauseScreen.classList.add('hidden');
  controlsScreen.classList.add('hidden');
  endScreen.classList.add('hidden');
  if (certificateScreen) certificateScreen.classList.add('hidden');
  if (badgesScreen) badgesScreen.classList.add('hidden');
  if (shopScreen) shopScreen.classList.add('hidden');
}

function updateShopBalanceUI() {
  const coins = shop.getBalance();
  if (mainCoinPill) mainCoinPill.textContent = `🪙 ${coins} Marks`;
  if (hudCoinBadge) hudCoinBadge.textContent = `🪙 ${coins} Marks`;
  if (shopBalancePill) shopBalancePill.textContent = `🪙 ${coins} Ranger Marks`;
  if (campaignShopBtn) campaignShopBtn.textContent = `Shop (🪙 ${coins})`;
}

function setShopStatus(msg, isError = false) {
  if (!shopStatusEl) return;
  if (!msg) {
    shopStatusEl.classList.add('hidden');
    shopStatusEl.textContent = '';
    shopStatusEl.classList.remove('error');
    return;
  }
  shopStatusEl.textContent = msg;
  shopStatusEl.classList.remove('hidden');
  shopStatusEl.classList.toggle('error', Boolean(isError));
}

function renderShopScreen() {
  updateShopBalanceUI();
  const coins = shop.getBalance();
  const inv = shop.getInventory();

  if (shopStipendBtn) {
    const canClaim = shop.canClaimDailyStipend();
    shopStipendBtn.disabled = !canClaim;
    shopStipendBtn.textContent = canClaim
      ? `Claim Daily Stipend (+${DAILY_STIPEND_AMOUNT} Marks)`
      : '✓ Daily Stipend Claimed Today';
  }

  if (shopLoadoutSummary) {
    const chips = [
      { label: `Quiver Lv.${inv.quiverLevel}/3 (+${inv.quiverLevel * 10} perm)`, active: inv.quiverLevel > 0 },
      { label: `Arrows Reserve: +${inv.bonusArrows}`, active: inv.bonusArrows > 0 },
      { label: `Knives Reserve: +${inv.bonusKnives}`, active: inv.bonusKnives > 0 },
      { label: `Healing Draughts: ${inv.healingDraughts}`, active: inv.healingDraughts > 0 },
      { label: `Stamina Tonics: ${inv.staminaTonics}`, active: inv.staminaTonics > 0 }
    ];
    shopLoadoutSummary.innerHTML =
      '<strong>Carried into Missions:</strong> ' +
      chips.map((c) => `<span class="shop-loadout-chip${c.active ? ' active' : ''}">${c.label}</span>`).join('');
  }

  if (!shopGridEl) return;
  shopGridEl.innerHTML = '';

  for (const item of SHOP_ITEMS) {
    const price = shop.getItemPrice(item);
    const atCap = shop.isItemAtCap(item);
    const canAfford = coins >= price;
    const ownedLabel = shop.getItemOwnedLabel(item);

    const card = document.createElement('div');
    card.className = `shop-item-card${atCap ? ' maxed' : ''}`;
    card.dataset.itemId = item.id;

    const btnLabel = atCap ? 'Maxed' : canAfford ? `Buy · 🪙 ${price}` : `Need 🪙 ${price}`;
    card.innerHTML = `
      <div class="shop-item-head">
        <div class="shop-item-icon">${item.icon}</div>
        <div class="shop-item-titles">
          <span class="shop-item-cat">${item.category}</span>
          <span class="shop-item-name">${item.title}</span>
          <span class="shop-item-sub">${item.subtitle}</span>
        </div>
      </div>
      <p class="shop-item-desc">${item.description}</p>
      <div class="shop-item-foot">
        <span class="shop-owned-tag">${ownedLabel}</span>
        <button type="button" class="shop-buy-btn"${atCap || !canAfford ? ' disabled' : ''}>${btnLabel}</button>
      </div>
    `;

    const buyBtn = card.querySelector('.shop-buy-btn');
    if (buyBtn) {
      buyBtn.addEventListener('click', () => {
        sound.init();
        const res = shop.purchaseItem(item.id);
        if (res.ok) {
          sound.playPickup();
          setShopStatus(res.message, false);
        } else {
          setShopStatus(res.message, true);
        }
        renderShopScreen();
      });
    }
    shopGridEl.appendChild(card);
  }
}

function openShopScreen(returnTo = 'MAIN_MENU') {
  shopReturnState = returnTo;
  setShopStatus('');
  hideAllOverlays();
  if (shopScreen) shopScreen.classList.remove('hidden');
  renderShopScreen();
}

function updateBadgeCountLabels() {
  const count = badges.getUnlockedCount();
  const total = BADGE_CATALOG.length;
  if (campaignBadgesBtn) campaignBadgesBtn.textContent = `Badges (${count}/${total})`;
  if (badgesSummaryPill) badgesSummaryPill.textContent = `${count} / ${total} Unlocked`;
}

function renderCertificateVariantSwitcher() {
  if (!certVariantSwitcher || !activeCertificateData) return;
  const unlockedSet = new Set([
    ...badges.getUnlockedVariants(),
    ...(Array.isArray(activeCertificateData.unlockedVariants) ? activeCertificateData.unlockedVariants : ['standard'])
  ]);
  unlockedSet.add('standard');

  if (!unlockedSet.has(activeCertificateVariant)) {
    activeCertificateVariant = 'standard';
  }
  activeCertificateData.selectedVariant = activeCertificateVariant;

  const meta = getVariantMeta(activeCertificateVariant);
  if (certSubtitleKicker) certSubtitleKicker.textContent = `${meta.shortTag.toUpperCase()} SEAL · CORPS OF KING'S RANGERS`;
  if (certTitleHeading) certTitleHeading.textContent = meta.title;

  certVariantSwitcher.innerHTML = '';
  for (const vid of VARIANT_ORDER) {
    const v = CERTIFICATE_VARIANTS[vid];
    const isUnlocked = unlockedSet.has(vid);
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `cert-var-btn${vid === activeCertificateVariant ? ' active' : ''}${!isUnlocked ? ' locked' : ''}`;
    btn.disabled = !isUnlocked;
    btn.textContent = isUnlocked ? v.label : `🔒 ${v.label}`;
    btn.title = isUnlocked
      ? `Preview ${v.label} certificate style`
      : `Locked — ${BADGE_CATALOG.find((b) => b.variantId === vid)?.criteria || 'Complete special trial criteria'}`;
    if (isUnlocked) {
      btn.addEventListener('click', () => {
        activeCertificateVariant = vid;
        renderCertificateVariantSwitcher();
        renderCertificateCanvas(certificateCanvas, activeCertificateData, activeCertificateVariant);
        if (certCopyStatus) certCopyStatus.classList.add('hidden');
      });
    }
    certVariantSwitcher.appendChild(btn);
  }
}

function showCertificateScreen(certData, preferredVariant = null) {
  if (!certificateScreen || !certData) return;
  activeCertificateData = certData;
  const unlocked = evaluateUnlockedVariants(certData, [
    ...badges.getUnlockedVariants(),
    ...(Array.isArray(certData.unlockedVariants) ? certData.unlockedVariants : [])
  ]);
  activeCertificateData.unlockedVariants = unlocked;
  activeCertificateVariant =
    preferredVariant && unlocked.includes(preferredVariant)
      ? preferredVariant
      : certData.selectedVariant && unlocked.includes(certData.selectedVariant)
      ? certData.selectedVariant
      : pickDefaultVariant(certData, unlocked);

  clearMapWatchdog();
  clearAllInputState();
  gameState = 'ENDED';
  syncTouchControlsVisibility();
  document.exitPointerLock?.();
  hud.classList.add('hidden');
  hideAllOverlays();
  certificateScreen.classList.remove('hidden');
  if (certCopyStatus) certCopyStatus.classList.add('hidden');
  renderCertificateVariantSwitcher();
  renderCertificateCanvas(certificateCanvas, activeCertificateData, activeCertificateVariant);
}

function renderBadgesGallery() {
  if (!badgesGridEl) return;
  updateBadgeCountLabels();
  badgesGridEl.innerHTML = '';

  for (const b of BADGE_CATALOG) {
    const unlocked = badges.isUnlocked(b.id);
    const dateStr = badges.getUnlockDate(b.id);
    const card = document.createElement('div');
    card.className = `badge-card${unlocked ? ' unlocked' : ' locked'}`;

    const canPreviewCert = Boolean(unlocked && b.variantId && campaign.lastCertificate);
    card.innerHTML = `
      <div class="badge-card-head">
        <div class="badge-icon">${unlocked ? b.icon : '🔒'}</div>
        <div class="badge-title-col">
          <span class="badge-cat">${b.category}</span>
          <span class="badge-title">${b.title}</span>
        </div>
      </div>
      <p class="badge-criteria">${b.criteria}</p>
      <div class="badge-foot">
        ${
          unlocked
            ? `<span class="badge-date">✓ Unlocked ${dateStr || 'Earned'}</span>`
            : `<span class="badge-locked-tag">Locked</span>`
        }
        ${canPreviewCert ? `<button type="button" class="badge-open-cert-btn" data-cert-variant="${b.variantId}">Preview Seal →</button>` : ''}
      </div>
    `;

    const certBtn = card.querySelector('.badge-open-cert-btn');
    if (certBtn) {
      certBtn.addEventListener('click', () => {
        showCertificateScreen(campaign.lastCertificate, b.variantId);
      });
    }
    badgesGridEl.appendChild(card);
  }
}

function openBadgesGallery(returnTo) {
  badgesReturnState = returnTo;
  badges.reconcileFromCampaign(campaign, MISSIONS);
  hideAllOverlays();
  if (badgesScreen) badgesScreen.classList.remove('hidden');
  renderBadgesGallery();
}

function getMapMeta(id) {
  const canon = normalizeMapId(id);
  return MAP_CATALOG.find((m) => m.id === canon) || MAP_CATALOG[0];
}

function showWatchdogNotice(msg) {
  if (!watchdogBanner || !watchdogText) return;
  watchdogText.textContent = msg;
  watchdogBanner.classList.remove('hidden');
}

function hideWatchdogNotice() {
  if (watchdogBanner) watchdogBanner.classList.add('hidden');
}

function clearMapWatchdog() {
  if (mapWatchdogTimer !== null) {
    clearTimeout(mapWatchdogTimer);
    mapWatchdogTimer = null;
  }
  awaitingFirstMissionFrame = false;
}

function performSafeTeleport(reasonMsg = '') {
  if (!world.terrainMesh) {
    world.loadMap('forest');
  }
  const missionStart = campaign.activeMission?.startPos || { x: -24, z: 24 };
  const baseX = Number.isFinite(player.pos.x) && Math.hypot(player.pos.x, player.pos.z) < 76 ? player.pos.x : missionStart.x;
  const baseZ = Number.isFinite(player.pos.z) && Math.hypot(player.pos.x, player.pos.z) < 76 ? player.pos.z : missionStart.z;

  const safeP = world.findSafeSpawn(baseX, baseZ, 0.9);
  const py = getTerrainHeight(safeP.x, safeP.z);
  player.pos.set(safeP.x, py, safeP.z);
  player.velY = 0;
  player.airborne = false;
  player.speed = 0;

  const safeT = player.mounted ? safeP : world.findSafeSpawn(safeP.x + 2.4, safeP.z + 2.0, 1.0);
  const ty = getTerrainHeight(safeT.x, safeT.z);
  tug.pos.set(safeT.x, ty, safeT.z);
  tug.velY = 0;
  tug.airborne = false;
  tug.speed = 0;
  tug.model.root.position.copy(tug.pos);

  will.root.position.copy(player.pos);
  const camX = player.pos.x + Math.sin(camState.yaw) * 4.8;
  const camZ = player.pos.z + Math.cos(camState.yaw) * 4.8;
  camState.currentPos.set(camX, getTerrainHeight(camX, camZ) + 2.4, camZ);
  camState.currentLook.copy(player.pos).add(new THREE.Vector3(0, 1.6, 0));
  camera.position.copy(camState.currentPos);
  camera.lookAt(camState.currentLook);

  clearAllInputState();
  pushFeed(reasonMsg || 'Safe Teleport: Will & Tug moved to nearest clear ground!', 'sense');
}

function triggerWatchdogFallback(errorLabel = '') {
  clearMapWatchdog();
  try {
    if (!world.terrainMesh) {
      world.loadMap('forest');
      mapBadgeEl.textContent = getMapMeta(world.mapId).name;
    }
    performSafeTeleport('Watchdog recovered Will & Tug to safe ground.');
    hideAllOverlays();
    hud.classList.remove('hidden');
    gameState = 'PLAYING';
    syncTouchControlsVisibility();
    renderer.render(scene, camera);
  } catch (_) {}
  showWatchdogNotice(
    errorLabel ||
      'Map load watchdog triggered after 3s — recovered to a safe walkable spawn so input stays responsive.'
  );
}

function armMapWatchdog() {
  clearMapWatchdog();
  const token = ++mapLoadToken;
  awaitingFirstMissionFrame = true;
  mapWatchdogTimer = setTimeout(() => {
    if (token === mapLoadToken && awaitingFirstMissionFrame) {
      triggerWatchdogFallback(
        'Map load took over 3 seconds — fell back to a safe spawn point with active controls.'
      );
    }
  }, 3000);
}

function applyQualitySettings(level) {
  const valid = ['low', 'medium', 'high'].includes(level) ? level : 'high';
  displaySettings.quality = valid;
  saveDisplaySettings();

  const maxDpr = valid === 'low' ? 1.0 : valid === 'medium' ? 1.5 : 2.0;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxDpr));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.shadowMap.enabled = valid !== 'low';
  world.setQualityMode(valid);

  for (const btn of qualityBtns) {
    btn.classList.toggle('active', btn.dataset.quality === valid);
  }
}

function isTouchControlsEnabled() {
  if (displaySettings.touchMode === 'on') return true;
  if (displaySettings.touchMode === 'off') return false;
  return isLikelyTouchDevice();
}

function syncTouchControlsVisibility() {
  const enabled = isTouchControlsEnabled();
  const showNow = enabled && gameState === 'PLAYING';
  document.body.classList.toggle('touch-active', enabled);
  if (touchControlsEl) {
    touchControlsEl.classList.toggle('hidden', !showNow);
  }
  for (const btn of touchModeBtns) {
    btn.classList.toggle('active', btn.dataset.touchMode === displaySettings.touchMode);
  }
}

function resetTouchInput() {
  touchInput.moveX = 0;
  touchInput.moveY = 0;
  touchInput.sprint = false;
  touchInput.joyPointerId = null;
  touchInput.lookPointerId = null;
  touchInput.bowPointerId = null;
  if (touchJoyKnob) touchJoyKnob.style.transform = 'translate(0px, 0px)';
  if (tbtnBow) tbtnBow.classList.remove('active');
}

function updateCoopMapLabel() {
  const m = getMapMeta(selectedMapId);
  coopSelectedMapEl.textContent = overrideMissionMap
    ? `Map Override: ${m.name}`
    : `Map: Story Default (${m.name} preview)`;
}

function renderMapSelector() {
  mapGridEl.innerHTML = '';
  mapOverrideToggle.checked = overrideMissionMap;

  for (const m of MAP_CATALOG) {
    const card = document.createElement('div');
    card.className = `map-card${m.id === selectedMapId ? ' selected' : ''}`;
    card.dataset.mapId = m.id;
    const recPills = m.recommendedMissions
      .map((num) => `<button type="button" class="map-rec-pill" data-rec-mission="${num}">Mission ${num}</button>`)
      .join('');

    card.innerHTML = `
      <div class="map-card-head">
        <span class="map-card-name">${m.name}</span>
        <span class="map-card-sub" style="color:${m.accent}">${m.subtitle}</span>
      </div>
      <div class="map-card-desc">${m.description}</div>
      <div class="map-rec-row">Jump in: ${recPills}</div>
    `;

    card.addEventListener('click', (e) => {
      const pill = e.target.closest?.('[data-rec-mission]');
      selectedMapId = m.id;
      if (world.mapId !== selectedMapId) {
        try {
          world.loadMap(selectedMapId);
        } catch (_) {
          world.loadMap('forest');
        }
      }
      if (pill && mapReturnState !== 'COOP_LOBBY') {
        const mNum = Number(pill.dataset.recMission);
        if (mNum >= 1 && mNum <= MISSIONS.length) {
          launchMission(mNum - 1, false, selectedMapId);
          return;
        }
      }
      renderMapSelector();
      updateCoopMapLabel();
    });
    mapGridEl.appendChild(card);
  }
}

function openMapSelector(returnTo) {
  mapReturnState = returnTo;
  mapScreenSubtitle.textContent =
    returnTo === 'COOP_LOBBY'
      ? 'CO-OP HOST MAP SELECTION · 5 PLAYABLE REGIONS'
      : 'CHOOSE ENVIRONMENT · 5 PLAYABLE REGIONS';
  mapContinueBtn.textContent =
    returnTo === 'COOP_LOBBY' ? 'Confirm Map for Co-op →' : 'View Missions on Map →';
  if (mapLaunchNowBtn) {
    mapLaunchNowBtn.classList.toggle('hidden', returnTo === 'COOP_LOBBY');
  }
  hideAllOverlays();
  mapScreen.classList.remove('hidden');
  renderMapSelector();
}

function showHaltBriefing(index) {
  selectedMissionIndex = index;
  const m = MISSIONS[index] || MISSIONS[0];
  const activeMapMeta = getMapMeta(overrideMissionMap ? selectedMapId : m.mapId);
  gameState = 'BRIEFING';
  document.exitPointerLock?.();
  hud.classList.add('hidden');
  hideAllOverlays();
  haltBriefingScreen.classList.remove('hidden');

  const weatherTag = m.weather && m.weather !== 'clear' ? ` · ${m.weather.toUpperCase()}` : '';
  haltKicker.textContent = `HALT — ${activeMapMeta.name.toUpperCase()} · ${m.code.toUpperCase()}${weatherTag}`;
  haltTitle.textContent = m.title;
  haltSpeech.textContent = m.haltBriefing;
  haltBonusBox.textContent = `✦ Golden Oakleaf Bonus: ${m.bonusLabel}`;
  haltBeginBtn.textContent = coop.isHost() ? `Begin Co-op ${m.code}` : `Begin ${m.code}`;
}

function syncAudioControlsUI() {
  const s = sound.getSettings();
  audioMuteToggle.checked = s.muted;
  audioMuteLabel.textContent = s.muted ? 'Muted' : 'Sound On';
  audioMuteToggle.parentElement.classList.toggle('muted', s.muted);

  sliderMaster.value = String(Math.round(s.master * 100));
  sliderSfx.value = String(Math.round(s.sfx * 100));
  sliderAmbient.value = String(Math.round(s.ambient * 100));
  sliderUi.value = String(Math.round(s.ui * 100));

  valMaster.textContent = `${sliderMaster.value}%`;
  valSfx.textContent = `${sliderSfx.value}%`;
  valAmbient.textContent = `${sliderAmbient.value}%`;
  valUi.textContent = `${sliderUi.value}%`;
}

function setSettingsTab(tab) {
  const isAudio = tab === 'audio';
  const isDisplay = tab === 'display';
  const isControls = !isAudio && !isDisplay;
  tabBtnControls.classList.toggle('active', isControls);
  tabBtnAudio.classList.toggle('active', isAudio);
  if (tabBtnDisplay) tabBtnDisplay.classList.toggle('active', isDisplay);
  tabPanelControls.classList.toggle('hidden', !isControls);
  tabPanelAudio.classList.toggle('hidden', !isAudio);
  if (tabPanelDisplay) tabPanelDisplay.classList.toggle('hidden', !isDisplay);
}

function refreshDynamicKeyHints() {
  // Update bottom controls bar and weapon slot key badges dynamically from active bindings!
  const kMove = controls.getMoveClusterLabel();
  const kSprint = controls.getLabel('sprint');
  const kJump = controls.getLabel('jump');
  const kCrouch = controls.getLabel('crouch', true);
  const kHood = controls.getLabel('toggleHood');
  const kKnife = controls.getLabel('throwKnife', true);
  const kSense = controls.getLabel('rangerSense');
  const kWhistle = controls.getLabel('whistleTug');
  const kMount = controls.getLabel('mountTug');
  const kInteract = controls.getLabel('interact');
  const kPebble = controls.getLabel('throwPebble');

  controlsHintEl.innerHTML = [
    `[${kMove}] Move`,
    `[${kSprint}] Sprint/Gallop`,
    `[${kCrouch}] Crouch`,
    `[${kHood}] Hood`,
    `[LMB Hold] Bow`,
    `[${kKnife}] Saxe Knife`,
    `[${kPebble}] Pebble`,
    `[${kSense}] Sense`,
    `[${kWhistle}] Whistle Tug`,
    `[${kMount}/${kJump}] Mount & Jump`,
    `[${kInteract}] Interact`,
    `[Esc] Pause`
  ]
    .map((s) => `<span>${s}</span>`)
    .join('');

  const bowKeyBadge = slotBow.querySelector('.slot-key');
  const knifeKeyBadge = slotKnife.querySelector('.slot-key');
  if (bowKeyBadge) bowKeyBadge.textContent = controls.getLabel('equipBow');
  if (knifeKeyBadge) knifeKeyBadge.textContent = controls.getLabel('equipKnife');
}

function renderKeybindMenu(extraWarning = '') {
  const dupSet = controls.getAllDuplicateActions();
  keybindGroupsEl.innerHTML = '';

  for (const grp of CONTROL_GROUPS) {
    const box = document.createElement('div');
    box.className = 'kb-group';
    const title = document.createElement('div');
    title.className = 'kb-group-title';
    title.textContent = grp.title;
    box.appendChild(title);

    for (const item of grp.items) {
      const row = document.createElement('div');
      const isConflict = dupSet.has(item.action);
      row.className = `kb-row${isConflict ? ' conflict' : ''}`;

      const actSpan = document.createElement('span');
      actSpan.className = 'kb-action';
      actSpan.textContent = item.label;

      const btn = document.createElement('button');
      btn.type = 'button';
      const isListening = listeningAction === item.action;
      btn.className = `kb-key-btn${!item.rebindable ? ' fixed' : ''}${isListening ? ' listening' : ''}${isConflict ? ' conflict' : ''}`;
      btn.dataset.action = item.action;
      btn.disabled = !item.rebindable;
      btn.textContent = isListening ? 'Press key...' : controls.getLabel(item.action, true);

      if (item.rebindable) {
        btn.addEventListener('click', () => {
          listeningAction = item.action;
          renderKeybindMenu();
        });
      }

      row.append(actSpan, btn);
      box.appendChild(row);
    }
    keybindGroupsEl.appendChild(box);
  }

  if (extraWarning) {
    keybindWarningEl.textContent = extraWarning;
    keybindWarningEl.classList.remove('hidden');
  } else if (dupSet.size > 0) {
    keybindWarningEl.textContent = 'Duplicate key detected (highlighted in gold). Rebind one action or click Reset to Defaults to avoid conflicts.';
    keybindWarningEl.classList.remove('hidden');
  } else {
    keybindWarningEl.classList.add('hidden');
  }

  refreshDynamicKeyHints();
}

function openControlsScreen(returnTo, initialTab = 'controls') {
  controlsReturnState = returnTo;
  listeningAction = null;
  syncAudioControlsUI();
  renderKeybindMenu();
  setSettingsTab(initialTab);
  hideAllOverlays();
  controlsScreen.classList.remove('hidden');
}

function closeControlsScreen() {
  listeningAction = null;
  controlsScreen.classList.add('hidden');
  if (controlsReturnState === 'PAUSED') {
    pauseScreen.classList.remove('hidden');
  } else {
    mainMenuScreen.classList.remove('hidden');
  }
}

function clearAllInputState() {
  for (const k of Object.keys(keys)) keys[k] = false;
  player.drawing = false;
  player.drawTime = 0;
  player.rightAiming = false;
  player.sprinting = false;
  resetTouchInput();
}

function showMainMenu() {
  clearMapWatchdog();
  hideWatchdogNotice();
  coop.disconnect();
  clearAllInputState();
  weapons.reset();
  bandits.clearAll();
  gameState = 'MAIN_MENU';
  syncTouchControlsVisibility();
  document.exitPointerLock?.();
  hud.classList.add('hidden');
  hideAllOverlays();
  mainMenuScreen.classList.remove('hidden');
}

function setCoopStatus(msg, isError = false) {
  if (!msg) {
    coopStatusEl.classList.add('hidden');
    return;
  }
  coopStatusEl.textContent = msg;
  coopStatusEl.classList.remove('hidden');
  coopStatusEl.classList.toggle('error', isError);
}

function updateHostShareDisplay() {
  hostRoomCodeEl.textContent = draftHostCode;
  const base = coop.getShareBaseUrl();
  hostShareUrlEl.value = `${base}/?room=${draftHostCode}`;
}

async function openCoopLobby(prefillRoom = '') {
  gameState = 'COOP_LOBBY';
  document.exitPointerLock?.();
  hud.classList.add('hidden');
  hideAllOverlays();
  coopScreen.classList.remove('hidden');
  setCoopStatus('');

  await coop.fetchLanInfo();
  updateHostShareDisplay();
  if (!joinHostInput.value) {
    joinHostInput.value = coop.getShareBaseUrl();
  }
  if (prefillRoom) {
    joinCodeInput.value = prefillRoom.toUpperCase();
  }

  const hosting = coop.isHost() && coop.connected;
  hostCreateBtn.classList.toggle('hidden', hosting);
  hostDeployBtn.classList.toggle('hidden', !hosting);
  updateLobbyRosterNames();
}

function openCampaignMenu() {
  gameState = 'CAMPAIGN_MAP';
  document.exitPointerLock?.();
  hud.classList.add('hidden');
  hideAllOverlays();
  overlayScreen.classList.remove('hidden');

  if (coop.isHost()) {
    const names = coop.peerConnected ? `${localPlayerName} & ${coop.getPartnerName()}` : localPlayerName;
    campaignModeSubtitle.textContent = `CO-OP MISSION LOG (ROOM ${coop.roomCode}) · ${names}`;
  } else {
    campaignModeSubtitle.textContent = `SINGLEPLAYER MISSION LOG (${localPlayerName}) · ${campaign.getMainCampaignCompletedCount()}/${MAIN_CAMPAIGN_COUNT} COMPLETED`;
  }
  renderCampaignMenu();
}

function openPauseMenu() {
  if (gameState !== 'PLAYING') return;
  clearAllInputState();
  gameState = 'PAUSED';
  syncTouchControlsVisibility();
  pausedRenderedOnce = false;
  document.exitPointerLock?.();
  pauseScreen.classList.remove('hidden');

  const modeLabel = coop.isCoop()
    ? `CO-OP (${coop.isHost() ? 'HOST' : 'PARTNER'} · ROOM ${coop.roomCode})`
    : 'SINGLEPLAYER (OFFLINE)';
  pauseModeKicker.textContent = `GAME PAUSED · ${modeLabel}`;
  pauseMissionTitle.textContent = `${campaign.activeMission.code}: ${campaign.activeMission.title}`;

  // Only Host or Singleplayer can change/restart the mission; Complete/Skip backup works in Singleplayer AND for Host on Final Episode!
  const canControlMission = !coop.isGuest();
  const isFinalEp = Boolean(campaign.activeMission && campaign.activeMission.isFinalEpisode);
  pauseRestartBtn.classList.toggle('hidden', !canControlMission);
  pauseMissionsBtn.classList.toggle('hidden', !canControlMission);
  if (pauseFinalEpBtn) pauseFinalEpBtn.classList.toggle('hidden', !canControlMission || isFinalEp);
  pauseSkipBtn.textContent = isFinalEp ? 'Complete / Skip Episode (F9)' : 'Skip / Complete Mission (F9)';
  pauseSkipBtn.classList.toggle('hidden', coop.isGuest() || (coop.isCoop() && !isFinalEp));
}

function resumeFromPause() {
  if (gameState !== 'PAUSED') return;
  pauseScreen.classList.add('hidden');
  gameState = 'PLAYING';
  syncTouchControlsVisibility();
  if (!isTouchControlsEnabled()) {
    requestLockSafe();
  }
}

// --- Mission End Handlers ---
function buildCompletionCertificateData(mission, earnedOakleaf, playersOverride = null, isCoopOverride = null) {
  const isCoopRun = typeof isCoopOverride === 'boolean' ? isCoopOverride : coop.isCoop();
  const players =
    Array.isArray(playersOverride) && playersOverride.length > 0
      ? playersOverride
      : isCoopRun
      ? [localPlayerName, coop.getPartnerName()]
      : [localPlayerName];
  const mins = Math.floor(missionTime / 60);
  const secs = Math.floor(missionTime % 60).toString().padStart(2, '0');
  const peakVis = campaign.state ? campaign.state.peakVisibility || 0 : 0;
  const stealthRating =
    bandits.alertsTriggered === 0 && peakVis < 100
      ? 'GHOST'
      : bandits.alertsTriggered > 0
      ? `${bandits.alertsTriggered} Alert(s)`
      : 'RANGER';
  const accuracyPct = stats.shotsFired > 0 ? Math.round((stats.shotsHit / stats.shotsFired) * 100) : 0;

  const baseData = {
    players,
    isCoop: isCoopRun,
    dateLabel: new Date().toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' }),
    completedCampaign: campaign.getMainCampaignCompletedCount(),
    totalCampaign: MAIN_CAMPAIGN_COUNT,
    oakleaves: campaign.oakleafIds.size,
    earnedFinalOakleaf: Boolean(earnedOakleaf),
    banditsDown: stats.banditsDown,
    headshots: stats.headshots,
    stealthHits: stats.stealthHits,
    alerts: bandits.alertsTriggered || 0,
    litByArrow: Boolean(campaign.state && campaign.state.litByArrow),
    accuracyPct,
    stealthRating,
    clearTime: `${mins}:${secs}`,
    missionTitle: mission?.title || 'The Silver Oakleaf Trial'
  };
  const unlockedVariants = evaluateUnlockedVariants(baseData, badges.getUnlockedVariants());
  baseData.unlockedVariants = unlockedVariants;
  baseData.selectedVariant = pickDefaultVariant(baseData, unlockedVariants);
  return baseData;
}

function showEndBanner(
  victory,
  mission,
  summaryText,
  earnedOakleaf = false,
  completionPlayers = null,
  isCoopRun = null,
  coinReward = null
) {
  clearMapWatchdog();
  clearAllInputState();
  gameState = 'ENDED';
  syncTouchControlsVisibility();
  pausedRenderedOnce = false;
  document.exitPointerLock?.();
  hud.classList.add('hidden');
  damageFlash.style.opacity = '0';
  hitmarker.classList.remove('show');
  hideAllOverlays();
  endScreen.classList.remove('hidden');

  const namesList =
    Array.isArray(completionPlayers) && completionPlayers.length > 0
      ? completionPlayers
      : coop.isCoop()
      ? [localPlayerName, coop.getPartnerName()]
      : [localPlayerName];
  const namesStr = formatPlayersDisplay(namesList);

  endKicker.textContent = `${mission.code.toUpperCase()} · ${victory ? 'MISSION COMPLETE' : 'MISSION FAILED'} · ${namesStr.toUpperCase()}`;
  endTitle.textContent = mission.title;
  endDesc.textContent = summaryText;

  const canControl = !coop.isGuest();
  restartBtn.classList.toggle('hidden', !canControl);
  campaignBtn.classList.toggle('hidden', !canControl);

  if (victory && earnedOakleaf) {
    oakleafAwardEl.textContent = `✦ GOLDEN OAKLEAF EARNED — ${mission.bonusLabel}`;
    oakleafAwardEl.classList.remove('hidden');
  } else {
    oakleafAwardEl.classList.add('hidden');
  }

  if (coinRewardBannerEl) {
    if (victory && coinReward && coinReward.total > 0) {
      const parts = (coinReward.breakdown || []).map((b) => `${b.label} +${b.amount}`).join(' · ');
      coinRewardBannerEl.textContent = `🪙 +${coinReward.total} Ranger Marks Earned! (${parts}) · Balance: ${coinReward.balance}`;
      coinRewardBannerEl.classList.remove('hidden');
    } else {
      coinRewardBannerEl.classList.add('hidden');
    }
  }

  if (endCertificateBtn) {
    endCertificateBtn.classList.toggle('hidden', !(victory && mission.isFinalEpisode));
  }

  if (victory) {
    if (mission.isFinalEpisode) {
      unlockBanner.textContent = `FINAL EPISODE COMPLETE — RANGER CERTIFICATE AWARDED TO ${namesStr.toUpperCase()}!`;
      unlockBanner.classList.remove('hidden');
      nextMissionBtn.classList.add('hidden');
    } else if (mission.id < MAIN_CAMPAIGN_COUNT) {
      const nextM = MISSIONS[mission.id];
      unlockBanner.textContent = `NEXT MISSION READY: ${nextM.code.toUpperCase()} — ${nextM.title.toUpperCase()}`;
      unlockBanner.classList.remove('hidden');
      nextMissionBtn.textContent = `Next: ${nextM.code} →`;
      nextMissionBtn.classList.toggle('hidden', !canControl);
      selectedMissionIndex = mission.id;
    } else if (campaign.isFinalEpisodeUnlocked()) {
      const finalM = MISSIONS[FINAL_EPISODE_INDEX];
      unlockBanner.textContent = `FINAL EPISODE UNLOCKED: ${finalM.title.toUpperCase()}!`;
      unlockBanner.classList.remove('hidden');
      nextMissionBtn.textContent = 'Play Final Episode →';
      nextMissionBtn.classList.toggle('hidden', !canControl);
      selectedMissionIndex = FINAL_EPISODE_INDEX;
    } else {
      unlockBanner.textContent = `CAMPAIGN PROGRESS: ${campaign.getMainCampaignCompletedCount()}/${MAIN_CAMPAIGN_COUNT} MISSIONS COMPLETED`;
      unlockBanner.classList.remove('hidden');
      nextMissionBtn.classList.add('hidden');
    }
  } else {
    unlockBanner.classList.add('hidden');
    nextMissionBtn.classList.add('hidden');
  }

  const mins = Math.floor(missionTime / 60);
  const secs = Math.floor(missionTime % 60).toString().padStart(2, '0');
  const peakVis = campaign.state ? campaign.state.peakVisibility || 0 : 0;
  const stealthRating =
    victory && bandits.alertsTriggered === 0 && peakVis < 100
      ? 'GHOST'
      : !victory
      ? 'COMPROMISED'
      : bandits.alertsTriggered > 0
      ? `${bandits.alertsTriggered} Alert(s)`
      : 'COMBAT';
  endStats.innerHTML = `
    <div class="stat-chip"><b>${stats.banditsDown}</b><span>Hostiles Down</span></div>
    <div class="stat-chip"><b>${stats.headshots}</b><span>Headshots</span></div>
    <div class="stat-chip"><b>${stealthRating}</b><span>Stealth</span></div>
    <div class="stat-chip"><b>${mins}:${secs}</b><span>Time</span></div>
  `;
  renderCampaignMenu();

  if (victory) {
    if (mission.isFinalEpisode) {
      const certData = buildCompletionCertificateData(mission, earnedOakleaf, namesList, isCoopRun);
      badges.recordMissionCompletion(mission, world.mapId, campaign, certData, certData.unlockedVariants);
      campaign.saveCertificateRecord(certData);
      updateBadgeCountLabels();
      renderCampaignMenu();
      showCertificateScreen(certData, certData.selectedVariant);
    } else {
      badges.recordMissionCompletion(mission, world.mapId, campaign);
      updateBadgeCountLabels();
    }
  }
}

function onMissionComplete(mission, summaryText) {
  const earnedOakleaf = campaign.evaluateBonusObjective(stats);
  campaign.markCompleted(mission.id, earnedOakleaf);
  const knivesSpent = Math.max(0, (player.startKnivesWithShop || 0) - (player.knives || 0));
  shop.consumeMissionSuppliesOnVictory({
    mission,
    arrowsFired: campaign.state ? campaign.state.arrowsFired || 0 : 0,
    knivesSpent,
    draughtsUsed: player.draughtsUsedThisRun || 0,
    tonicActive: Boolean(player.staminaTonicActive)
  });
  const coinReward = shop.awardMissionReward({
    mission,
    mapId: world.mapId,
    headshots: stats.headshots,
    alerts: bandits.alertsTriggered || 0,
    peakVisibility: campaign.state ? campaign.state.peakVisibility || 0 : 0,
    earnedOakleaf
  });
  updateShopBalanceUI();

  const isCoopRun = coop.isCoop();
  const players = isCoopRun ? [localPlayerName, coop.getPartnerName()] : [localPlayerName];
  if (coop.isHost()) {
    coop.send({
      type: 'mission_end',
      victory: true,
      missionId: mission.id,
      summaryText,
      earnedOakleaf,
      players,
      isCoop: true
    });
  }
  showEndBanner(true, mission, summaryText, earnedOakleaf, players, isCoopRun, coinReward);
}

function onMissionFail(mission, reasonText) {
  const isCoopRun = coop.isCoop();
  const players = isCoopRun ? [localPlayerName, coop.getPartnerName()] : [localPlayerName];
  if (coop.isHost()) {
    coop.send({
      type: 'mission_end',
      victory: false,
      missionId: mission.id,
      summaryText: reasonText,
      earnedOakleaf: false,
      players,
      isCoop: true
    });
  }
  showEndBanner(false, mission, reasonText, false, players, isCoopRun);
}

const campaign = new CampaignManager(
  scene,
  world,
  bandits,
  sound,
  pushFeed,
  onMissionComplete,
  onMissionFail
);

// Strictly unmount 100% of enemies, projectiles, pickups, mission actors, and UI markers whenever switching maps!
world.onBeforeMapUnmount = () => {
  weapons.reset();
  bandits.clearAll();
  campaign.clearMissionActors();
  latestBanditSnapshot = null;
  lastSyncedMissionInfo = { objectives: [], waypoint: null, remainingTargets: [] };
  lastTrackerHtml = '';
  if (trackerList) trackerList.innerHTML = '';
  if (waypointMarker) waypointMarker.classList.add('hidden');
  for (const el of targetMarkers) if (el) el.classList.add('hidden');
  if (bossBarWrap) bossBarWrap.classList.add('hidden');
  if (interactPrompt) interactPrompt.classList.add('hidden');
  if (senseVignette) senseVignette.classList.remove('active');
  if (stealthVignette) stealthVignette.style.opacity = '0';
};

// --- Co-op WebSocket Manager ---
const coop = new CoopManager(scene, textures, {
  onStatus(msg, isErr) {
    setCoopStatus(msg, isErr);
  },
  onRoomReady(room, role) {
    if (role === 'host') {
      draftHostCode = room;
      updateHostShareDisplay();
      hostCreateBtn.classList.add('hidden');
      hostDeployBtn.classList.remove('hidden');
      setCoopStatus(`Room ${room} is live! Share the link or code with Player 2, or click Choose Mission to start.`, false);
    } else {
      setCoopStatus(`Joined Room ${room}! Waiting for Host to launch a Ranger mission...`, false);
    }
  },
  onPeerJoined() {
    updateLobbyRosterNames();
    if (coop.isHost()) {
      setCoopStatus(`${coop.getPartnerName()} joined Room ${coop.roomCode}! Click "Choose Mission →" to deploy together.`, false);
      if (gameState === 'PLAYING') {
        pushFeed(`${coop.getPartnerName()} joined your mission!`, 'sense');
        coop.send({ type: 'start_mission', missionIndex: campaign.activeIndex, mapId: world.mapId });
      } else if (gameState === 'CAMPAIGN_MAP') {
        campaignModeSubtitle.textContent = `CO-OP HOST (ROOM ${coop.roomCode}) · ${localPlayerName} & ${coop.getPartnerName()}`;
      }
    } else {
      setCoopStatus(`Connected to ${coop.getPartnerName()} in Room ${coop.roomCode}! Waiting for Host to launch a mission...`, false);
    }
  },
  onPartnerNameChange(newName) {
    updateLobbyRosterNames();
    if (gameState === 'PLAYING') {
      pushFeed(`Partner Ranger identified: ${newName}`, 'sense');
    } else if (gameState === 'CAMPAIGN_MAP' && coop.isHost()) {
      campaignModeSubtitle.textContent = `CO-OP HOST (ROOM ${coop.roomCode}) · ${localPlayerName} & ${newName}`;
    }
  },
  onPeerLeft() {
    updateLobbyRosterNames();
    if (gameState === 'PLAYING') {
      pushFeed(`${coop.getPartnerName()} disconnected from Co-op room.`, 'warn');
    } else {
      setCoopStatus('Partner disconnected from the room.', true);
    }
  },
  onDisconnect() {
    if (gameState === 'PLAYING' || gameState === 'PAUSED') {
      pushFeed('Lost connection to Co-op server.', 'warn');
    }
  },
  onRemoteStartMission(missionIndex, remoteMapId) {
    launchMission(missionIndex, true, remoteMapId);
  },
  onRemoteMissionEnd(msg) {
    const m = MISSIONS.find((x) => x.id === msg.missionId) || campaign.activeMission;
    let coinReward = null;
    if (msg.victory) {
      campaign.markCompleted(m.id, Boolean(msg.earnedOakleaf));
      const knivesSpent = Math.max(0, (player.startKnivesWithShop || 0) - (player.knives || 0));
      shop.consumeMissionSuppliesOnVictory({
        mission: m,
        arrowsFired: stats.shotsFired || 0,
        knivesSpent,
        draughtsUsed: player.draughtsUsedThisRun || 0,
        tonicActive: Boolean(player.staminaTonicActive)
      });
      coinReward = shop.awardMissionReward({
        mission: m,
        mapId: world.mapId,
        headshots: stats.headshots,
        alerts: bandits.alertsTriggered || 0,
        peakVisibility: 0,
        earnedOakleaf: Boolean(msg.earnedOakleaf)
      });
      updateShopBalanceUI();
    }
    const players = Array.isArray(msg.players) && msg.players.length > 0 ? msg.players : [coop.getPartnerName(), localPlayerName];
    showEndBanner(Boolean(msg.victory), m, msg.summaryText || '', Boolean(msg.earnedOakleaf), players, true, coinReward);
  },
  onWorldSync(msg) {
    if (!coop.isGuest()) return;
    if (typeof msg.timeOfDay === 'number') world.timeOfDay = msg.timeOfDay;
    if (typeof msg.windStrength === 'number') {
      world.windStrength = msg.windStrength;
      world.windDir.set(msg.wx || 1, msg.wy || 0).normalize();
    }
    latestBanditSnapshot = msg.bandits || null;

    if (msg.mission) {
      campaign.timerRemaining = msg.mission.timer;
      lastSyncedMissionInfo = {
        objectives: msg.mission.objectives || [],
        waypoint: msg.mission.waypoint
          ? {
              pos: new THREE.Vector3(msg.mission.waypoint.x, msg.mission.waypoint.y, msg.mission.waypoint.z),
              label: msg.mission.waypoint.label
            }
          : null,
        remainingTargets: Array.isArray(msg.mission.remainingTargets)
          ? msg.mission.remainingTargets.map((t) => ({
              pos: new THREE.Vector3(t.x, t.y, t.z),
              label: t.label
            }))
          : []
      };
      if (Array.isArray(msg.mission.dousedFires)) {
        for (const idx of msg.mission.dousedFires) {
          if (world.campfires[idx]) world.extinguishFire(world.campfires[idx]);
        }
      }
      if (msg.mission.villager) {
        if (!campaign.villager) {
          campaign.ensureGuestVillager(msg.mission.villager);
        }
        if (campaign.villager) {
          campaign.villager.freed = msg.mission.villager.freed;
          campaign.villager.model.setBound(!msg.mission.villager.freed);
          campaign.villager.pos.set(msg.mission.villager.x, msg.mission.villager.y, msg.mission.villager.z);
          campaign.villager.model.root.position.copy(campaign.villager.pos);
          if (campaign.extractionMarker) campaign.extractionMarker.visible = msg.mission.villager.freed;
        }
      } else if (campaign.villager && campaign.activeMission && campaign.activeMission.id === 28) {
        campaign.clearVillager();
      }
      if (msg.mission.bridgeDropped && world.lookoutBridge && !world.lookoutBridge.dropped) {
        world.lookoutBridge.dropped = true;
        world.lookoutBridge.ropeMesh.visible = false;
        world.lookoutBridge.ropeGlow.visible = false;
      }
      if (msg.mission.beaconLit && world.warningBeacon && !world.warningBeacon.lit) {
        world.warningBeacon.lit = true;
        world.warningBeacon.flame.visible = true;
      }
      if (msg.mission.oilPlaced && world.burningBridge && !world.burningBridge.oilPlaced) {
        world.burningBridge.oilPlaced = true;
        if (world.burningBridge.oilFlame) world.burningBridge.oilFlame.visible = true;
      }
      if (msg.mission.burningCollapsed && world.burningBridge && !world.burningBridge.collapsed) {
        world.burningBridge.collapsed = true;
      }
      if (Array.isArray(msg.mission.disabledTargets)) {
        for (const tid of msg.mission.disabledTargets) {
          const t = world.missionShootTargets.find((x) => x.id === tid);
          if (t && !t.hit) {
            t.hit = true;
            if (t.onHit) t.onHit();
          }
        }
      }
      if (Array.isArray(msg.mission.litSignalBeacons) && Array.isArray(campaign.state.signalBeacons)) {
        for (const bid of msg.mission.litSignalBeacons) {
          const b = campaign.state.signalBeacons.find((x) => x.id === bid);
          if (b && !b.lit) b.ignite(false);
        }
      }
      if (msg.mission.messenger && campaign.messenger) {
        campaign.messenger.pos.set(msg.mission.messenger.x, msg.mission.messenger.y, msg.mission.messenger.z);
        campaign.messenger.model.root.position.copy(campaign.messenger.pos);
        campaign.messenger.model.root.visible = !msg.mission.messenger.done;
      }
      if (msg.mission.runawayPony && campaign.runawayPony) {
        campaign.runawayPony.pos.set(msg.mission.runawayPony.x, msg.mission.runawayPony.y, msg.mission.runawayPony.z);
        campaign.runawayPony.model.root.position.copy(campaign.runawayPony.pos);
        campaign.runawayPony.calmed = msg.mission.runawayPony.calmed;
        if (campaign.extractionMarker) campaign.extractionMarker.visible = msg.mission.runawayPony.calmed;
      }
      if (msg.mission.chartStolen && campaign.state.chartTable) {
        campaign.state.chartTable.chart.visible = false;
        campaign.state.chartTable.glow.visible = false;
        if (campaign.extractionMarker) campaign.extractionMarker.visible = true;
      }
      if (Array.isArray(msg.mission.disarmedSnares) && Array.isArray(campaign.state.snares)) {
        for (const sid of msg.mission.disarmedSnares) {
          const s = campaign.state.snares.find((x) => x.id === sid);
          if (s && !s.disarmed) s.disarm('interact');
        }
      }
      if (Array.isArray(msg.mission.extinguishedLanterns) && Array.isArray(campaign.state.wallLanterns)) {
        for (const lid of msg.mission.extinguishedLanterns) {
          const l = campaign.state.wallLanterns.find((x) => x.id === lid);
          if (l && !l.extinguished) l.extinguish(false);
        }
      }
      if (msg.mission.rockslideTriggered && world.rockslideState && !world.rockslideState.triggered) {
        world.rockslideState.trigger(false);
      }
      if (Array.isArray(msg.mission.recoveredCrates) && Array.isArray(campaign.state.supplyCrates)) {
        for (const cid of msg.mission.recoveredCrates) {
          const c = campaign.state.supplyCrates.find((x) => x.id === cid);
          if (c && !c.recovered) c.recover();
        }
      }
      if (Array.isArray(msg.mission.clearedCheckpoints) && Array.isArray(campaign.state.checkpoints)) {
        for (const cpid of msg.mission.clearedCheckpoints) {
          const cp = campaign.state.checkpoints.find((x) => x.id === cpid);
          if (cp && !cp.cleared) {
            cp.cleared = true;
            cp.glow.visible = false;
          }
        }
      }
      if (Array.isArray(msg.mission.collectedCharters) && Array.isArray(campaign.state.charters)) {
        for (const chid of msg.mission.collectedCharters) {
          const ch = campaign.state.charters.find((x) => x.id === chid);
          if (ch && !ch.collected) ch.collect();
        }
      }
      if (typeof msg.mission.extractionVisible === 'boolean' && campaign.extractionMarker) {
        campaign.extractionMarker.visible = msg.mission.extractionVisible;
      }
    }
  },
  onRemoteWeaponFire(msg) {
    const origin = new THREE.Vector3(msg.ox, msg.oy, msg.oz);
    const dir = new THREE.Vector3(msg.dx, msg.dy, msg.dz).normalize();
    const shooterPos = new THREE.Vector3(msg.sx, msg.sy, msg.sz);
    if (msg.weapon === 'arrow') {
      weapons.fireArrow(origin, dir, msg.power || 0.9, shooterPos);
    } else if (msg.weapon === 'knife') {
      weapons.throwSaxeKnife(origin, dir, shooterPos);
    } else if (msg.weapon === 'pebble') {
      weapons.throwPebble(origin, dir);
    }
  },
  onRemoteInteract(msg) {
    if (!coop.isHost()) return;
    const pos = new THREE.Vector3(msg.x, msg.y, msg.z);
    const mPrompt = campaign.getInteractPrompt(pos);
    if (mPrompt) campaign.performInteract(mPrompt);
  },
  onRemoteHitFeedback(msg) {
    if (!coop.isGuest()) return;
    showHitmarker(Boolean(msg.isCrit));
    if (msg.msg) pushFeed(msg.msg, msg.isCrit ? 'gold' : '');
  }
});

// --- Mission Log & Final Episode Renderer (with Golden Oakleaves & Replay Support) ---
function renderCampaignMenu() {
  missionGrid.innerHTML = '';
  oakleafSummaryEl.textContent = `✦ ${campaign.oakleafIds.size}/${MISSIONS.length} Oakleaves`;

  const mainDone = campaign.getMainCampaignCompletedCount();
  const finalUnlocked = campaign.isFinalEpisodeUnlocked();
  if (finalEpisodeStatusEl) {
    finalEpisodeStatusEl.textContent = finalUnlocked
      ? `✦ Final Episode Unlocked — The Silver Oakleaf Trial (${mainDone}/${MAIN_CAMPAIGN_COUNT} campaign cleared)`
      : `Complete all ${MAIN_CAMPAIGN_COUNT} missions to unlock the Final Episode (${mainDone}/${MAIN_CAMPAIGN_COUNT})`;
  }
  if (btnFinalEpisodeToggle) {
    btnFinalEpisodeToggle.textContent = campaign.finalEpisodeTestUnlocked
      ? 'Disable Test Unlock'
      : 'Unlock Final Episode (Test)';
    btnFinalEpisodeToggle.classList.toggle('hidden', mainDone >= MAIN_CAMPAIGN_COUNT);
  }
  if (btnPlayFinalEpisode) {
    btnPlayFinalEpisode.classList.toggle('hidden', !finalUnlocked);
  }
  if (btnViewCertificate) {
    btnViewCertificate.classList.toggle('hidden', !campaign.lastCertificate);
  }

  MISSIONS.forEach((m, idx) => {
    const unlocked = campaign.isUnlocked(idx);
    const done = campaign.completedIds.has(m.id);
    const oak = campaign.hasOakleaf(m.id);
    const card = document.createElement('div');
    card.className = `mission-card${m.isFinalEpisode ? ' final-episode' : ''}${idx === selectedMissionIndex ? ' selected' : ''}${!unlocked ? ' locked' : ''}`;
    card.dataset.index = String(idx);

    const badge = done
      ? '<span class="mc-badge done">✓ Done</span>'
      : unlocked
      ? '<span class="mc-badge">Ready</span>'
      : '<span class="mc-badge lock">Locked</span>';

    const oakSpan = `<span class="mc-oak${oak ? ' earned' : ''}" title="${oak ? 'Golden Oakleaf Earned!' : 'Bonus Objective available'}">✦</span>`;
    const homeMap = getMapMeta(m.mapId);

    card.innerHTML = `
      <div class="mc-top"><span>${m.code}</span><span>${badge}${oakSpan}</span></div>
      <div class="mc-title">${m.title}</div>
      <div class="mc-tag">${m.tag}</div>
      <span class="mc-map-tag">${homeMap.name}</span>
    `;

    card.addEventListener('click', () => {
      if (!unlocked) return;
      selectedMissionIndex = idx;
      renderCampaignMenu();
    });
    missionGrid.appendChild(card);
  });

  const sel = MISSIONS[selectedMissionIndex] || MISSIONS[0];
  const selDone = campaign.completedIds.has(sel.id);
  const selOak = campaign.hasOakleaf(sel.id);

  briefCode.textContent = `${sel.code.toUpperCase()} · ${sel.tag.toUpperCase()}`;
  briefTitle.textContent = sel.title;
  briefOakleafStatus.textContent = selOak
    ? `✦ Golden Oakleaf Earned (${sel.bonusLabel})`
    : `✦ Bonus: ${sel.bonusLabel}`;
  briefOakleafStatus.className = selOak ? 'oakleaf-pill earned' : 'oakleaf-pill';
  briefHalt.textContent = `Halt: ${sel.haltBriefing}`;
  briefDesc.textContent = sel.summary
    .replaceAll('{sense}', controls.getLabel('rangerSense'))
    .replaceAll('{interact}', controls.getLabel('interact'))
    .replaceAll('{knife}', controls.getLabel('throwKnife', true))
    .replaceAll('{pebble}', controls.getLabel('throwPebble'))
    .replaceAll('{jump}', controls.getLabel('jump'));

  const verb = selDone ? 'Replay' : 'Deploy on';
  startBtn.textContent = coop.isHost() ? `${verb} Co-op ${sel.code}` : `${verb} ${sel.code}`;
}

function requestLockSafe() {
  try {
    const p = renderer.domElement.requestPointerLock?.();
    if (p && typeof p.catch === 'function') p.catch(() => {});
  } catch (_) {}
}

function launchMission(index, fromRemote = false, forcedMapId = null) {
  sound.init();
  clearAllInputState();
  hideWatchdogNotice();
  armMapWatchdog();

  // Cleanly wipe old projectiles, enemies, feed toasts, and screen flashes before spawning!
  weapons.reset();
  bandits.clearAll();
  feedLog.innerHTML = '';
  interactPrompt.classList.add('hidden');
  damageFlash.style.opacity = '0';
  damageFlashTimer = 0;
  hitmarker.classList.remove('show');
  hitmarkerTimer = 0;
  footstepTimer = 0;
  snowTrackTimer = 0;
  lastTrackerHtml = '';
  trackerList.innerHTML = '';
  waypointMarker.classList.add('hidden');
  for (const el of targetMarkers) if (el) el.classList.add('hidden');
  pausedRenderedOnce = false;

  player.velY = 0;
  player.speed = 0;
  player.airborne = false;
  player.crouched = false;
  player.hoodUp = true;
  player.mounted = false;
  will.setHoodUp(true);
  player.hp = 100;
  player.alive = true;
  player.weapon = 'bow';
  player.drawing = false;
  player.drawTime = 0;
  player.rightAiming = false;
  player.throwCooldown = 0;
  player.senseActive = false;
  player.sprinting = false;
  player.lastHitTime = -10;

  stamina.value = 100;
  stamina.exhausted = false;
  stamina.regenDelay = 0;

  stats.stealthHits = 0;
  stats.headshots = 0;
  stats.banditsDown = 0;
  stats.knivesRetrieved = 0;
  stats.shotsFired = 0;
  stats.shotsHit = 0;
  missionTime = 0;
  latestBanditSnapshot = null;

  world.setRangerSense(false);
  senseVignette.classList.remove('active');
  stealthVignette.style.opacity = '0';
  will.cloakMat.color.setHex(0xffffff);
  for (const r of world.arrowRefills) {
    r.used = false;
    r.group.visible = true;
  }

  const targetMapOverride = forcedMapId ? normalizeMapId(forcedMapId) : overrideMissionMap ? normalizeMapId(selectedMapId) : null;
  let m;
  try {
    m = campaign.startMission(index, player, tug, targetMapOverride);
  } catch (err) {
    console.error('Mission load error:', err);
    world.loadMap('forest');
    m = campaign.startMission(index, player, tug, 'forest');
    showWatchdogNotice(
      `Map load error recovered cleanly (${err?.message || 'fallback terrain'}). Spawned on safe ground.`
    );
  }
  selectedMissionIndex = index;
  mapBadgeEl.textContent = getMapMeta(world.mapId).name;

  // Apply purchased Ranger Shop reserves & permanent upgrades on mission start and respawn
  const shopLoadout = shop.applyMissionLoadout(m, player);
  updateShopBalanceUI();

  if (coop.isGuest()) {
    const gSafe = world.findSafeSpawn(player.pos.x + 2.6, player.pos.z + 1.6, 0.7);
    player.pos.set(gSafe.x, getTerrainHeight(gSafe.x, gSafe.z), gSafe.z);
    tug.pos.set(gSafe.x, getTerrainHeight(gSafe.x, gSafe.z), gSafe.z);
    tug.model.root.position.copy(tug.pos);
  }

  camState.yaw = m.startPos.camYaw;
  camState.pitch = 0.16;
  camState.zoomBlend = 0;
  camera.fov = 60;
  camera.updateProjectionMatrix();
  const initCamX = player.pos.x + Math.sin(camState.yaw) * 4.8;
  const initCamZ = player.pos.z + Math.cos(camState.yaw) * 4.8;
  camState.currentPos.set(initCamX, getTerrainHeight(initCamX, initCamZ) + 2.4, initCamZ);
  camState.currentLook.copy(player.pos).add(new THREE.Vector3(0, 1.6, 0));
  camera.position.copy(camState.currentPos);
  camera.lookAt(camState.currentLook);

  trackerCode.textContent = m.code.toUpperCase();
  trackerTitle.textContent = m.title;
  trackerBonusEl.textContent = `✦ Bonus: ${m.bonusLabel}`;
  updateWeaponUI();

  if (coop.isHost() && !fromRemote) {
    coop.send({ type: 'start_mission', missionIndex: index, mapId: world.mapId });
  }

  gameState = 'PLAYING';
  hideAllOverlays();
  hud.classList.remove('hidden');
  syncTouchControlsVisibility();
  if (!isTouchControlsEnabled()) {
    requestLockSafe();
  }

  pushFeed(`${m.code}: ${m.title} · ${getMapMeta(world.mapId).name}${coop.isCoop() ? ' (Co-op)' : ''}`, 'gold');
  if (shopLoadout && shopLoadout.summaryText) {
    pushFeed(`Ranger Shop Equipped: ${shopLoadout.summaryText}`, 'sense');
  }
}

// --- Weapon & Action Helpers ---
function setWeapon(w) {
  if (player.weapon === w) return;
  player.weapon = w;
  player.drawing = false;
  player.drawTime = 0;
  updateWeaponUI();
}

function updateWeaponUI() {
  slotBow.classList.toggle('active', player.weapon === 'bow');
  slotKnife.classList.toggle('active', player.weapon === 'knife');
  arrowCountEl.textContent = String(player.arrows);
  knifeCountEl.textContent = String(player.knives);
}

function computeAimRay(forBow = false) {
  const dir = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion).normalize();
  const raycaster = new THREE.Raycaster(camera.position, dir, 1.8, 150);
  const hits = raycaster.intersectObjects(world.worldSolidMeshes, false);

  let targetDist = hits.length > 0 ? hits[0].distance : 95;
  for (const b of bandits.bandits) {
    if (!b.alive) continue;
    const yOff = b.isMounted ? 0.95 : 0;
    const sc = b.isBoss ? 1.32 : 1.0;
    const center = new THREE.Vector3(b.pos.x, b.pos.y + yOff + 1.35 * sc, b.pos.z);
    const toB = center.clone().sub(camera.position);
    const proj = toB.dot(dir);
    if (proj > 2 && proj < targetDist) {
      const perpSq = toB.lengthSq() - proj * proj;
      if (perpSq < 0.78 * 0.78 * sc * sc) {
        targetDist = proj;
      }
    }
  }

  for (const t of world.missionShootTargets) {
    if (t.hit) continue;
    const toT = t.pos.clone().sub(camera.position);
    const proj = toT.dot(dir);
    if (proj > 2 && proj < targetDist) {
      const perpSq = toT.lengthSq() - proj * proj;
      if (perpSq < t.radius * t.radius * 1.4) {
        targetDist = proj;
      }
    }
  }

  const targetPoint = camera.position.clone().addScaledVector(dir, targetDist);
  let origin;
  if (forBow) {
    // Launch directly from Will's actual vertical bow shelf anchor so arrow trajectory matches bow & reticle!
    origin = will.getArrowMuzzleWorld(new THREE.Vector3());
  } else {
    const eyeOffset = player.mounted ? 2.35 : player.crouched ? 1.15 : 1.52;
    origin = player.pos.clone().add(new THREE.Vector3(0, eyeOffset, 0));
    const camRight = new THREE.Vector3(1, 0, 0).applyQuaternion(camera.quaternion);
    origin.addScaledVector(dir, 0.55).addScaledVector(camRight, 0.22);
  }

  const shotDir = targetPoint.sub(origin).normalize();
  return { origin, shotDir };
}

function broadcastWeapon(weapon, origin, dir, power = 1) {
  if (!coop.isCoop() || !coop.peerConnected) return;
  coop.send({
    type: 'weapon_fire',
    weapon,
    ox: +origin.x.toFixed(2),
    oy: +origin.y.toFixed(2),
    oz: +origin.z.toFixed(2),
    dx: +dir.x.toFixed(3),
    dy: +dir.y.toFixed(3),
    dz: +dir.z.toFixed(3),
    sx: +player.pos.x.toFixed(2),
    sy: +player.pos.y.toFixed(2),
    sz: +player.pos.z.toFixed(2),
    power: +power.toFixed(2)
  });
}

function performKnifeThrow() {
  if (player.throwCooldown > 0) return;
  if (player.knives <= 0) {
    pushFeed('No Saxe Knives left — retrieve thrown knives or toss a Pebble [G]!', 'warn');
    return;
  }
  player.knives--;
  stats.shotsFired++;
  player.throwCooldown = 0.34;
  player.yaw = camState.yaw + Math.PI;
  const { origin, shotDir } = computeAimRay();
  weapons.throwSaxeKnife(origin, shotDir, player.pos);
  broadcastWeapon('knife', origin, shotDir, 1);
  updateWeaponUI();
}

function performPebbleThrow() {
  if (player.throwCooldown > 0) return;
  player.throwCooldown = 0.45;
  player.yaw = camState.yaw + Math.PI;
  const { origin, shotDir } = computeAimRay();
  weapons.throwPebble(origin, shotDir);
  broadcastWeapon('pebble', origin, shotDir, 1);
  pushFeed('Tossed a pebble distraction', '');
}

function toggleRangerSense() {
  player.senseActive = !player.senseActive;
  world.setRangerSense(player.senseActive);
  sound.playSenseToggle(player.senseActive);
  senseVignette.classList.toggle('active', player.senseActive);
  pushFeed(
    player.senseActive ? 'Ranger Sense Active — Tracks Illuminated' : 'Ranger Sense Off',
    player.senseActive ? 'sense' : ''
  );
}

function tryMountToggle() {
  if (player.mounted) {
    player.mounted = false;
    tug.mounted = false;
    player.pos.set(
      tug.pos.x - Math.cos(tug.yaw) * 1.35,
      getTerrainHeight(tug.pos.x, tug.pos.z),
      tug.pos.z + Math.sin(tug.yaw) * 1.35
    );
    will.root.position.copy(player.pos);
    pushFeed('Dismounted Tug', '');
    return true;
  }
  if (player.pos.distanceTo(tug.pos) < 3.8) {
    player.mounted = true;
    player.crouched = false;
    tug.mounted = true;
    tug.summoned = false;
    pushFeed(
      `Mounted Tug — [${controls.getLabel('sprint')}] Gallop · [${controls.getLabel('jump')}] Jump Logs · [${controls.getLabel('mountTug')}] Dismount`,
      'gold'
    );
    return true;
  }
  return false;
}

function tryInteract() {
  const mPrompt = campaign.getInteractPrompt(player.pos, controls.getLabel('interact'));
  if (mPrompt) {
    if (coop.isGuest()) {
      coop.send({ type: 'coop_interact', x: player.pos.x, y: player.pos.y, z: player.pos.z });
      sound.playPickup();
      return;
    }
    if (campaign.performInteract(mPrompt)) return;
  }

  const nearKnife = weapons.findNearestRetrievableKnife(player.pos, 3.6);
  if (nearKnife) {
    weapons.retrieveKnife(nearKnife);
    updateWeaponUI();
    return;
  }

  const maxArrowCap = shop.getMaxArrowCap(campaign.activeMission);
  for (const ref of world.arrowRefills) {
    if (player.pos.distanceTo(ref.pos) < 3.4) {
      if (player.arrows < maxArrowCap - 4) {
        player.arrows = Math.min(maxArrowCap, player.arrows + 14);
        sound.playPickup();
        updateWeaponUI();
        pushFeed('Quiver Refilled (+14 Arrows)', 'gold');
        return;
      }
    }
  }

  // Fallback: if Interact & Mount are bound to the same key, also allow mounting Tug!
  if (controls.getCode('interact') === controls.getCode('mountTug')) {
    tryMountToggle();
  }
}

// --- UI Button Wiring ---
for (const inp of [mainPlayerNameInput, coopPlayerNameInput, settingsPlayerNameInput]) {
  if (!inp) continue;
  inp.value = localPlayerName;
  inp.addEventListener('input', (e) => {
    setLocalPlayerName(e.target.value, inp);
  });
}

if (btnFinalEpisodeToggle) {
  btnFinalEpisodeToggle.addEventListener('click', () => {
    const on = campaign.toggleFinalEpisodeTestUnlock();
    if (on && FINAL_EPISODE_INDEX >= 0) {
      selectedMissionIndex = FINAL_EPISODE_INDEX;
    } else if (!campaign.isUnlocked(selectedMissionIndex)) {
      selectedMissionIndex = 0;
    }
    renderCampaignMenu();
  });
}

if (btnPlayFinalEpisode) {
  btnPlayFinalEpisode.addEventListener('click', () => {
    if (!campaign.isFinalEpisodeUnlocked() || FINAL_EPISODE_INDEX < 0) return;
    showHaltBriefing(FINAL_EPISODE_INDEX);
  });
}

if (btnViewCertificate) {
  btnViewCertificate.addEventListener('click', () => {
    if (campaign.lastCertificate) showCertificateScreen(campaign.lastCertificate);
  });
}

if (endCertificateBtn) {
  endCertificateBtn.addEventListener('click', () => {
    if (campaign.lastCertificate) showCertificateScreen(campaign.lastCertificate);
  });
}

if (certDownloadBtn) {
  certDownloadBtn.addEventListener('click', () => {
    downloadCertificatePng(certificateCanvas, activeCertificateData || campaign.lastCertificate, activeCertificateVariant);
  });
}

if (certCopyBtn) {
  certCopyBtn.addEventListener('click', async () => {
    const data = activeCertificateData || campaign.lastCertificate;
    if (!data) return;
    const txt = buildCertificateSummaryText(data, activeCertificateVariant);
    let copied = false;
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(txt);
        copied = true;
      }
    } catch (_) {}
    if (!copied) {
      const ta = document.createElement('textarea');
      ta.value = txt;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try {
        copied = document.execCommand('copy');
      } catch (_) {}
      ta.remove();
    }
    if (certCopyStatus) {
      certCopyStatus.textContent = copied
        ? 'Certificate summary copied to clipboard!'
        : 'Copy unavailable in this browser — use Download PNG above.';
      certCopyStatus.classList.remove('hidden');
    }
  });
}

if (certBadgesBtn) {
  certBadgesBtn.addEventListener('click', () => openBadgesGallery('CERTIFICATE'));
}

if (certMissionsBtn) {
  certMissionsBtn.addEventListener('click', openCampaignMenu);
}

if (certMenuBtn) {
  certMenuBtn.addEventListener('click', showMainMenu);
}

if (btnMainBadges) {
  btnMainBadges.addEventListener('click', () => openBadgesGallery('MAIN_MENU'));
}

if (btnMainShop) {
  btnMainShop.addEventListener('click', () => {
    sound.init();
    openShopScreen('MAIN_MENU');
  });
}

if (mainCoinPill) {
  mainCoinPill.addEventListener('click', () => {
    sound.init();
    openShopScreen('MAIN_MENU');
  });
}

if (campaignShopBtn) {
  campaignShopBtn.addEventListener('click', () => {
    sound.init();
    openShopScreen('CAMPAIGN_MAP');
  });
}

if (endShopBtn) {
  endShopBtn.addEventListener('click', () => {
    sound.init();
    openShopScreen('ENDED');
  });
}

if (shopBackBtn) {
  shopBackBtn.addEventListener('click', () => {
    if (shopReturnState === 'CAMPAIGN_MAP') openCampaignMenu();
    else if (shopReturnState === 'ENDED') {
      hideAllOverlays();
      endScreen.classList.remove('hidden');
    } else {
      showMainMenu();
    }
  });
}

if (shopStipendBtn) {
  shopStipendBtn.addEventListener('click', () => {
    sound.init();
    const res = shop.claimDailyStipend();
    if (res.ok) {
      sound.playPickup();
      setShopStatus(res.message, false);
    } else {
      setShopStatus(res.message, true);
    }
    renderShopScreen();
  });
}

if (campaignBadgesBtn) {
  campaignBadgesBtn.addEventListener('click', () => openBadgesGallery('CAMPAIGN_MAP'));
}

if (badgesBackBtn) {
  badgesBackBtn.addEventListener('click', () => {
    if (badgesReturnState === 'CAMPAIGN_MAP') openCampaignMenu();
    else if (badgesReturnState === 'CERTIFICATE' && (activeCertificateData || campaign.lastCertificate)) {
      showCertificateScreen(activeCertificateData || campaign.lastCertificate, activeCertificateVariant);
    } else {
      showMainMenu();
    }
  });
}

btnSingleplayer.addEventListener('click', () => {
  coop.disconnect();
  openCampaignMenu();
});

btnMultiplayer.addEventListener('click', () => {
  updateCoopMapLabel();
  openCoopLobby();
});

btnMainMaps.addEventListener('click', () => openMapSelector('MAIN_MENU'));
coopChooseMapBtn.addEventListener('click', () => openMapSelector('COOP_LOBBY'));
campaignMapSelectBtn.addEventListener('click', () => openMapSelector('CAMPAIGN_MAP'));

mapOverrideToggle.addEventListener('change', () => {
  overrideMissionMap = mapOverrideToggle.checked;
  updateCoopMapLabel();
});

mapBackBtn.addEventListener('click', () => {
  if (mapReturnState === 'COOP_LOBBY') openCoopLobby();
  else if (mapReturnState === 'CAMPAIGN_MAP') openCampaignMenu();
  else showMainMenu();
});

mapContinueBtn.addEventListener('click', () => {
  updateCoopMapLabel();
  if (mapReturnState === 'COOP_LOBBY') {
    openCoopLobby();
  } else {
    // Highlight the first recommended mission for the chosen map!
    const meta = getMapMeta(selectedMapId);
    const firstRec = meta.recommendedMissions[0];
    if (firstRec) selectedMissionIndex = firstRec - 1;
    openCampaignMenu();
  }
});

if (mapLaunchNowBtn) {
  mapLaunchNowBtn.addEventListener('click', () => {
    const meta = getMapMeta(selectedMapId);
    const firstRec = meta.recommendedMissions[0] || 1;
    launchMission(firstRec - 1, false, selectedMapId);
  });
}

btnMainControls.addEventListener('click', () => {
  sound.init();
  openControlsScreen('MAIN_MENU', 'controls');
});

controlsCloseBtn.addEventListener('click', closeControlsScreen);
tabBtnControls.addEventListener('click', () => setSettingsTab('controls'));
tabBtnAudio.addEventListener('click', () => {
  sound.init();
  setSettingsTab('audio');
});
if (tabBtnDisplay) {
  tabBtnDisplay.addEventListener('click', () => setSettingsTab('display'));
}

for (const btn of touchModeBtns) {
  btn.addEventListener('click', () => {
    displaySettings.touchMode = btn.dataset.touchMode || 'auto';
    saveDisplaySettings();
    syncTouchControlsVisibility();
  });
}

for (const btn of qualityBtns) {
  btn.addEventListener('click', () => {
    applyQualitySettings(btn.dataset.quality || 'high');
  });
}

if (watchdogDismissBtn) {
  watchdogDismissBtn.addEventListener('click', hideWatchdogNotice);
}

audioMuteToggle.addEventListener('change', () => {
  sound.init();
  sound.updateSettings({ muted: audioMuteToggle.checked });
  syncAudioControlsUI();
});

sliderMaster.addEventListener('input', () => {
  sound.init();
  sound.updateSettings({ master: Number(sliderMaster.value) / 100 });
  valMaster.textContent = `${sliderMaster.value}%`;
});
sliderSfx.addEventListener('input', () => {
  sound.init();
  sound.updateSettings({ sfx: Number(sliderSfx.value) / 100 });
  valSfx.textContent = `${sliderSfx.value}%`;
});
sliderAmbient.addEventListener('input', () => {
  sound.init();
  sound.updateSettings({ ambient: Number(sliderAmbient.value) / 100 });
  valAmbient.textContent = `${sliderAmbient.value}%`;
});
sliderUi.addEventListener('input', () => {
  sound.init();
  sound.updateSettings({ ui: Number(sliderUi.value) / 100 });
  valUi.textContent = `${sliderUi.value}%`;
});

btnTestSfx.addEventListener('click', () => sound.playTestSound('sfx'));
btnTestUi.addEventListener('click', () => sound.playTestSound('ui'));
btnControlsReset.addEventListener('click', () => {
  listeningAction = null;
  controls.resetDefaults();
  renderKeybindMenu();
  sound.playTestSound('ui');
});

btnAudioReset.addEventListener('click', () => {
  sound.init();
  sound.resetSettings();
  syncAudioControlsUI();
  sound.playTestSound('ui');
});

coopBackBtn.addEventListener('click', showMainMenu);

copyShareBtn.addEventListener('click', () => {
  const txt = hostShareUrlEl.value;
  if (navigator.clipboard && txt) {
    navigator.clipboard.writeText(txt).catch(() => {});
  }
  copyShareBtn.textContent = 'Copied!';
  setTimeout(() => {
    copyShareBtn.textContent = 'Copy';
  }, 1500);
});

hostCreateBtn.addEventListener('click', () => {
  sound.init();
  coop.connect({
    role: 'host',
    roomCode: draftHostCode,
    hostUrl: window.location.origin
  });
});

hostDeployBtn.addEventListener('click', () => {
  openCampaignMenu();
});

joinRoomBtn.addEventListener('click', () => {
  sound.init();
  const code = joinCodeInput.value.trim().toUpperCase();
  const url = joinHostInput.value.trim() || window.location.origin;
  if (!code) {
    setCoopStatus('Please enter the 4-character Room Code from Player 1.', true);
    return;
  }
  coop.connect({
    role: 'guest',
    roomCode: code,
    hostUrl: url
  });
});

campaignMainMenuBtn.addEventListener('click', showMainMenu);
startBtn.addEventListener('click', () => showHaltBriefing(selectedMissionIndex));
haltBeginBtn.addEventListener('click', () => launchMission(selectedMissionIndex));
haltBackBtn.addEventListener('click', openCampaignMenu);
unlockAllBtn.addEventListener('click', () => {
  campaign.unlockAll();
  renderCampaignMenu();
});

pauseResumeBtn.addEventListener('click', resumeFromPause);
if (pauseUnstuckBtn) {
  pauseUnstuckBtn.addEventListener('click', () => {
    pauseScreen.classList.add('hidden');
    gameState = 'PLAYING';
    syncTouchControlsVisibility();
    performSafeTeleport();
    if (!isTouchControlsEnabled()) {
      requestLockSafe();
    }
  });
}
pauseControlsBtn.addEventListener('click', () => openControlsScreen('PAUSED', 'controls'));
pauseRestartBtn.addEventListener('click', () => launchMission(campaign.activeIndex));
pauseMissionsBtn.addEventListener('click', openCampaignMenu);
pauseMainMenuBtn.addEventListener('click', showMainMenu);
if (pauseFinalEpBtn) {
  pauseFinalEpBtn.addEventListener('click', () => {
    if (coop.isGuest() || FINAL_EPISODE_INDEX < 0) return;
    if (!campaign.isFinalEpisodeUnlocked()) {
      campaign.toggleFinalEpisodeTestUnlock();
    }
    pauseScreen.classList.add('hidden');
    launchMission(FINAL_EPISODE_INDEX);
  });
}
pauseSkipBtn.addEventListener('click', () => {
  const isFinalEp = Boolean(campaign.activeMission && campaign.activeMission.isFinalEpisode);
  if (coop.isGuest() || (coop.isCoop() && !isFinalEp)) return;
  pauseScreen.classList.add('hidden');
  campaign.forceCompleteMission();
});

nextMissionBtn.addEventListener('click', () => showHaltBriefing(selectedMissionIndex));
restartBtn.addEventListener('click', () => launchMission(campaign.activeIndex));
campaignBtn.addEventListener('click', openCampaignMenu);
endMainMenuBtn.addEventListener('click', showMainMenu);

// --- Window & Input Listeners ---
window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  const maxDpr = displaySettings.quality === 'low' ? 1.0 : displaySettings.quality === 'medium' ? 1.5 : 2.0;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxDpr));
  renderer.setSize(window.innerWidth, window.innerHeight);
  syncTouchControlsVisibility();
});

// --- Mobile / Touch Multi-Touch Controls Wiring ---
if (touchJoyZone && touchJoyKnob) {
  const maxJoyR = 40;
  const updateJoyFromEvent = (e) => {
    const dx = e.clientX - touchInput.joyCenterX;
    const dy = e.clientY - touchInput.joyCenterY;
    const len = Math.hypot(dx, dy);
    const clamped = Math.min(len, maxJoyR);
    const nx = len > 0.001 ? (dx / len) * (clamped / maxJoyR) : 0;
    const ny = len > 0.001 ? (dy / len) * (clamped / maxJoyR) : 0;
    touchInput.moveX = nx;
    touchInput.moveY = ny;
    touchInput.sprint = clamped / maxJoyR > 0.82;
    touchJoyKnob.style.transform = `translate(${(nx * maxJoyR).toFixed(1)}px, ${(ny * maxJoyR).toFixed(1)}px)`;
  };

  touchJoyZone.addEventListener('pointerdown', (e) => {
    if (gameState !== 'PLAYING') return;
    e.preventDefault();
    sound.init();
    touchJoyZone.setPointerCapture?.(e.pointerId);
    const rect = touchJoyZone.getBoundingClientRect();
    touchInput.joyPointerId = e.pointerId;
    touchInput.joyCenterX = rect.left + rect.width * 0.5;
    touchInput.joyCenterY = rect.top + rect.height * 0.5;
    updateJoyFromEvent(e);
  });

  touchJoyZone.addEventListener('pointermove', (e) => {
    if (e.pointerId !== touchInput.joyPointerId) return;
    e.preventDefault();
    updateJoyFromEvent(e);
  });

  const endJoy = (e) => {
    if (e.pointerId !== touchInput.joyPointerId) return;
    touchInput.joyPointerId = null;
    touchInput.moveX = 0;
    touchInput.moveY = 0;
    touchInput.sprint = false;
    touchJoyKnob.style.transform = 'translate(0px, 0px)';
  };
  touchJoyZone.addEventListener('pointerup', endJoy);
  touchJoyZone.addEventListener('pointercancel', endJoy);
}

if (touchLookZone) {
  touchLookZone.addEventListener('pointerdown', (e) => {
    if (gameState !== 'PLAYING' || touchInput.lookPointerId !== null) return;
    e.preventDefault();
    sound.init();
    touchLookZone.setPointerCapture?.(e.pointerId);
    touchInput.lookPointerId = e.pointerId;
    touchInput.lookLastX = e.clientX;
    touchInput.lookLastY = e.clientY;
  });

  touchLookZone.addEventListener('pointermove', (e) => {
    if (e.pointerId !== touchInput.lookPointerId || gameState !== 'PLAYING') return;
    e.preventDefault();
    const dx = e.clientX - touchInput.lookLastX;
    const dy = e.clientY - touchInput.lookLastY;
    touchInput.lookLastX = e.clientX;
    touchInput.lookLastY = e.clientY;
    const sens = player.drawing ? 0.0042 : 0.0062;
    camState.yaw -= dx * sens;
    camState.pitch = Math.max(-0.52, Math.min(0.88, camState.pitch + dy * sens));
  });

  const endLook = (e) => {
    if (e.pointerId !== touchInput.lookPointerId) return;
    touchInput.lookPointerId = null;
  };
  touchLookZone.addEventListener('pointerup', endLook);
  touchLookZone.addEventListener('pointercancel', endLook);
}

if (tbtnBow) {
  tbtnBow.addEventListener('pointerdown', (e) => {
    if (gameState !== 'PLAYING') return;
    e.preventDefault();
    e.stopPropagation();
    sound.init();
    if (campaign.activeMission && campaign.activeMission.knifeOnly) {
      performKnifeThrow();
      return;
    }
    setWeapon('bow');
    if (player.arrows > 0 && stamina.canUse()) {
      touchInput.bowPointerId = e.pointerId;
      tbtnBow.setPointerCapture?.(e.pointerId);
      tbtnBow.classList.add('active');
      player.drawing = true;
      player.drawTime = 0;
      sound.playBowDraw();
    } else if (player.arrows <= 0) {
      pushFeed('Out of arrows — use Knife or refill at an arrow crate!', 'warn');
    }
  });

  const releaseTouchBow = (e) => {
    if (e.pointerId !== touchInput.bowPointerId) return;
    touchInput.bowPointerId = null;
    tbtnBow.classList.remove('active');
    if (gameState === 'PLAYING' && player.drawing) {
      const power = Math.min(1, 0.25 + player.drawTime / 0.85);
      player.drawing = false;
      player.drawTime = 0;
      if (player.arrows > 0) {
        player.arrows--;
        stats.shotsFired++;
        campaign.recordArrowFired();
        player.yaw = camState.yaw + Math.PI;
        will.root.rotation.y = player.yaw;
        const { origin, shotDir } = computeAimRay(true);
        will.triggerBowRelease();
        weapons.fireArrow(origin, shotDir, power, player.pos);
        broadcastWeapon('arrow', origin, shotDir, power);
        updateWeaponUI();
      }
    }
  };
  tbtnBow.addEventListener('pointerup', releaseTouchBow);
  tbtnBow.addEventListener('pointercancel', releaseTouchBow);
}

const bindTouchTap = (el, fn) => {
  if (!el) return;
  el.addEventListener('pointerdown', (e) => {
    if (gameState !== 'PLAYING') return;
    e.preventDefault();
    e.stopPropagation();
    sound.init();
    fn();
  });
};

bindTouchTap(tbtnPause, openPauseMenu);
bindTouchTap(tbtnKnife, performKnifeThrow);
bindTouchTap(tbtnInteract, tryInteract);
bindTouchTap(tbtnSense, toggleRangerSense);
bindTouchTap(tbtnStealth, () => {
  if (!player.mounted) player.crouched = !player.crouched;
});
bindTouchTap(tbtnHood, () => {
  player.hoodUp = !player.hoodUp;
  will.setHoodUp(player.hoodUp);
  pushFeed(player.hoodUp ? 'Ranger Hood pulled up (+Stealth)' : 'Ranger Hood lowered', player.hoodUp ? 'sense' : '');
});
bindTouchTap(tbtnTug, () => {
  if (!tryMountToggle()) {
    if (tug.whistle(player.pos)) {
      pushFeed('Whistled for Tug — your shaggy pony is galloping to you!', 'gold');
    }
  }
});
bindTouchTap(tbtnJump, () => {
  if (player.mounted) {
    tug.jump();
  } else if (!player.airborne) {
    player.velY = 7.4;
    player.airborne = true;
    player.crouched = false;
  }
});

document.addEventListener('pointerlockchange', () => {
  const wasLocked = camState.pointerLocked;
  camState.pointerLocked = document.pointerLockElement === renderer.domElement;
  // Pressing Esc exits pointer lock first -> open Pause Menu cleanly so returning to Main Menu is 1 click!
  if (wasLocked && !camState.pointerLocked && gameState === 'PLAYING') {
    openPauseMenu();
  }
});

renderer.domElement.addEventListener('mousedown', (e) => {
  if (gameState !== 'PLAYING') return;
  sound.init();
  if (!camState.pointerLocked) {
    requestLockSafe();
  }

  if (e.button === 0) {
    // Mission 8: Saxe Knife Challenge disables Longbow draw
    if (campaign.activeMission && campaign.activeMission.knifeOnly) {
      performKnifeThrow();
      return;
    }
    // Left Click (Hold): Draw & Shoot Longbow (zooms in cleanly; or throw knife if Knife slot is active)
    if (player.weapon === 'bow') {
      if (player.arrows > 0 && stamina.canUse()) {
        player.drawing = true;
        player.drawTime = 0;
        sound.playBowDraw();
      } else if (player.arrows <= 0) {
        pushFeed(`Out of arrows — throw a Saxe Knife [${controls.getLabel('throwKnife', true)}] or find an arrow crate!`, 'warn');
      }
    } else {
      performKnifeThrow();
    }
  } else if (e.button === 2) {
    // Right Click: Instant Throw Saxe Knife!
    performKnifeThrow();
  }
});

window.addEventListener('mouseup', (e) => {
  if (gameState !== 'PLAYING') return;
  if (e.button === 0 && player.drawing) {
    const power = Math.min(1, 0.25 + player.drawTime / 0.85);
    player.drawing = false;
    player.drawTime = 0;
    if (player.arrows > 0) {
      player.arrows--;
      campaign.recordArrowFired();
      player.yaw = camState.yaw + Math.PI;
      will.root.rotation.y = player.yaw;
      const { origin, shotDir } = computeAimRay(true);
      will.triggerBowRelease();
      weapons.fireArrow(origin, shotDir, power, player.pos);
      broadcastWeapon('arrow', origin, shotDir, power);
      updateWeaponUI();
    }
  } else if (e.button === 2) {
    player.rightAiming = false;
  }
});

window.addEventListener('contextmenu', (e) => e.preventDefault());

window.addEventListener('mousemove', (e) => {
  if (gameState !== 'PLAYING') return;
  if (!camState.pointerLocked && e.buttons === 0) return;
  const sens = player.drawing || player.rightAiming ? 0.0016 : 0.0024;
  camState.yaw -= e.movementX * sens;
  camState.pitch = Math.max(-0.52, Math.min(0.88, camState.pitch + e.movementY * sens));
});

window.addEventListener('wheel', () => {
  if (gameState !== 'PLAYING') return;
  setWeapon(player.weapon === 'bow' ? 'knife' : 'bow');
});

window.addEventListener('keydown', (e) => {
  const code = e.code;

  // Handle click-to-rebind capture inside Controls menu
  if (listeningAction && !controlsScreen.classList.contains('hidden')) {
    e.preventDefault();
    if (code === 'Escape') {
      listeningAction = null;
      renderKeybindMenu();
      return;
    }
    const targetAction = listeningAction;
    listeningAction = null;
    const { duplicates } = controls.setBinding(targetAction, code);
    const warn =
      duplicates.length > 0
        ? `Duplicate key [${formatKeyCode(code)}]: also bound to ${duplicates.join(', ')}.`
        : '';
    renderKeybindMenu(warn);
    return;
  }

  keys[code] = true;

  // Don't hijack typing inside Co-op text inputs
  if (document.activeElement && document.activeElement.tagName === 'INPUT') {
    return;
  }

  if (code === 'Escape' || code === 'KeyP') {
    if (!controlsScreen.classList.contains('hidden')) {
      closeControlsScreen();
      return;
    }
    if (gameState === 'PLAYING') {
      openPauseMenu();
      return;
    } else if (gameState === 'PAUSED') {
      resumeFromPause();
      return;
    }
  }

  if (gameState !== 'PLAYING') return;

  // F9 debug failsafe: Skip / Complete Mission cleanly (Singleplayer, or Host backup on Final Episode)
  const isFinalEpHot = Boolean(campaign.activeMission && campaign.activeMission.isFinalEpisode);
  if (code === 'F9' && (!coop.isCoop() || (coop.isHost() && isFinalEpHot))) {
    e.preventDefault();
    campaign.forceCompleteMission();
    return;
  }

  if (controls.matchesKey('equipBow', code)) {
    if (campaign.activeMission && campaign.activeMission.knifeOnly) {
      pushFeed('Mission 8 Challenge: Saxe Knives & stealth takedowns only!', 'warn');
    } else {
      setWeapon('bow');
    }
  }
  if (controls.matchesKey('equipKnife', code)) setWeapon('knife');
  if (controls.matchesKey('throwKnife', code)) performKnifeThrow();
  if (controls.matchesKey('throwPebble', code)) performPebbleThrow();
  if (controls.matchesKey('rangerSense', code)) toggleRangerSense();
  if (controls.matchesKey('campaignMap', code) && !coop.isGuest()) openCampaignMenu();
  if (controls.matchesKey('crouch', code)) {
    if (!player.mounted) {
      player.crouched = !player.crouched;
    }
  }
  if (controls.matchesKey('toggleHood', code)) {
    player.hoodUp = !player.hoodUp;
    will.setHoodUp(player.hoodUp);
    pushFeed(
      player.hoodUp ? 'Ranger Hood pulled up (+Stealth Camouflage)' : 'Ranger Hood lowered',
      player.hoodUp ? 'sense' : ''
    );
  }
  if (controls.matchesKey('whistleTug', code)) {
    if (tug.whistle(player.pos)) {
      pushFeed('Whistled for Tug — your shaggy pony is galloping to you!', 'gold');
    } else if (player.mounted) {
      pushFeed('You are already riding Tug', '');
    }
  }
  if (controls.matchesKey('mountTug', code)) tryMountToggle();
  if (controls.matchesKey('interact', code)) tryInteract();
  if (controls.matchesKey('cycleTime', code) && !coop.isGuest()) {
    world.advanceTimePreset();
    pushFeed(`Time shifted to ${world.getTimeLabel()}`, '');
  }
  if (controls.matchesKey('jump', code)) {
    e.preventDefault();
    if (player.mounted) {
      tug.jump();
    } else if (!player.airborne) {
      player.velY = 7.4;
      player.airborne = true;
      player.crouched = false;
    }
  }
});

window.addEventListener('keyup', (e) => {
  keys[e.code] = false;
});

// --- Update Functions ---
function updatePlayer(dt) {
  player.throwCooldown = Math.max(0, player.throwCooldown - dt);

  const forward = new THREE.Vector3(-Math.sin(camState.yaw), 0, -Math.cos(camState.yaw));
  const right = new THREE.Vector3(Math.cos(camState.yaw), 0, -Math.sin(camState.yaw));
  const inputDir = new THREE.Vector3();
  if (controls.isHeld('moveForward', keys)) inputDir.add(forward);
  if (controls.isHeld('moveBack', keys)) inputDir.sub(forward);
  if (controls.isHeld('moveRight', keys)) inputDir.add(right);
  if (controls.isHeld('moveLeft', keys)) inputDir.sub(right);
  if (Math.hypot(touchInput.moveX, touchInput.moveY) > 0.12) {
    inputDir.addScaledVector(right, touchInput.moveX);
    inputDir.addScaledVector(forward, -touchInput.moveY);
  }
  if (inputDir.lengthSq() > 0.001) inputDir.normalize();

  if (keys['KeyJ']) camState.yaw += dt * 1.8;
  if (keys['KeyL']) camState.yaw -= dt * 1.8;

  const isFinalEp = Boolean(campaign.activeMission && campaign.activeMission.isFinalEpisode);
  const tonicDrainMult = player.staminaTonicActive ? 0.65 : 1.0;
  if (player.drawing) {
    player.drawTime = Math.min(1.2, player.drawTime + dt);
    const drawDrain = (player.drawTime > 0.8 ? 16 : 9) * (isFinalEp ? 0.5 : 1.0) * tonicDrainMult;
    stamina.drain(dt * drawDrain);
    if (!stamina.canUse()) {
      const power = Math.min(1, 0.25 + player.drawTime / 0.85);
      player.drawing = false;
      player.drawTime = 0;
      if (player.arrows > 0) {
        player.arrows--;
        stats.shotsFired++;
        campaign.recordArrowFired();
        const { origin, shotDir } = computeAimRay(true);
        will.triggerBowRelease();
        weapons.fireArrow(origin, shotDir, power, player.pos);
        broadcastWeapon('arrow', origin, shotDir, power);
        updateWeaponUI();
        pushFeed('Arms tired — arrow loosed!', 'warn');
      }
    }
  }

  const wantsSprint = controls.isHeld('sprint', keys) || touchInput.sprint;
  player.sprinting = false;

  if (player.mounted) {
    player.sprinting = wantsSprint && inputDir.lengthSq() > 0.01 && stamina.canUse();
    tug.updateMounted(dt, elapsed, world, inputDir, wantsSprint, stamina);
    player.pos.copy(tug.pos);
    player.speed = tug.speed;
    player.inBush = world.isInsideBush(player.pos.x, player.pos.z);

    const seatWorld = new THREE.Vector3();
    tug.model.seatAnchor.getWorldPosition(seatWorld);
    will.root.position.set(seatWorld.x, seatWorld.y - 0.52, seatWorld.z);
    const aiming = player.drawing || player.rightAiming;
    player.yaw = aiming ? camState.yaw + Math.PI : tug.yaw;
    will.root.rotation.y = player.yaw;
  } else {
    tug.updateUnmounted(dt, elapsed, world, player.pos);

    let targetSpeed = 0;
    if (inputDir.lengthSq() > 0.01) {
      const canSprint = wantsSprint && !player.crouched && !player.drawing && stamina.canUse();
      player.sprinting = canSprint;
      if (canSprint) {
        stamina.drain(dt * 19 * tonicDrainMult);
        targetSpeed = 8.4;
      } else if (player.crouched) {
        targetSpeed = 3.1;
      } else if (player.drawing) {
        targetSpeed = 2.6;
      } else {
        targetSpeed = 5.4;
      }

      if (!player.drawing && !player.rightAiming) {
        const desiredYaw = Math.atan2(inputDir.x, inputDir.z);
        let diff = desiredYaw - player.yaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        player.yaw += diff * Math.min(1, dt * 11);
      }
    }

    if (player.drawing || player.rightAiming) {
      const aimYaw = camState.yaw + Math.PI;
      let diff = aimYaw - player.yaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      player.yaw += diff * Math.min(1, dt * 15);
    }

    player.speed += (targetSpeed - player.speed) * Math.min(1, dt * 10);
    player.pos.x += inputDir.x * player.speed * dt;
    player.pos.z += inputDir.z * player.speed * dt;

    const groundY = getTerrainHeight(player.pos.x, player.pos.z);
    if (player.airborne || player.pos.y > groundY + 0.04) {
      player.velY -= 20.5 * dt;
      player.pos.y += player.velY * dt;
      if (player.pos.y <= groundY) {
        player.pos.y = groundY;
        player.velY = 0;
        player.airborne = false;
      }
    } else {
      player.pos.y = groundY;
    }

    world.resolveCollisions(player.pos, 0.44, player.pos.y, player.airborne);
    player.inBush = world.isInsideBush(player.pos.x, player.pos.z);

    will.root.position.copy(player.pos);
    will.root.rotation.y = player.yaw;

    // Soft procedural grass/pine footsteps + crisp snow footprints on Skandian Coast!
    if (!player.airborne && player.speed > 0.7) {
      footstepTimer += dt;
      const interval = player.sprinting ? 0.31 : player.crouched ? 0.56 : 0.43;
      if (footstepTimer >= interval) {
        footstepTimer = 0;
        sound.playFootstep(player.crouched, player.sprinting);
      }

      if (world.mapId === 'skandia') {
        snowTrackTimer += dt * player.speed;
        if (snowTrackTimer > 1.15) {
          snowTrackTimer = 0;
          world.addDynamicTrack(player.pos.x, player.pos.z, player.yaw, false, true);
        }
      }
    }
  }

  const tonicRegenMult = player.staminaTonicActive ? 1.55 : 1.0;
  stamina.update((isFinalEp ? dt * 1.9 : dt) * tonicRegenMult);

  const regenDelay = isFinalEp ? 2.5 : 7.5;
  const regenRate = isFinalEp ? 12.0 : 2.8;
  if (player.hp < player.maxHp && elapsed - player.lastHitTime > regenDelay) {
    player.hp = Math.min(player.maxHp, player.hp + dt * regenRate);
  }

  const drawRatio = player.drawing ? Math.min(1, player.drawTime / 0.85) : 0;
  const isAiming = player.drawing || player.rightAiming;
  will.updateAnimation({
    dt,
    speed: player.speed,
    crouched: player.crouched,
    mounted: player.mounted,
    weapon: player.weapon,
    aiming: isAiming,
    drawAmount: drawRatio,
    aimPitch: camState.pitch,
    time: elapsed
  });
}

function updateCamera(dt) {
  const isAiming = player.drawing || player.rightAiming;
  const targetZoom = isAiming ? 1 : 0;
  camState.zoomBlend += (targetZoom - camState.zoomBlend) * Math.min(1, dt * 10);

  const targetFov = 60 - camState.zoomBlend * (player.weapon === 'bow' ? 22 : 12);
  camera.fov += (targetFov - camera.fov) * Math.min(1, dt * 10);
  camera.updateProjectionMatrix();

  const baseDist = player.mounted ? 6.6 : 4.9;
  const aimDist = player.mounted ? 2.8 : 2.35;
  const dist = baseDist * (1 - camState.zoomBlend) + aimDist * camState.zoomBlend;

  const baseHeight = player.mounted ? 2.65 : player.crouched ? 1.35 : 1.75;
  const shoulderOffset = 0.25 + camState.zoomBlend * 0.62;

  const focus = new THREE.Vector3(player.pos.x, player.pos.y + baseHeight, player.pos.z);
  const horiz = Math.cos(camState.pitch) * dist;
  const vert = Math.sin(camState.pitch) * dist;

  const rightVec = new THREE.Vector3(Math.cos(camState.yaw), 0, -Math.sin(camState.yaw));
  const desiredCamPos = new THREE.Vector3(
    focus.x + Math.sin(camState.yaw) * horiz + rightVec.x * shoulderOffset,
    focus.y + vert,
    focus.z + Math.cos(camState.yaw) * horiz + rightVec.z * shoulderOffset
  );

  const camGround = getTerrainHeight(desiredCamPos.x, desiredCamPos.z) + 0.45;
  if (desiredCamPos.y < camGround) desiredCamPos.y = camGround;

  const lookTarget = focus
    .clone()
    .addScaledVector(rightVec, shoulderOffset * 0.65)
    .add(
      new THREE.Vector3(
        -Math.sin(camState.yaw) * Math.cos(camState.pitch),
        -Math.sin(camState.pitch),
        -Math.cos(camState.yaw) * Math.cos(camState.pitch)
      ).multiplyScalar(14)
    );

  const smooth = Math.min(1, dt * 14);
  camState.currentPos.lerp(desiredCamPos, smooth);
  camState.currentLook.lerp(lookTarget, smooth);

  camera.position.copy(camState.currentPos);
  camera.lookAt(camState.currentLook);
}

function projectWorldToScreen(worldPos, yOff = 2.2) {
  const target = worldPos.clone().add(new THREE.Vector3(0, yOff, 0));
  const projected = target.project(camera);
  const isBehind = projected.z > 1;
  let sx = (projected.x * 0.5 + 0.5) * window.innerWidth;
  let sy = (-projected.y * 0.5 + 0.5) * window.innerHeight;
  if (isBehind) {
    sx = window.innerWidth - sx;
    sy = window.innerHeight - 70;
  }
  sx = Math.max(58, Math.min(window.innerWidth - 58, sx));
  sy = Math.max(98, Math.min(window.innerHeight - 92, sy));
  return { sx, sy };
}

function updateWaypointProjection(waypoint, remainingTargets = []) {
  if (!waypoint || !waypoint.pos) {
    waypointMarker.classList.add('hidden');
  } else {
    const dist = Math.round(player.pos.distanceTo(waypoint.pos));
    const { sx, sy } = projectWorldToScreen(waypoint.pos, 2.2);
    waypointMarker.classList.remove('hidden');
    waypointMarker.style.left = `${sx.toFixed(1)}px`;
    waypointMarker.style.top = `${sy.toFixed(1)}px`;
    wpLabelEl.textContent = waypoint.label;
    wpDistEl.textContent = `${dist}m`;
  }

  // Highlight last 1-2 remaining enemies with subtle teal compass pulses (avoiding exact duplicate of primary waypoint!)
  const extras = (remainingTargets || []).filter(
    (t) => !waypoint || !waypoint.pos || t.pos.distanceTo(waypoint.pos) > 2.2
  );
  for (let i = 0; i < targetMarkers.length; i++) {
    const el = targetMarkers[i];
    const t = extras[i];
    if (!el) continue;
    if (!t) {
      el.classList.add('hidden');
    } else {
      const dist = Math.round(player.pos.distanceTo(t.pos));
      const { sx, sy } = projectWorldToScreen(t.pos, 2.6);
      el.classList.remove('hidden');
      el.style.left = `${sx.toFixed(1)}px`;
      el.style.top = `${sy.toFixed(1)}px`;
      el.querySelector('.tc-text').textContent = `${t.label} · ${dist}m`;
    }
  }
}

function sendCoopTick(dt, stealthInfo, missionInfo) {
  if (!coop.isCoop() || !coop.peerConnected) return;
  coop.syncTimer += dt;
  if (coop.syncTimer < 0.05) return; // 20 Hz clean LAN sync
  coop.syncTimer = 0;

  const drawRatio = player.drawing ? Math.min(1, player.drawTime / 0.85) : 0;
  const isAiming = player.drawing || player.rightAiming;
  const myPlayer = {
    x: +player.pos.x.toFixed(2),
    y: +player.pos.y.toFixed(2),
    z: +player.pos.z.toFixed(2),
    yaw: +player.yaw.toFixed(2),
    speed: +player.speed.toFixed(2),
    crouched: player.crouched,
    hoodUp: player.hoodUp,
    mounted: player.mounted,
    weapon: player.weapon,
    aiming: isAiming,
    drawAmount: +drawRatio.toFixed(2),
    aimPitch: +camState.pitch.toFixed(3),
    cloakBlend: +stealthInfo.cloakBlend.toFixed(2),
    inBush: player.inBush,
    sprinting: player.sprinting,
    alive: player.alive
  };
  const myTug = {
    x: +tug.pos.x.toFixed(2),
    y: +tug.pos.y.toFixed(2),
    z: +tug.pos.z.toFixed(2),
    yaw: +tug.yaw.toFixed(2),
    speed: +tug.speed.toFixed(2),
    airborne: tug.airborne
  };

  if (coop.isHost()) {
    const dousedFires = [];
    world.campfires.forEach((cf, i) => {
      if (cf.extinguished) dousedFires.push(i);
    });
    coop.send({
      type: 'world_sync',
      hostName: localPlayerName,
      hostPlayer: myPlayer,
      hostTug: myTug,
      timeOfDay: +world.timeOfDay.toFixed(4),
      windStrength: +world.windStrength.toFixed(2),
      wx: +world.windDir.x.toFixed(3),
      wy: +world.windDir.y.toFixed(3),
      bandits: bandits.serializeSnapshot(),
      mission: {
        timer: campaign.timerRemaining,
        objectives: missionInfo.objectives,
        waypoint: missionInfo.waypoint
          ? {
              x: +missionInfo.waypoint.pos.x.toFixed(2),
              y: +missionInfo.waypoint.pos.y.toFixed(2),
              z: +missionInfo.waypoint.pos.z.toFixed(2),
              label: missionInfo.waypoint.label
            }
          : null,
        remainingTargets: Array.isArray(missionInfo.remainingTargets)
          ? missionInfo.remainingTargets.slice(0, 2).map((t) => ({
              x: +t.pos.x.toFixed(2),
              y: +t.pos.y.toFixed(2),
              z: +t.pos.z.toFixed(2),
              label: t.label
            }))
          : [],
        dousedFires,
        villager: campaign.villager
          ? {
              x: +campaign.villager.pos.x.toFixed(2),
              y: +campaign.villager.pos.y.toFixed(2),
              z: +campaign.villager.pos.z.toFixed(2),
              freed: campaign.villager.freed
            }
          : null,
        bridgeDropped: Boolean(world.lookoutBridge && world.lookoutBridge.dropped),
        beaconLit: Boolean(world.warningBeacon && world.warningBeacon.lit),
        oilPlaced: Boolean(world.burningBridge && world.burningBridge.oilPlaced),
        burningCollapsed: Boolean(world.burningBridge && world.burningBridge.collapsed),
        disabledTargets: world.missionShootTargets.filter((t) => t.hit).map((t) => t.id),
        litSignalBeacons: Array.isArray(campaign.state.signalBeacons)
          ? campaign.state.signalBeacons.filter((b) => b.lit).map((b) => b.id)
          : [],
        messenger: campaign.messenger
          ? {
              x: +campaign.messenger.pos.x.toFixed(2),
              y: +campaign.messenger.pos.y.toFixed(2),
              z: +campaign.messenger.pos.z.toFixed(2),
              done: Boolean(campaign.messenger.done)
            }
          : null,
        runawayPony: campaign.runawayPony
          ? {
              x: +campaign.runawayPony.pos.x.toFixed(2),
              y: +campaign.runawayPony.pos.y.toFixed(2),
              z: +campaign.runawayPony.pos.z.toFixed(2),
              calmed: Boolean(campaign.runawayPony.calmed)
            }
          : null,
        chartStolen: Boolean(campaign.state.chartStolen),
        disarmedSnares: Array.isArray(campaign.state.snares)
          ? campaign.state.snares.filter((s) => s.disarmed).map((s) => s.id)
          : [],
        extinguishedLanterns: Array.isArray(campaign.state.wallLanterns)
          ? campaign.state.wallLanterns.filter((l) => l.extinguished).map((l) => l.id)
          : [],
        rockslideTriggered: Boolean(world.rockslideState && world.rockslideState.triggered),
        recoveredCrates: Array.isArray(campaign.state.supplyCrates)
          ? campaign.state.supplyCrates.filter((c) => c.recovered).map((c) => c.id)
          : [],
        clearedCheckpoints: Array.isArray(campaign.state.checkpoints)
          ? campaign.state.checkpoints.filter((cp) => cp.cleared).map((cp) => cp.id)
          : [],
        collectedCharters: Array.isArray(campaign.state.charters)
          ? campaign.state.charters.filter((ch) => ch.collected).map((ch) => ch.id)
          : [],
        extractionVisible: Boolean(campaign.extractionMarker && campaign.extractionMarker.visible)
      }
    });
  } else if (coop.isGuest()) {
    coop.send({
      type: 'peer_state',
      playerName: localPlayerName,
      player: myPlayer,
      pony: myTug
    });
  }
}

function updateHUD(stealthInfo, missionInfo) {
  const visPct = stealthInfo.visibilityPct;
  const openAmt = stealthInfo.anySpotted ? 1 : Math.min(1, visPct / 100);
  const topY = 21 - openAmt * 17;
  const botY = 23 + openAmt * 17;
  eyeClipPath.setAttribute('d', `M6 22 Q40 ${topY.toFixed(1)} 74 22 Q40 ${botY.toFixed(1)} 6 22 Z`);
  eyeSlit.style.opacity = String(Math.max(0, 1 - openAmt * 2.4));

  visibilityPctEl.textContent = `${visPct}%`;
  visibilityBarFill.style.width = `${visPct}%`;
  coverLabelEl.textContent = stealthInfo.coverLabel;

  if (stealthInfo.anySpotted || visPct >= 95) {
    eyeOutline.setAttribute('stroke', '#ff544a');
    eyeIris.setAttribute('fill', '#e6423a');
    visibilityBarFill.style.background = 'linear-gradient(90deg, #d94138, #ff6c63)';
    stealthLabel.textContent = 'ALERTED';
    stealthLabel.style.color = '#ff7870';
    visibilityPctEl.style.color = '#ff8b84';
  } else if (stealthInfo.anySuspicious || visPct >= 52) {
    eyeOutline.setAttribute('stroke', '#f2c94c');
    eyeIris.setAttribute('fill', '#e8be43');
    visibilityBarFill.style.background = 'linear-gradient(90deg, #d6a431, #f5d36c)';
    stealthLabel.textContent = stealthInfo.anySuspicious ? 'SUSPICIOUS' : 'EXPOSED';
    stealthLabel.style.color = '#f5d36c';
    visibilityPctEl.style.color = '#f5d36c';
  } else if (stealthInfo.isUnseen) {
    eyeOutline.setAttribute('stroke', '#82de94');
    eyeIris.setAttribute('fill', '#6cc97e');
    visibilityBarFill.style.background = 'linear-gradient(90deg, #4fa860, #88e69a)';
    stealthLabel.textContent = stealthInfo.deepBrushGhost ? 'UNSEEN · GHOST' : 'UNSEEN';
    stealthLabel.style.color = '#9cf0ab';
    visibilityPctEl.style.color = '#9cf0ab';
  } else {
    eyeOutline.setAttribute('stroke', '#a8bfa2');
    eyeIris.setAttribute('fill', '#7fa87a');
    visibilityBarFill.style.background = 'linear-gradient(90deg, #689968, #a6c99d)';
    stealthLabel.textContent = 'CONCEALED';
    stealthLabel.style.color = '#b8cfb2';
    visibilityPctEl.style.color = '#cfe0ca';
  }

  unseenLeaf.classList.toggle('glow', stealthInfo.isUnseen);
  const leafSway = Math.sin(elapsed * (1.8 + world.windStrength * 0.45)) * (3 + world.windStrength * 1.4);
  unseenLeaf.style.transform = stealthInfo.isUnseen
    ? `scale(1.06) rotate(${leafSway.toFixed(1)}deg)`
    : 'scale(0.85) rotate(0deg)';

  const vignetteStrength = stealthInfo.isUnseen
    ? Math.min(1, 0.42 + stealthInfo.cloakBlend * 0.58 + Math.sin(elapsed * 2.2) * 0.05)
    : 0;
  stealthVignette.style.opacity = vignetteStrength.toFixed(2);

  // Player Name & Co-op HUD pills
  if (coop.isCoop()) {
    if (playerNamePill) playerNamePill.classList.add('hidden');
    coopHudPill.classList.remove('hidden');
    const duo = coop.peerConnected ? `${localPlayerName} & ${coop.getPartnerName()}` : `${localPlayerName} · Waiting...`;
    coopHudPill.textContent = `Co-op ${coop.roomCode} · ${duo}`;
  } else {
    coopHudPill.classList.add('hidden');
    if (playerNamePill) {
      playerNamePill.classList.remove('hidden');
      playerNamePill.textContent = `Ranger: ${localPlayerName}`;
    }
  }

  // Minimal Objective Tracker (cached so DOM only updates when objective text/state changes!)
  const nextTrackerHtml = missionInfo.objectives
    .map((o) => `<li class="${o.done ? 'done' : ''}">${o.text}</li>`)
    .join('');
  if (nextTrackerHtml !== lastTrackerHtml) {
    lastTrackerHtml = nextTrackerHtml;
    trackerList.innerHTML = nextTrackerHtml;
  }

  if (campaign.timerRemaining !== null) {
    const t = Math.ceil(campaign.timerRemaining);
    const mm = Math.floor(t / 60).toString().padStart(2, '0');
    const ss = (t % 60).toString().padStart(2, '0');
    missionTimerEl.textContent = `${mm}:${ss}`;
    missionTimerEl.classList.remove('hidden');
    missionTimerEl.classList.toggle('urgent', t <= 18);
  } else {
    missionTimerEl.classList.add('hidden');
  }

  const boss = campaign.getBossState();
  if (boss) {
    bossBarWrap.classList.remove('hidden');
    bossNameEl.textContent = boss.name;
    bossHpText.textContent = `${boss.hp} / ${boss.maxHp}`;
    bossFill.style.width = `${((boss.hp / boss.maxHp) * 100).toFixed(1)}%`;
  } else {
    bossBarWrap.classList.add('hidden');
  }

  updateWaypointProjection(missionInfo.waypoint, missionInfo.remainingTargets || []);

  const drawRatio = player.drawing ? Math.min(1, player.drawTime / 0.85) : 0;
  const isAiming = player.drawing || player.rightAiming;
  const spread = isAiming ? 18 - drawRatio * 12 : 13 + Math.min(10, player.speed * 0.9);
  reticle.style.setProperty('--spread', `${spread.toFixed(1)}px`);
  reticle.classList.toggle('aiming', isAiming && player.weapon === 'bow');
  reticle.classList.toggle('full-draw', drawRatio >= 0.95);

  const camRight = new THREE.Vector3(Math.cos(camState.yaw), 0, -Math.sin(camState.yaw));
  const crossWind = world.windDir.x * camRight.x + world.windDir.y * camRight.z;
  const pipX = crossWind * world.windStrength * 6.5;
  windReticlePip.style.transform = `translate(${pipX.toFixed(1)}px, 16px)`;

  const windWorldAngle = Math.atan2(world.windDir.x, world.windDir.y);
  const relDeg = ((windWorldAngle - (camState.yaw + Math.PI)) * 180) / Math.PI;
  windArrowSvg.style.transform = `rotate(${relDeg.toFixed(0)}deg)`;
  windSpeedEl.textContent = `Wind ${world.windStrength.toFixed(1)}`;
  sound.setWindLevel(world.windStrength);

  const stamRatio = stamina.value / stamina.max;
  const circum = 113.1;
  stamArc.style.strokeDashoffset = String(circum * (1 - stamRatio));
  stamArc.classList.toggle('low', stamina.exhausted || stamRatio < 0.25);
  staminaWheel.classList.toggle('visible', stamRatio < 0.985 || player.drawing);

  const hpPct = (player.hp / player.maxHp) * 100;
  healthFill.style.width = `${hpPct.toFixed(1)}%`;
  healthFill.classList.toggle('low', hpPct < 35);
  healthVal.textContent = String(Math.ceil(player.hp));

  if (player.mounted) {
    badgeStance.textContent = tug.speed > 10 ? 'Galloping' : 'Mounted';
    badgeStance.className = 'pill pill-active';
  } else if (stealthInfo.deepBrushGhost) {
    badgeStance.textContent = 'Cloak Ghost';
    badgeStance.className = 'pill pill-active';
  } else if (stealthInfo.cloakBlend > 0.45) {
    badgeStance.textContent = 'Cloak Blended';
    badgeStance.className = 'pill pill-active';
  } else if (player.crouched) {
    badgeStance.textContent = 'Crouched';
    badgeStance.className = 'pill pill-active';
  } else if (player.sprinting) {
    badgeStance.textContent = 'Sprinting';
    badgeStance.className = 'pill';
  } else {
    badgeStance.textContent = 'Standing';
    badgeStance.className = 'pill';
  }

  const kHood = controls.getLabel('toggleHood');
  const kSense = controls.getLabel('rangerSense');
  const kWhistle = controls.getLabel('whistleTug');
  const kMount = controls.getLabel('mountTug');
  const kInteract = controls.getLabel('interact');

  badgeHood.textContent = player.hoodUp ? `Hood Up [${kHood}]` : `Hood Down [${kHood}]`;
  badgeHood.className = player.hoodUp ? 'pill pill-active' : 'pill pill-off';

  badgeSense.textContent = player.senseActive ? `Ranger Sense: ON [${kSense}]` : `Ranger Sense [${kSense}]`;
  badgeSense.className = player.senseActive ? 'pill pill-sense' : 'pill pill-off';

  const distTug = player.pos.distanceTo(tug.pos);
  if (player.mounted) {
    badgeHorse.textContent = `Riding Tug [${kMount} Dismount]`;
    badgeHorse.className = 'pill pill-active';
  } else if (tug.summoned) {
    badgeHorse.textContent = 'Tug Approaching...';
    badgeHorse.className = 'pill pill-active';
  } else {
    badgeHorse.textContent = `Tug (${Math.round(distTug)}m) [${kWhistle}]`;
    badgeHorse.className = 'pill pill-off';
  }

  timeBadge.textContent = world.getTimeLabel();
  banditCountEl.textContent = `Hostiles: ${bandits.getAliveCount()}`;
  if (badgeSupplies) {
    const supParts = [];
    if (player.healingDraughts > 0) supParts.push(`🧪 ${player.healingDraughts}`);
    if (player.staminaTonicActive) supParts.push('🍃 Tonic');
    if (supParts.length > 0) {
      badgeSupplies.textContent = supParts.join(' · ');
      badgeSupplies.classList.remove('hidden');
    } else {
      badgeSupplies.classList.add('hidden');
    }
  }
  arrowCountEl.textContent = String(player.arrows);
  knifeCountEl.textContent = String(player.knives);

  // Mission 8 Knife-Only anti-softlock: if 0 knives left in hand, recover furthest unreachable stray knife!
  if (campaign.activeMission && campaign.activeMission.knifeOnly && player.knives <= 0 && weapons.projectiles.length === 0) {
    const stray = weapons.stuckObjects.find((s) => s.retrievable);
    if (stray) {
      const wp = new THREE.Vector3();
      stray.mesh.getWorldPosition(wp);
      if (wp.distanceTo(player.pos) > 16) {
        weapons.retrieveKnife(stray);
        updateWeaponUI();
      }
    }
  }

  let promptMsg = '';
  const mPrompt = campaign.getInteractPrompt(player.pos, kInteract);
  if (mPrompt) {
    // Allow mission prompts both on foot AND mounted on Tug (e.g. Mission 9 oil flasks on bridge!)
    promptMsg = mPrompt.label;
  } else if (!player.mounted) {
    if (weapons.findNearestRetrievableKnife(player.pos, 3.6)) {
      promptMsg = `[${kInteract}] Retrieve Saxe Knife`;
    } else if (player.arrows < shop.getMaxArrowCap(campaign.activeMission) - 4 && world.arrowRefills.some((r) => player.pos.distanceTo(r.pos) < 3.4)) {
      promptMsg = `[${kInteract}] Refill Arrows (+14)`;
    } else if (distTug < 3.8) {
      promptMsg = `[${kMount}] Mount Tug`;
    }
  }
  if (promptMsg) {
    interactPrompt.textContent = promptMsg;
    interactPrompt.classList.remove('hidden');
  } else {
    interactPrompt.classList.add('hidden');
  }

  if (tbtnInteract) tbtnInteract.classList.toggle('highlight', Boolean(promptMsg));
  if (tbtnStealth) tbtnStealth.classList.toggle('active', player.crouched);
  if (tbtnHood) tbtnHood.classList.toggle('active', player.hoodUp);
  if (tbtnSense) tbtnSense.classList.toggle('active', player.senseActive);
  if (tbtnTug) tbtnTug.classList.toggle('active', player.mounted);
}

// --- Boot: Sync persisted progress, player name, badges, audio, display/quality & keybindings + check ?room=CODE Co-op invite link ---
selectedMissionIndex = Math.min(campaign.lastMissionIndex, campaign.unlockedCount - 1);
badges.reconcileFromCampaign(campaign, MISSIONS);
updateBadgeCountLabels();
updateShopBalanceUI();
setLocalPlayerName(localPlayerName);
applyQualitySettings(displaySettings.quality);
syncTouchControlsVisibility();
syncAudioControlsUI();
refreshDynamicKeyHints();
renderCampaignMenu();
const urlParams = new URLSearchParams(window.location.search);
const inviteRoom = urlParams.get('room');
if (inviteRoom) {
  openCoopLobby(inviteRoom);
}

// --- Desktop Performance Benchmark Hook (?bench=1 or window.runPerfBenchmark()) ---
let benchmarkActive = false;
async function launchPerfBenchmark(options = {}) {
  const mod = await import('./benchmark.js');
  return mod.runPerfBenchmark(
    {
      renderer,
      scene,
      camera,
      world,
      will,
      tug,
      bandits,
      hideAllOverlays,
      hud,
      setBenchmarkMode(active) {
        benchmarkActive = Boolean(active);
        if (!benchmarkActive) {
          gameState = 'MAIN_MENU';
          mainMenuScreen.classList.remove('hidden');
        }
      }
    },
    options
  );
}
window.runPerfBenchmark = launchPerfBenchmark;

if (urlParams.get('bench') === '1' || urlParams.get('bench') === 'true') {
  const framesParam = Number(urlParams.get('frames')) || 120;
  launchPerfBenchmark({
    sampleFrames: framesParam,
    report: urlParams.get('report') === '1',
    showcase: urlParams.get('showcase') === '1'
  });
}

// --- Singleton Main Loop (guaranteed single requestAnimationFrame instance!) ---
let lastTime = performance.now();
function animate(now) {
  animFrameId = requestAnimationFrame(animate);
  if (benchmarkActive) return;
  const dt = Math.min(0.05, Math.max(0.0001, (now - lastTime) / 1000));
  lastTime = now;
  elapsed += dt;

  if (gameState === 'PLAYING') {
    missionTime += dt;
    updatePlayer(dt);
    world.update(dt, elapsed, player.pos);

    let stealthInfo;
    let missionInfo;

    if (coop.isGuest()) {
      if (latestBanditSnapshot) {
        bandits.applyNetworkSnapshot(latestBanditSnapshot, dt, elapsed);
      }
      stealthInfo = bandits.computeLocalStealth(dt, player);
      missionInfo = lastSyncedMissionInfo;
    } else {
      const partnerState = coop.isHost() ? coop.getPartnerPlayerState() : null;
      stealthInfo = bandits.update(dt, elapsed, player, partnerState);
      missionInfo = campaign.update(
        dt,
        elapsed,
        player,
        tug,
        onPlayerDamage,
        {
          sense: controls.getLabel('rangerSense'),
          interact: controls.getLabel('interact')
        },
        stealthInfo.visibilityPct,
        partnerState
      );
    }

    will.setCloakCamouflage(stealthInfo.cloakBlend, stealthInfo.envColor, dt);
    weapons.update(dt, elapsed, player.pos);
    coop.updatePartnerVisuals(dt, elapsed);
    sendCoopTick(dt, stealthInfo, missionInfo);

    updateCamera(dt);
    updateHUD(stealthInfo, missionInfo);

    if (hitmarkerTimer > 0) {
      hitmarkerTimer -= dt;
      if (hitmarkerTimer <= 0) hitmarker.classList.remove('show');
    }
    if (damageFlashTimer > 0) {
      damageFlashTimer -= dt;
      if (damageFlashTimer <= 0) damageFlash.style.opacity = '0';
    }
    renderer.render(scene, camera);
    if (awaitingFirstMissionFrame && world.terrainMesh && Number.isFinite(player.pos.x) && Number.isFinite(player.pos.z)) {
      clearMapWatchdog();
    }
  } else if (gameState === 'PAUSED' || gameState === 'ENDED') {
    // Pause heavy 3D shadow rendering underneath blurred modal overlays so buttons respond instantaneously!
    if (!pausedRenderedOnce) {
      pausedRenderedOnce = true;
      renderer.render(scene, camera);
    }
  } else {
    world.update(dt * 0.4, elapsed, LANDMARKS.village);
    const orbitA = elapsed * 0.14;
    const vx = LANDMARKS.village.x + 12 + Math.cos(orbitA) * 16;
    const vz = LANDMARKS.village.z - 8 + Math.sin(orbitA) * 16;
    camera.position.set(vx, getTerrainHeight(vx, vz) + 7.5, vz);
    camera.lookAt(LANDMARKS.ruins.x, 3, LANDMARKS.ruins.z);
    renderer.render(scene, camera);
  }
}

if (animFrameId === null) {
  animFrameId = requestAnimationFrame(animate);
}
