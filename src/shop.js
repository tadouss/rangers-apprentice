/**
 * Ranger Shop & Currency (Ranger Marks) persisted in localStorage.
 * Handles mission/first-clear/daily-stipend rewards, supply purchases,
 * and applying carried reserves to mission starts & respawns.
 */

export const SHOP_STORAGE_KEY = 'rangers_apprentice_shop_v1';

export const DEFAULT_STARTING_COINS = 50;
export const DAILY_STIPEND_AMOUNT = 60;
export const PURCHASE_COOLDOWN_MS = 280;

export const SHOP_CAPS = {
  bonusArrows: 60,
  quiverLevel: 3,
  bonusKnives: 15,
  healingDraughts: 5,
  staminaTonics: 5
};

export const SHOP_ITEMS = [
  {
    id: 'arrows_15',
    category: 'Arrow Bundles',
    icon: '🏹',
    title: 'Fletched Arrow Bundle',
    subtitle: '+15 Reserve Arrows',
    description: 'Adds 15 ash-shaft Longbow arrows to your mission reserve (max +60).',
    price: 30,
    effect: { type: 'bonusArrows', amount: 15 }
  },
  {
    id: 'arrows_30',
    category: 'Arrow Bundles',
    icon: '🎯',
    title: 'War Quiver Bundle',
    subtitle: '+30 Reserve Arrows',
    description: 'A heavy double-sheaf of 30 Longbow arrows for extended sieges and boss fights.',
    price: 55,
    effect: { type: 'bonusArrows', amount: 30 }
  },
  {
    id: 'quiver_upgrade',
    category: 'Arrow Bundles',
    icon: '🎒',
    title: 'Reinforced Quiver',
    subtitle: 'Permanent +10 Starting Arrows',
    description: 'Permanently boosts starting arrows and quiver capacity by +10 on every mission (up to Lv. 3).',
    price: 80,
    priceStep: 40,
    effect: { type: 'quiverLevel', amount: 1 }
  },
  {
    id: 'knives_5',
    category: 'Throwing Knife Packs',
    icon: '🗡️',
    title: 'Saxe Knife Pack',
    subtitle: '+5 Reserve Knives',
    description: 'Adds 5 balanced Saxe throwing knives to your belt reserve (works in Mission 8 too; max +15).',
    price: 35,
    effect: { type: 'bonusKnives', amount: 5 }
  },
  {
    id: 'knives_10',
    category: 'Throwing Knife Packs',
    icon: '⚔️',
    title: 'Master Knife Roll',
    subtitle: '+10 Reserve Knives',
    description: 'A stitched leather bandolier carrying 10 forged Saxe knives into your next operation.',
    price: 65,
    effect: { type: 'bonusKnives', amount: 10 }
  },
  {
    id: 'healing_draught',
    category: 'Field Supplies',
    icon: '🧪',
    title: 'Healing Draught',
    subtitle: '+1 Auto-Heal Charge (+45 HP)',
    description: 'Automatically restores +45 HP when Will drops below 45% health in combat (max 5 charges).',
    price: 40,
    effect: { type: 'healingDraughts', amount: 1 }
  },
  {
    id: 'stamina_tonic',
    category: 'Field Supplies',
    icon: '🍃',
    title: 'Ranger Stamina Tonic',
    subtitle: '+1 Mission Endurance Charge',
    description: 'Grants +55% stamina regen and -35% bow draw & sprint stamina drain for the full mission (max 5).',
    price: 35,
    effect: { type: 'staminaTonics', amount: 1 }
  }
];

export function getTodayDateKey(now = new Date()) {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getDefaultState() {
  return {
    coins: DEFAULT_STARTING_COINS,
    totalEarned: DEFAULT_STARTING_COINS,
    inventory: {
      bonusArrows: 0,
      quiverLevel: 0,
      bonusKnives: 0,
      healingDraughts: 0,
      staminaTonics: 0
    },
    claimedMaps: [],
    claimedFinale: false,
    claimedMissionIds: [],
    lastStipendDate: ''
  };
}

export class ShopManager {
  constructor(storage = null) {
    this.storage = storage || (typeof localStorage !== 'undefined' ? localStorage : null);
    const def = getDefaultState();
    this.coins = def.coins;
    this.totalEarned = def.totalEarned;
    this.inventory = { ...def.inventory };
    this.claimedMaps = new Set();
    this.claimedFinale = false;
    this.claimedMissionIds = new Set();
    this.lastStipendDate = '';
    this._lastPurchaseByItem = Object.create(null);
    this._load();
  }

  _load() {
    if (!this.storage) return;
    try {
      const raw = this.storage.getItem(SHOP_STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object') return;
      if (Number.isFinite(parsed.coins) && parsed.coins >= 0) {
        this.coins = Math.floor(parsed.coins);
      }
      if (Number.isFinite(parsed.totalEarned) && parsed.totalEarned >= 0) {
        this.totalEarned = Math.floor(parsed.totalEarned);
      }
      if (parsed.inventory && typeof parsed.inventory === 'object') {
        for (const key of Object.keys(SHOP_CAPS)) {
          const v = Number(parsed.inventory[key]);
          if (Number.isFinite(v) && v >= 0) {
            this.inventory[key] = Math.min(SHOP_CAPS[key], Math.floor(v));
          }
        }
      }
      if (Array.isArray(parsed.claimedMaps)) {
        this.claimedMaps = new Set(parsed.claimedMaps.filter((x) => typeof x === 'string'));
      }
      if (typeof parsed.claimedFinale === 'boolean') {
        this.claimedFinale = parsed.claimedFinale;
      }
      if (Array.isArray(parsed.claimedMissionIds)) {
        this.claimedMissionIds = new Set(parsed.claimedMissionIds.filter((n) => Number.isFinite(n)));
      }
      if (typeof parsed.lastStipendDate === 'string') {
        this.lastStipendDate = parsed.lastStipendDate;
      }
    } catch (_) {}
  }

  _save() {
    if (!this.storage) return;
    try {
      this.storage.setItem(
        SHOP_STORAGE_KEY,
        JSON.stringify({
          coins: this.coins,
          totalEarned: this.totalEarned,
          inventory: { ...this.inventory },
          claimedMaps: Array.from(this.claimedMaps),
          claimedFinale: this.claimedFinale,
          claimedMissionIds: Array.from(this.claimedMissionIds),
          lastStipendDate: this.lastStipendDate
        })
      );
    } catch (_) {}
  }

  getBalance() {
    return this.coins;
  }

  getInventory() {
    return { ...this.inventory };
  }

  getItemPrice(itemOrId) {
    const item = typeof itemOrId === 'string' ? SHOP_ITEMS.find((x) => x.id === itemOrId) : itemOrId;
    if (!item) return 0;
    if (item.effect.type === 'quiverLevel') {
      return item.price + this.inventory.quiverLevel * (item.priceStep || 40);
    }
    return item.price;
  }

  isItemAtCap(itemOrId) {
    const item = typeof itemOrId === 'string' ? SHOP_ITEMS.find((x) => x.id === itemOrId) : itemOrId;
    if (!item) return true;
    const key = item.effect.type;
    return (this.inventory[key] || 0) >= (SHOP_CAPS[key] || 0);
  }

  getItemOwnedLabel(itemOrId) {
    const item = typeof itemOrId === 'string' ? SHOP_ITEMS.find((x) => x.id === itemOrId) : itemOrId;
    if (!item) return '';
    const key = item.effect.type;
    const val = this.inventory[key] || 0;
    const cap = SHOP_CAPS[key] || 0;
    if (key === 'quiverLevel') return `Lv. ${val} / ${cap}`;
    if (key === 'bonusArrows') return `Reserve: +${val} / +${cap}`;
    if (key === 'bonusKnives') return `Reserve: +${val} / +${cap}`;
    if (key === 'healingDraughts') return `Carried: ${val} / ${cap}`;
    if (key === 'staminaTonics') return `Carried: ${val} / ${cap}`;
    return `${val} / ${cap}`;
  }

  addCoins(amount) {
    const delta = Math.max(0, Math.floor(Number(amount) || 0));
    if (delta <= 0) return this.coins;
    this.coins += delta;
    this.totalEarned += delta;
    this._save();
    return this.coins;
  }

  canClaimDailyStipend(dateKey = getTodayDateKey()) {
    return this.lastStipendDate !== dateKey;
  }

  claimDailyStipend(dateKey = getTodayDateKey()) {
    if (!this.canClaimDailyStipend(dateKey)) {
      return {
        ok: false,
        amount: 0,
        balance: this.coins,
        message: 'Daily Ranger Stipend already claimed today — replay any mission for repeat clear Marks!'
      };
    }
    this.lastStipendDate = dateKey;
    this.coins += DAILY_STIPEND_AMOUNT;
    this.totalEarned += DAILY_STIPEND_AMOUNT;
    this._save();
    return {
      ok: true,
      amount: DAILY_STIPEND_AMOUNT,
      balance: this.coins,
      message: `Claimed Daily Ranger Stipend: +${DAILY_STIPEND_AMOUNT} Ranger Marks!`
    };
  }

  purchaseItem(itemId, options = {}) {
    const nowMs = Number.isFinite(options.nowMs) ? options.nowMs : Date.now();
    const cooldownMs = Number.isFinite(options.cooldownMs) ? options.cooldownMs : PURCHASE_COOLDOWN_MS;
    const prevAt = this._lastPurchaseByItem[itemId];
    if (cooldownMs > 0 && Number.isFinite(prevAt) && nowMs - prevAt < cooldownMs) {
      return {
        ok: false,
        reason: 'cooldown',
        balance: this.coins,
        message: 'Purchase already processed — wait a moment before buying again.'
      };
    }

    const item = SHOP_ITEMS.find((x) => x.id === itemId);
    if (!item) {
      return { ok: false, reason: 'unknown_item', balance: this.coins, message: 'Unknown shop item.' };
    }
    if (this.isItemAtCap(item)) {
      return {
        ok: false,
        reason: 'at_cap',
        balance: this.coins,
        message: `${item.title} is already at maximum capacity.`
      };
    }
    const price = this.getItemPrice(item);
    if (this.coins < price) {
      const short = price - this.coins;
      return {
        ok: false,
        reason: 'insufficient_funds',
        price,
        needed: short,
        balance: this.coins,
        message: `Not enough Ranger Marks (need ${short} more for ${item.title}).`
      };
    }

    const key = item.effect.type;
    const prev = this.inventory[key] || 0;
    const next = Math.min(SHOP_CAPS[key], prev + item.effect.amount);
    const added = next - prev;
    if (added <= 0) {
      return {
        ok: false,
        reason: 'at_cap',
        balance: this.coins,
        message: `${item.title} is already at maximum capacity.`
      };
    }

    this._lastPurchaseByItem[itemId] = nowMs;
    this.coins -= price;
    this.inventory[key] = next;
    this._save();
    return {
      ok: true,
      item,
      price,
      added,
      balance: this.coins,
      inventory: this.getInventory(),
      message: `Purchased ${item.title} (-${price} Marks)! Ready for your next mission.`
    };
  }

  /**
   * Calculates and awards Ranger Marks upon mission victory.
   * Grants base clear (first-time or repeat), stealth & headshot bonuses,
   * Oakleaf bonus, first-time region clear bonus, and first-time Finale bonus.
   */
  awardMissionReward({
    mission,
    mapId = '',
    headshots = 0,
    alerts = 0,
    peakVisibility = 0,
    earnedOakleaf = false
  } = {}) {
    if (!mission) {
      return { total: 0, breakdown: [], balance: this.coins };
    }
    const breakdown = [];
    const isFinal = Boolean(mission.isFinalEpisode);
    const firstMissionClear = !this.claimedMissionIds.has(mission.id);

    const baseAmount = isFinal ? (firstMissionClear ? 100 : 45) : firstMissionClear ? 35 : 20;
    breakdown.push({
      label: firstMissionClear ? 'Mission Clear' : 'Repeat Clear',
      amount: baseAmount
    });
    this.claimedMissionIds.add(mission.id);

    if (alerts === 0 && peakVisibility < 100) {
      breakdown.push({ label: 'Ghost Stealth', amount: 15 });
    } else if (alerts === 0) {
      breakdown.push({ label: 'No Alarms', amount: 8 });
    }

    const hsCount = Math.max(0, Math.floor(Number(headshots) || 0));
    if (hsCount > 0) {
      breakdown.push({ label: `Headshots (${hsCount})`, amount: Math.min(20, hsCount * 4) });
    }

    if (earnedOakleaf) {
      breakdown.push({ label: 'Golden Oakleaf', amount: 10 });
    }

    const resolvedMap = mapId || mission.mapId || '';
    if (resolvedMap && !this.claimedMaps.has(resolvedMap)) {
      this.claimedMaps.add(resolvedMap);
      breakdown.push({ label: 'First Map Clear', amount: 40 });
    }

    if (isFinal && !this.claimedFinale) {
      this.claimedFinale = true;
      breakdown.push({ label: 'Finale First Clear', amount: 120 });
    }

    const total = breakdown.reduce((sum, entry) => sum + entry.amount, 0);
    this.coins += total;
    this.totalEarned += total;
    this._save();
    return { total, breakdown, balance: this.coins };
  }

  getMaxArrowCap(mission = null) {
    const missionBase = mission && Number.isFinite(mission.arrows) ? mission.arrows : 36;
    return Math.max(36, missionBase) + this.inventory.quiverLevel * 10 + this.inventory.bonusArrows;
  }

  /**
   * Applies carried Ranger Shop reserves and permanent upgrades to the player on mission start or respawn.
   * Respects Mission 8 knifeOnly challenge (keeps arrows at 0 while still applying knives & supplies).
   */
  applyMissionLoadout(mission, player) {
    const permanentArrows = this.inventory.quiverLevel * 10;
    const reserveArrows = this.inventory.bonusArrows;
    const arrowsAdded = mission && mission.knifeOnly ? 0 : permanentArrows + reserveArrows;
    const knivesAdded = this.inventory.bonusKnives;
    const draughts = this.inventory.healingDraughts;
    const tonicActive = this.inventory.staminaTonics > 0;

    if (arrowsAdded > 0) {
      player.arrows = (player.arrows || 0) + arrowsAdded;
    }
    if (knivesAdded > 0) {
      player.knives = (player.knives || 0) + knivesAdded;
    }
    player.healingDraughts = draughts;
    player.draughtsUsedThisRun = 0;
    player.staminaTonicActive = tonicActive;
    player.startArrowsWithShop = player.arrows || 0;
    player.startKnivesWithShop = player.knives || 0;

    const parts = [];
    if (arrowsAdded > 0) parts.push(`+${arrowsAdded} Arrows`);
    if (knivesAdded > 0) parts.push(`+${knivesAdded} Knives`);
    if (draughts > 0) parts.push(`${draughts} Healing Draught${draughts > 1 ? 's' : ''}`);
    if (tonicActive) parts.push('Stamina Tonic Active');

    return {
      arrowsAdded,
      knivesAdded,
      draughts,
      tonicActive,
      summaryText: parts.join(' · ')
    };
  }

  /**
   * Spends actually-used consumable reserves upon mission victory (failing/restarting never wastes reserves).
   * Permanent quiver upgrades are never consumed.
   */
  consumeMissionSuppliesOnVictory({ mission, arrowsFired = 0, knivesSpent = 0, draughtsUsed = 0, tonicActive = false } = {}) {
    let changed = false;
    if (!mission?.knifeOnly && this.inventory.bonusArrows > 0 && arrowsFired > 0) {
      this.inventory.bonusArrows = Math.max(0, this.inventory.bonusArrows - Math.floor(arrowsFired));
      changed = true;
    }
    if (this.inventory.bonusKnives > 0 && knivesSpent > 0) {
      this.inventory.bonusKnives = Math.max(0, this.inventory.bonusKnives - Math.floor(knivesSpent));
      changed = true;
    }
    if (this.inventory.healingDraughts > 0 && draughtsUsed > 0) {
      this.inventory.healingDraughts = Math.max(0, this.inventory.healingDraughts - Math.floor(draughtsUsed));
      changed = true;
    }
    if (tonicActive && this.inventory.staminaTonics > 0) {
      this.inventory.staminaTonics = Math.max(0, this.inventory.staminaTonics - 1);
      changed = true;
    }
    if (changed) {
      this._save();
    }
    return this.getInventory();
  }
}

/**
 * Wires interactive Ranger Shop modal DOM controls (open, close, Escape, backdrop click,
 * clickable item cards, anti-double-click guard, live balance updates, and daily stipend).
 * Works in both the browser and headless DOM unit tests.
 */
export function bindShopUI({
  shop,
  elements = {},
  onBeforeOpen = null,
  onReturn = null,
  onAudioInit = null,
  onPurchaseSuccess = null,
  onPurchaseError = null,
  doc = typeof document !== 'undefined' ? document : null,
  win = typeof window !== 'undefined' ? window : null,
  nowFn = () => Date.now()
} = {}) {
  const {
    shopScreen = null,
    openTriggers = [], // [{ el, returnTo }]
    closeButton = null,
    stipendButton = null,
    mainCoinPill = null,
    hudCoinBadge = null,
    shopBalancePill = null,
    campaignShopBtn = null,
    loadoutSummary = null,
    statusEl = null,
    gridEl = null
  } = elements;

  let returnState = 'MAIN_MENU';
  let statusFlashTimer = null;

  const isOpen = () => Boolean(shopScreen && !shopScreen.classList.contains('hidden'));

  const updateBalanceDisplays = () => {
    const coins = shop.getBalance();
    if (mainCoinPill) mainCoinPill.textContent = `🪙 ${coins} Marks`;
    if (hudCoinBadge) hudCoinBadge.textContent = `🪙 ${coins} Marks`;
    if (shopBalancePill) shopBalancePill.textContent = `🪙 ${coins} Ranger Marks`;
    if (campaignShopBtn) campaignShopBtn.textContent = `Shop (🪙 ${coins})`;
  };

  const setStatus = (msg, isError = false) => {
    if (!statusEl) return;
    if (statusFlashTimer !== null) {
      clearTimeout(statusFlashTimer);
      statusFlashTimer = null;
    }
    if (!msg) {
      statusEl.classList.add('hidden');
      statusEl.textContent = '';
      statusEl.classList.remove('error');
      return;
    }
    statusEl.textContent = msg;
    statusEl.classList.remove('hidden');
    statusEl.classList.toggle('error', Boolean(isError));
  };

  const handlePurchase = (itemId) => {
    if (onAudioInit) onAudioInit();
    const res = shop.purchaseItem(itemId, { nowMs: nowFn() });
    if (res.reason === 'cooldown') {
      return res; // Silently block double-click / rapid-tap spam
    }
    if (res.ok) {
      setStatus(res.message, false);
      if (onPurchaseSuccess) onPurchaseSuccess(res);
    } else {
      setStatus(res.message, true);
      if (onPurchaseError) onPurchaseError(res);
    }
    render();
    return res;
  };

  const render = () => {
    updateBalanceDisplays();
    const coins = shop.getBalance();
    const inv = shop.getInventory();

    if (stipendButton) {
      const canClaim = shop.canClaimDailyStipend();
      stipendButton.disabled = !canClaim;
      stipendButton.textContent = canClaim
        ? `Claim Daily Stipend (+${DAILY_STIPEND_AMOUNT} Marks)`
        : '✓ Daily Stipend Claimed Today';
    }

    if (loadoutSummary) {
      const chips = [
        { label: `Quiver Lv.${inv.quiverLevel}/3 (+${inv.quiverLevel * 10} perm)`, active: inv.quiverLevel > 0 },
        { label: `Arrows Reserve: +${inv.bonusArrows}`, active: inv.bonusArrows > 0 },
        { label: `Knives Reserve: +${inv.bonusKnives}`, active: inv.bonusKnives > 0 },
        { label: `Healing Draughts: ${inv.healingDraughts}`, active: inv.healingDraughts > 0 },
        { label: `Stamina Tonics: ${inv.staminaTonics}`, active: inv.staminaTonics > 0 }
      ];
      loadoutSummary.innerHTML =
        '<strong>Carried into Missions:</strong> ' +
        chips.map((c) => `<span class="shop-loadout-chip${c.active ? ' active' : ''}">${c.label}</span>`).join('');
    }

    if (!gridEl || !doc) return;
    gridEl.innerHTML = '';

    for (const item of SHOP_ITEMS) {
      const price = shop.getItemPrice(item);
      const atCap = shop.isItemAtCap(item);
      const canAfford = coins >= price;
      const ownedLabel = shop.getItemOwnedLabel(item);

      const card = doc.createElement('div');
      card.className = `shop-item-card${atCap ? ' maxed' : ''}${!atCap && !canAfford ? ' unaffordable' : ''}`;
      card.dataset.itemId = item.id;
      card.setAttribute('role', 'button');
      card.setAttribute('tabindex', '0');
      card.setAttribute('aria-label', `${item.title} — ${price} Ranger Marks`);

      const btnLabel = atCap ? 'Maxed' : canAfford ? `Buy · 🪙 ${price}` : `Need 🪙 ${price}`;
      const btnClass = `shop-buy-btn${atCap ? ' is-maxed' : !canAfford ? ' is-broke' : ''}`;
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
          <button type="button" class="${btnClass}" data-buy-item="${item.id}">${btnLabel}</button>
        </div>
      `;

      // Clicking anywhere on the card (including the Buy button) purchases or shows clear error feedback!
      card.addEventListener('click', (e) => {
        e.stopPropagation?.();
        handlePurchase(item.id);
      });
      card.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault?.();
          handlePurchase(item.id);
        }
      });

      gridEl.appendChild(card);
    }
  };

  const open = (returnTo = 'MAIN_MENU') => {
    returnState = returnTo || 'MAIN_MENU';
    setStatus('');
    if (onBeforeOpen) onBeforeOpen(returnState);
    if (shopScreen) {
      shopScreen.classList.remove('hidden');
      shopScreen.setAttribute('aria-hidden', 'false');
    }
    render();
  };

  const close = () => {
    if (!isOpen()) return;
    if (shopScreen) {
      shopScreen.classList.add('hidden');
      shopScreen.setAttribute('aria-hidden', 'true');
    }
    if (onReturn) onReturn(returnState);
  };

  for (const trig of openTriggers) {
    if (!trig || !trig.el) continue;
    trig.el.addEventListener('click', (e) => {
      e.preventDefault?.();
      e.stopPropagation?.();
      if (onAudioInit) onAudioInit();
      open(trig.returnTo || 'MAIN_MENU');
    });
  }

  if (closeButton) {
    closeButton.addEventListener('click', (e) => {
      e.preventDefault?.();
      e.stopPropagation?.();
      close();
    });
  }

  if (shopScreen) {
    shopScreen.addEventListener('click', (e) => {
      if (e.target === shopScreen) {
        close();
      }
    });
  }

  if (stipendButton) {
    stipendButton.addEventListener('click', (e) => {
      e.stopPropagation?.();
      if (onAudioInit) onAudioInit();
      const res = shop.claimDailyStipend();
      if (res.ok) {
        setStatus(res.message, false);
        if (onPurchaseSuccess) onPurchaseSuccess(res);
      } else {
        setStatus(res.message, true);
        if (onPurchaseError) onPurchaseError(res);
      }
      render();
    });
  }

  if (win) {
    win.addEventListener('keydown', (e) => {
      if (e.code === 'Escape' && isOpen()) {
        e.preventDefault?.();
        close();
      }
    });
  }

  updateBalanceDisplays();
  return { open, close, render, isOpen, handlePurchase, updateBalanceDisplays, setStatus };
}
