/**
 * Badges & Trophies Gallery registry persisted in localStorage.
 * Tracks region milestones, major trials, and playstyle certificate variants with unlock dates.
 */

const BADGES_STORAGE_KEY = 'rangers_apprentice_badges_v1';

export const BADGE_CATALOG = [
  {
    id: 'map_forest',
    icon: '🌲',
    title: 'Warden of Redmont Forest',
    category: 'Region',
    criteria: 'Complete any Ranger mission in Redmont Forest.'
  },
  {
    id: 'map_castle',
    icon: '🏰',
    title: 'Sentinel of Castle Redmont',
    category: 'Region',
    criteria: 'Complete any Ranger mission inside Castle Redmont.'
  },
  {
    id: 'map_outpost',
    icon: '🛡️',
    title: "Baron's Dispatch Rider",
    category: 'Region',
    criteria: "Complete a mission at Baron's Outpost (e.g. Urgent Dispatch)."
  },
  {
    id: 'map_skandia',
    icon: '❄️',
    title: 'Icebreaker of Skandia',
    category: 'Region',
    criteria: 'Complete any mission along the snowy Skandian Coast.'
  },
  {
    id: 'map_wargal',
    icon: '⛰️',
    title: 'Ghost of Wargal Pass',
    category: 'Region',
    criteria: 'Complete any canyon mission in Wargal Pass.'
  },
  {
    id: 'trial_defenders',
    icon: '⚔️',
    title: 'Defenders of Redmont',
    category: 'Trial',
    criteria: 'Complete Mission 11 (Defenders of Redmont) or Mission 18 (Dawn of the Ranger).'
  },
  {
    id: 'trial_oakleaf_5',
    icon: '✦',
    title: 'Golden Oakleaf Collector',
    category: 'Trial',
    criteria: 'Earn 5 or more Golden Oakleaf bonus objectives.'
  },
  {
    id: 'trial_final',
    icon: '🏅',
    title: 'The Silver Oakleaf Trial',
    category: 'Finale',
    criteria: 'Complete the Final Episode (The Silver Oakleaf Trial).'
  },
  {
    id: 'style_standard',
    icon: '🍃',
    title: 'Standard Oakleaf Seal',
    category: 'Certificate',
    variantId: 'standard',
    criteria: 'Unlock the Standard Oakleaf Ranger Certificate.'
  },
  {
    id: 'style_shadow',
    icon: '🌙',
    title: 'Silent Shadow Seal',
    category: 'Certificate',
    variantId: 'shadow',
    criteria: 'Finish the Final Episode with zero full alarms / unseen cloak.'
  },
  {
    id: 'style_longbow',
    icon: '🏹',
    title: 'Master of the Longbow',
    category: 'Certificate',
    variantId: 'longbow',
    criteria: 'Finish the Final Episode with 2+ headshots, ranged brazier shot, or 45%+ accuracy.'
  },
  {
    id: 'style_brotherhood',
    icon: '🤝',
    title: 'Brotherhood / Co-op Bond',
    category: 'Certificate',
    variantId: 'brotherhood',
    criteria: 'Complete the Final Episode together in 2-player Co-op Multiplayer.'
  }
];

function todayLabel() {
  return new Date().toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
}

export class BadgeManager {
  constructor() {
    this.unlocked = {}; // { [badgeId]: { date: string } }
    this.unlockedVariants = new Set();
    this._load();
  }

  _load() {
    try {
      const raw = localStorage.getItem(BADGES_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed.unlocked === 'object' && parsed.unlocked !== null) {
          this.unlocked = parsed.unlocked;
        }
        if (Array.isArray(parsed.unlockedVariants)) {
          this.unlockedVariants = new Set(parsed.unlockedVariants);
        }
      }
    } catch (_) {}
  }

  _save() {
    try {
      localStorage.setItem(
        BADGES_STORAGE_KEY,
        JSON.stringify({
          unlocked: this.unlocked,
          unlockedVariants: Array.from(this.unlockedVariants)
        })
      );
    } catch (_) {}
  }

  unlock(badgeId, dateStr = null) {
    if (!badgeId || this.unlocked[badgeId]) return false;
    this.unlocked[badgeId] = { date: dateStr || todayLabel() };
    this._save();
    return true;
  }

  isUnlocked(badgeId) {
    return Boolean(this.unlocked[badgeId]);
  }

  getUnlockDate(badgeId) {
    return this.unlocked[badgeId]?.date || '';
  }

  getUnlockedCount() {
    return BADGE_CATALOG.filter((b) => this.isUnlocked(b.id)).length;
  }

  getUnlockedVariants() {
    return Array.from(this.unlockedVariants);
  }

  unlockVariants(variantIds = [], dateStr = null) {
    const newlyUnlocked = [];
    for (const vid of variantIds) {
      this.unlockedVariants.add(vid);
      const badgeId = `style_${vid}`;
      if (this.unlock(badgeId, dateStr)) {
        newlyUnlocked.push(badgeId);
      }
    }
    this._save();
    return newlyUnlocked;
  }

  /**
   * Records badges earned when completing any mission (singleplayer or co-op).
   */
  recordMissionCompletion(mission, activeMapId, campaign, certData = null, unlockedVariants = []) {
    const newlyUnlocked = [];
    const check = (id) => {
      if (this.unlock(id)) newlyUnlocked.push(id);
    };

    const mapKey = activeMapId || mission?.mapId;
    if (mapKey === 'forest') check('map_forest');
    else if (mapKey === 'castle') check('map_castle');
    else if (mapKey === 'outpost') check('map_outpost');
    else if (mapKey === 'skandia') check('map_skandia');
    else if (mapKey === 'wargal') check('map_wargal');

    if (mission?.id === 11 || mission?.id === 18) check('trial_defenders');
    if (campaign && campaign.oakleafIds && campaign.oakleafIds.size >= 5) check('trial_oakleaf_5');

    if (mission?.isFinalEpisode) {
      check('trial_final');
      const vNew = this.unlockVariants(unlockedVariants, certData?.dateLabel || todayLabel());
      newlyUnlocked.push(...vNew);
    }

    return newlyUnlocked;
  }

  /**
   * Reconciles already-saved campaign progress so returning players keep/receive earned region & trial badges!
   */
  reconcileFromCampaign(campaign, missionsList) {
    if (!campaign || !Array.isArray(missionsList)) return;
    for (const m of missionsList) {
      if (!campaign.completedIds.has(m.id)) continue;
      if (m.mapId === 'forest') this.unlock('map_forest');
      else if (m.mapId === 'castle') this.unlock('map_castle');
      else if (m.mapId === 'outpost') this.unlock('map_outpost');
      else if (m.mapId === 'skandia') this.unlock('map_skandia');
      else if (m.mapId === 'wargal') this.unlock('map_wargal');
      if (m.id === 11 || m.id === 18) this.unlock('trial_defenders');
      if (m.isFinalEpisode) {
        this.unlock('trial_final');
        this.unlockVariants(['standard']);
      }
    }
    if (campaign.oakleafIds.size >= 5) {
      this.unlock('trial_oakleaf_5');
    }
    if (campaign.lastCertificate && Array.isArray(campaign.lastCertificate.unlockedVariants)) {
      this.unlockVariants(campaign.lastCertificate.unlockedVariants, campaign.lastCertificate.dateLabel);
    }
  }
}
