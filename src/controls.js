const CONTROLS_STORAGE_KEY = 'rangers_apprentice_controls_v1';

export const CONTROL_GROUPS = [
  {
    id: 'movement',
    title: 'Movement',
    items: [
      { action: 'moveForward', label: 'Move Forward', defaultCode: 'KeyW', rebindable: true },
      { action: 'moveBack', label: 'Move Backward', defaultCode: 'KeyS', rebindable: true },
      { action: 'moveLeft', label: 'Move Left', defaultCode: 'KeyA', rebindable: true },
      { action: 'moveRight', label: 'Move Right', defaultCode: 'KeyD', rebindable: true },
      { action: 'sprint', label: 'Sprint / Gallop', defaultCode: 'ShiftLeft', altCodes: ['ShiftRight'], rebindable: true },
      { action: 'jump', label: 'Jump / Vault Logs', defaultCode: 'Space', rebindable: true }
    ]
  },
  {
    id: 'combat',
    title: 'Combat',
    items: [
      { action: 'drawBow', label: 'Draw & Shoot Bow', fixedDisplay: 'Left Click (Hold)', rebindable: false },
      { action: 'throwKnife', label: 'Throw Saxe Knife', defaultCode: 'KeyF', mouseAlias: 'Right Click', rebindable: true },
      { action: 'throwPebble', label: 'Toss Pebble Distraction', defaultCode: 'KeyV', rebindable: true },
      { action: 'equipBow', label: 'Equip Longbow', defaultCode: 'Digit1', rebindable: true },
      { action: 'equipKnife', label: 'Equip Saxe Knife', defaultCode: 'Digit2', rebindable: true }
    ]
  },
  {
    id: 'stealth',
    title: 'Stealth & Tracking',
    items: [
      { action: 'crouch', label: 'Crouch / Stealth', defaultCode: 'KeyC', altCodes: ['ControlLeft'], rebindable: true },
      { action: 'toggleHood', label: 'Toggle Hood', defaultCode: 'KeyH', rebindable: true },
      { action: 'rangerSense', label: 'Ranger Sense / Tracking Mode', defaultCode: 'KeyQ', rebindable: true }
    ]
  },
  {
    id: 'horse',
    title: 'Horse / Tug',
    items: [
      { action: 'whistleTug', label: 'Whistle for Tug', defaultCode: 'KeyT', rebindable: true },
      { action: 'mountTug', label: 'Mount / Dismount Tug', defaultCode: 'KeyE', rebindable: true }
    ]
  },
  {
    id: 'ui',
    title: 'Interaction & UI',
    items: [
      { action: 'interact', label: 'Interact / Free Captive / Pick Up Arrows', defaultCode: 'KeyG', rebindable: true },
      { action: 'cycleTime', label: 'Cycle Time of Day', defaultCode: 'KeyN', rebindable: true },
      { action: 'campaignMap', label: 'Campaign Map', defaultCode: 'KeyM', rebindable: true },
      { action: 'pause', label: 'Pause / Menu', defaultCode: 'Escape', altCodes: ['KeyP'], rebindable: false, fixedDisplay: 'Esc / P' }
    ]
  }
];

export function formatKeyCode(code) {
  if (!code) return '?';
  if (code.startsWith('Key')) return code.slice(3);
  if (code.startsWith('Digit')) return code.slice(5);
  const map = {
    Space: 'Space',
    ShiftLeft: 'Shift',
    ShiftRight: 'Shift',
    ControlLeft: 'Ctrl',
    ControlRight: 'Ctrl',
    AltLeft: 'Alt',
    AltRight: 'Alt',
    Escape: 'Esc',
    Tab: 'Tab',
    Enter: 'Enter',
    ArrowUp: '↑',
    ArrowDown: '↓',
    ArrowLeft: '←',
    ArrowRight: '→'
  };
  return map[code] || code;
}

export class ControlsManager {
  constructor() {
    this.defaults = {};
    this.metaByAction = {};
    for (const grp of CONTROL_GROUPS) {
      for (const item of grp.items) {
        this.metaByAction[item.action] = item;
        if (item.defaultCode) {
          this.defaults[item.action] = item.defaultCode;
        }
      }
    }
    this.bindings = this._load();
  }

  _load() {
    const merged = { ...this.defaults };
    try {
      const raw = localStorage.getItem(CONTROLS_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        for (const k of Object.keys(this.defaults)) {
          if (typeof parsed[k] === 'string' && parsed[k].length > 0) {
            merged[k] = parsed[k];
          }
        }
      }
    } catch (_) {}
    return merged;
  }

  _save() {
    try {
      localStorage.setItem(CONTROLS_STORAGE_KEY, JSON.stringify(this.bindings));
    } catch (_) {}
  }

  resetDefaults() {
    this.bindings = { ...this.defaults };
    this._save();
  }

  getCode(action) {
    return this.bindings[action] || this.defaults[action] || '';
  }

  /**
   * Returns short human-readable key label (e.g. "Q", "Shift", "Right Click / F").
   */
  getLabel(action, includeAlias = false) {
    const meta = this.metaByAction[action];
    if (!meta) return '?';
    if (meta.fixedDisplay) return meta.fixedDisplay;
    const main = formatKeyCode(this.getCode(action));
    if (includeAlias) {
      if (meta.mouseAlias) return `${meta.mouseAlias} / ${main}`;
      if (action === 'crouch' && this.getCode(action) === 'KeyC') return 'C / Ctrl';
    }
    return main;
  }

  /**
   * Returns a compact WASD-style movement cluster label (e.g. "WASD" when default, or "I/J/K/L").
   */
  getMoveClusterLabel() {
    const w = this.getLabel('moveForward');
    const a = this.getLabel('moveLeft');
    const s = this.getLabel('moveBack');
    const d = this.getLabel('moveRight');
    if (w === 'W' && a === 'A' && s === 'S' && d === 'D') return 'WASD';
    return `${w}${a}${s}${d}`;
  }

  matchesKey(action, code) {
    if (!code) return false;
    const primary = this.getCode(action);
    if (code === primary) return true;
    // Allow right Shift when ShiftLeft is bound, or ControlLeft when default KeyC crouch is bound
    if (primary === 'ShiftLeft' && code === 'ShiftRight') return true;
    if (action === 'crouch' && primary === 'KeyC' && (code === 'ControlLeft' || code === 'ControlRight')) return true;
    const meta = this.metaByAction[action];
    if (meta && meta.altCodes && primary === meta.defaultCode && meta.altCodes.includes(code)) {
      return true;
    }
    return false;
  }

  isHeld(action, keysMap) {
    const primary = this.getCode(action);
    if (keysMap[primary]) return true;
    if (primary === 'ShiftLeft' && keysMap['ShiftRight']) return true;
    if (action === 'moveForward' && keysMap['ArrowUp']) return true;
    if (action === 'moveBack' && keysMap['ArrowDown']) return true;
    if (action === 'moveLeft' && keysMap['ArrowLeft']) return true;
    if (action === 'moveRight' && keysMap['ArrowRight']) return true;
    return false;
  }

  /**
   * Rebinds an action to a new KeyboardEvent.code and reports any duplicate-key conflicts.
   */
  setBinding(action, newCode) {
    const meta = this.metaByAction[action];
    if (!meta || !meta.rebindable) return { duplicates: [] };
    this.bindings[action] = newCode;
    this._save();
    return { duplicates: this.getDuplicateActionsForCode(newCode, action) };
  }

  getDuplicateActionsForCode(code, excludeAction = null) {
    const conflicts = [];
    for (const grp of CONTROL_GROUPS) {
      for (const item of grp.items) {
        if (!item.rebindable || item.action === excludeAction) continue;
        if (this.getCode(item.action) === code) {
          conflicts.push(item.label);
        }
      }
    }
    return conflicts;
  }

  getAllDuplicateActions() {
    const counts = {};
    for (const grp of CONTROL_GROUPS) {
      for (const item of grp.items) {
        if (!item.rebindable) continue;
        const c = this.getCode(item.action);
        counts[c] = (counts[c] || 0) + 1;
      }
    }
    const dupSet = new Set();
    for (const grp of CONTROL_GROUPS) {
      for (const item of grp.items) {
        if (!item.rebindable) continue;
        if (counts[this.getCode(item.action)] > 1) {
          dupSet.add(item.action);
        }
      }
    }
    return dupSet;
  }
}
