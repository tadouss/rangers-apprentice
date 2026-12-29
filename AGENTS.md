# AGENTS.md — Shadow of Redmont Forest

3D third-person *Ranger's Apprentice* stealth-action web game (Singleplayer + 2-Player LAN Co-op).

## Stack & Local Preview

- **Zero-build static ES modules**: Vanilla JS + Three.js (`0.170.0` via CDN import map in `index.html`). No bundler, no `package.json`, no external assets—all 3D meshes, textures, and Web Audio SFX are procedural.
- **Local preview**: Serve over HTTP (`file://` breaks ES modules), e.g. `python -m http.server` or `npx serve .`.
- **Static hosting**: Deploys from repo root to GitHub Pages (`https://tadouss.github.io/rangers-apprentice/` via `.github/workflows/ci-pages.yml`), Netlify (`netlify.toml`), or Vercel (`vercel.json`). Keep all module/asset paths relative (`./src/...`) and never add a build step or hardcoded `localhost` URLs.

## Codebase Map

- `index.html`, `src/styles.css` — Import map, HUD, menu/modal overlays, and responsive/touch UI.
- `src/main.js` — Entry point, main loop, Three.js renderer/camera, player controller, DOM wiring, display/profile settings, anti-soft-lock failsafes.
- `src/world.js` — 5 maps (`forest`, `castle`, `wargal`, `skandia`, `outpost`), `ForestWorld`, `getTerrainHeight`, `LANDMARKS`, `disposeObject3D`.
- `src/missions.js` — `MISSIONS` (28 campaign missions + Mission 29 `isFinalEpisode`) and `CampaignManager`.
- `src/ai.js` — `BanditManager` (stealth visibility, patrols, combat, bosses).
- `src/weapons.js` — `WeaponSystem` (longbow w/ wind & gravity, Saxe knives, distraction pebbles).
- `src/horse.js` — `TugHorse` (whistle, mounting, riding physics).
- `src/models.js`, `src/textures.js` — Procedural Three.js character/prop builders and shared `CanvasTexture`s.
- `src/audio.js` — `SoundEngine` (procedural Web Audio SFX/ambient).
- `src/controls.js` — `ControlsManager` (rebindable controls + key formatting).
- `src/coop.js` — `CoopManager` (mobile/PC WebSocket LAN co-op state sync & remote partner rendering).
- `src/badges.js`, `src/certificate.js` — Unlockable badges gallery and canvas-rendered Ranger Certificate PNG export (4 variants).
- `src/benchmark.js`, `scripts/benchmark.ps1` — Desktop WebGL perf benchmark (`/?bench=1`).
- `tests/`, `scripts/run-tests.ps1` — Fast unit/static checks run locally and in GitHub Actions CI.

## Key Invariants & Guardrails

- **Strict per-map biome isolation**: Each of the 5 biomes—Redmont Forest (`forest`), Castle Redmont (`castle`), Baron's Outpost (`outpost`), Skandian Coast (`skandia`), and Wargal Pass (`wargal`)—must stay isolated. Unmount and dispose previous map groups on switch; never allow `skandia`/snow/winter pines or forest flora/clues to bleed into Castle Redmont (or other non-matching maps).
- **Never dispose shared textures**: Always pass `keepTextures` (`world.textures`) to `disposeObject3D(root, keepTextures)` when removing maps, NPCs, or projectiles.
- **Map-global terrain & landmarks**: `getTerrainHeight(x, z)` reads module-level `ACTIVE_MAP_ID` (`setActiveMapId`). Keep `LANDMARKS` navigable across all 5 maps so mission map-overrides and Tug stay functional.
- **Anti-soft-lock failsafes**: Preserve `F9` / Pause Skip Mission, Restart Mission, and Safe Teleport (`performSafeTeleport` + map-load watchdog) across Singleplayer and Co-op Final Episode.
- **Co-op, custom names & Certificate PNG**: Keep mobile/PC LAN co-op sync, custom player names (`formatPlayersDisplay`, `rangers_apprentice_player_name_v1`), and HTML5 Canvas Ranger Certificate PNG export intact without external dependencies.
- **Dynamic keybind tokens**: Mission descriptions use placeholders (`[{sense}]`, `[{interact}]`, `[{knife}]`, `[{pebble}]`, etc.) resolved via `ControlsManager`—do not hardcode key labels.
- **`localStorage` compatibility**: Preserve backward compatibility for `rangers_apprentice_*` keys (`campaign_v3` w/ `v2`/`v1` migration, `audio_v1`, `badges_v1`, `controls_v1`, `player_name_v1`, `display_v1`).

## Testing, Git & GitHub Pages Workflow

- **Before committing**: Always run syntax checks and automated tests (`node tests/run-tests.mjs` on Node 20+, or `.\scripts\run-tests.ps1` on Windows via headless Chrome). For UI/rendering changes, also verify in a browser over HTTP with zero console/WebGL errors; for desktop perf, run `.\scripts\benchmark.ps1 -Headless -CompareBaseline`.
- **Git hygiene (`main` ↔ `origin/main`)**: Never force-push (`git push --force`), never commit secrets/credentials or large binary media, and report exact commit SHA plus push/auth status (or exact error if blocked).
- **GitHub Pages deploy**: `.github/workflows/ci-pages.yml` runs tests on PRs and pushes to `main`, then deploys `main` to `https://tadouss.github.io/rangers-apprentice/`. After pushing, verify Actions/Pages status (ensure GitHub Settings → Pages → Source is set to **GitHub Actions**).
