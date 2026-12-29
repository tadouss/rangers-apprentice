import * as THREE from 'three';
import { createBanditModel, createVillagerModel } from './models.js';
import { getTerrainHeight, LANDMARKS, disposeObject3D } from './world.js';

function percentile(sorted, p) {
  if (!sorted.length) return 0;
  const idx = Math.min(sorted.length - 1, Math.max(0, Math.floor((p / 100) * sorted.length)));
  return sorted[idx];
}

function summarizeFrames(frameDts, cpuTimes, drawCallsList, trianglesList, renderer) {
  const sortedDt = [...frameDts].sort((a, b) => a - b);
  const sortedCpu = [...cpuTimes].sort((a, b) => a - b);
  const avgDt = frameDts.reduce((a, b) => a + b, 0) / Math.max(1, frameDts.length);
  const avgCpu = cpuTimes.reduce((a, b) => a + b, 0) / Math.max(1, cpuTimes.length);
  const avgCalls = drawCallsList.reduce((a, b) => a + b, 0) / Math.max(1, drawCallsList.length);
  const avgTris = trianglesList.reduce((a, b) => a + b, 0) / Math.max(1, trianglesList.length);
  const p99Dt = percentile(sortedDt, 99);

  return {
    frames: frameDts.length,
    fpsAvg: Number((1000 / Math.max(0.01, avgDt)).toFixed(1)),
    fps1PctLow: Number((1000 / Math.max(0.01, p99Dt)).toFixed(1)),
    frameMsAvg: Number(avgDt.toFixed(2)),
    frameMsP50: Number(percentile(sortedDt, 50).toFixed(2)),
    frameMsP95: Number(percentile(sortedDt, 95).toFixed(2)),
    frameMsP99: Number(p99Dt.toFixed(2)),
    cpuMsAvg: Number(avgCpu.toFixed(2)),
    cpuMsP95: Number(percentile(sortedCpu, 95).toFixed(2)),
    drawCalls: Math.round(avgCalls),
    triangles: Math.round(avgTris),
    geometries: renderer.info.memory.geometries,
    textures: renderer.info.memory.textures
  };
}

function createBenchOverlay() {
  let el = document.getElementById('perf-bench-overlay');
  if (el) return el;
  el = document.createElement('div');
  el.id = 'perf-bench-overlay';
  el.style.cssText = [
    'position:fixed',
    'top:14px',
    'right:14px',
    'z-index:99999',
    'width:440px',
    'max-width:calc(100vw - 28px)',
    'max-height:calc(100vh - 28px)',
    'overflow:auto',
    'background:rgba(10,16,12,0.92)',
    'border:1px solid rgba(144,232,158,0.45)',
    'border-radius:10px',
    'padding:14px 16px',
    'color:#e6f2e2',
    'font:12.5px/1.45 ui-monospace, SFMono-Regular, Menlo, Consolas, monospace',
    'box-shadow:0 12px 32px rgba(0,0,0,0.55)'
  ].join(';');
  document.body.appendChild(el);
  return el;
}

/**
 * Deterministic desktop WebGL benchmark measuring FPS, frame pacing, CPU render work,
 * draw calls, and triangle counts across representative scenes & character crowds.
 */
export async function runPerfBenchmark(ctx, options = {}) {
  try {
    return await _runPerfBenchmarkInner(ctx, options);
  } catch (err) {
    console.error('Benchmark failed:', err);
    if (options.report) {
      try {
        await fetch('/__bench_result', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ error: String(err && err.stack ? err.stack : err) })
        });
      } catch (_) {}
    }
    throw err;
  }
}

async function _runPerfBenchmarkInner(ctx, options = {}) {
  const { renderer, scene, camera, world, will, tug, bandits, setBenchmarkMode, hideAllOverlays, hud } = ctx;
  const warmupFrames = Number(options.warmupFrames) || 20;
  const sampleFrames = Number(options.sampleFrames) || 60;
  const gpuBurstFrames = Number(options.gpuBurstFrames) || 20;
  const shouldPost = Boolean(options.report);
  const showcaseOnly = Boolean(options.showcase);

  setBenchmarkMode(true);
  hideAllOverlays?.();
  if (hud) hud.classList.add('hidden');
  bandits?.clear?.();

  const overlay = createBenchOverlay();
  overlay.innerHTML = '<strong>Shadow of Redmont — Performance Benchmark</strong><br>Preparing scenes...';

  const benchGroup = new THREE.Group();
  scene.add(benchGroup);

  const clearBenchProps = () => {
    while (benchGroup.children.length > 0) {
      const ch = benchGroup.children[0];
      benchGroup.remove(ch);
      disposeObject3D(ch, world.textures);
    }
  };

  // Spawns a repeatable lineup of every character archetype around an anchor point
  const spawnCharacterLineup = (anchorX, anchorZ) => {
    clearBenchProps();
    const actors = [];

    const specs = [
      { kind: 'bandit', opts: {}, dx: -3.2, dz: -0.6, yaw: 0.25 },
      { kind: 'bandit', opts: { isArcher: true }, dx: -1.6, dz: -1.1, yaw: 0.1 },
      { kind: 'bandit', opts: { isFlanker: true }, dx: 1.6, dz: -1.1, yaw: -0.15 },
      { kind: 'bandit', opts: { isLanternBearer: true }, dx: 3.1, dz: -0.5, yaw: -0.3 },
      { kind: 'bandit', opts: { isBoss: true }, dx: 0.0, dz: -2.4, yaw: 0.0 },
      { kind: 'bandit', opts: { isMounted: true }, dx: 4.9, dz: -2.1, yaw: -0.45 },
      { kind: 'villager', dx: -4.7, dz: -1.4, yaw: 0.45 },
      // Extra background patrol crowd to stress multi-character rendering
      { kind: 'bandit', opts: {}, dx: -6.5, dz: -5.5, yaw: 0.5 },
      { kind: 'bandit', opts: { isArcher: true }, dx: -3.2, dz: -6.4, yaw: 0.2 },
      { kind: 'bandit', opts: { isFlanker: true }, dx: 0.4, dz: -6.8, yaw: 0.0 },
      { kind: 'bandit', opts: {}, dx: 3.8, dz: -6.2, yaw: -0.2 },
      { kind: 'bandit', opts: { isArcher: true }, dx: 6.8, dz: -5.2, yaw: -0.5 }
    ];

    for (const s of specs) {
      const x = anchorX + s.dx;
      const z = anchorZ + s.dz;
      const y = getTerrainHeight(x, z);
      const model = s.kind === 'villager' ? createVillagerModel() : createBanditModel(s.opts);
      model.root.position.set(x, y, z);
      model.root.rotation.y = s.yaw;
      if (s.kind === 'villager') model.setBound(false);
      benchGroup.add(model.root);
      actors.push({ kind: s.kind, model });
    }

    // Place Will & Tug front-and-center in the lineup
    const wy = getTerrainHeight(anchorX, anchorZ + 0.6);
    will.root.visible = true;
    will.root.position.set(anchorX, wy, anchorZ + 0.6);
    will.root.rotation.y = 0.15;
    will.setHoodUp(true);

    const tx = anchorX - 2.3;
    const tz = anchorZ + 1.8;
    const ty = getTerrainHeight(tx, tz);
    tug.model.root.visible = true;
    tug.pos.set(tx, ty, tz);
    tug.model.root.position.copy(tug.pos);
    tug.model.root.rotation.y = 0.65;

    return actors;
  };

  const animateActors = (actors, t) => {
    will.updateAnimation({
      dt: 1 / 60,
      speed: 2.2,
      crouched: false,
      mounted: false,
      weapon: 'bow',
      aiming: false,
      drawAmount: 0,
      aimPitch: 0,
      time: t
    });
    tug.model.updateAnimation({ speed: 1.5, airborne: false, time: t });
    for (let i = 0; i < actors.length; i++) {
      const a = actors[i];
      const swing = Math.sin(t * 5.2 + i * 0.9) * 0.35;
      if (a.model.leftLeg) a.model.leftLeg.rotation.x = swing;
      if (a.model.rightLeg) a.model.rightLeg.rotation.x = -swing;
      if (a.model.rightArm) a.model.rightArm.rotation.x = -0.35 + swing * 0.4;
      if (a.model.horseRig?.userData?.legs) {
        const hl = a.model.horseRig.userData.legs;
        hl[0].rotation.x = swing;
        hl[3].rotation.x = swing;
        hl[1].rotation.x = -swing;
        hl[2].rotation.x = -swing;
      }
    }
  };

  if (showcaseOnly) {
    world.loadMap('forest');
    world.timeOfDay = 0.34;
    const ax = LANDMARKS.ruins.x;
    const az = LANDMARKS.ruins.z + 2;
    const actors = spawnCharacterLineup(ax, az);
    const baseY = getTerrainHeight(ax, az);
    camera.position.set(ax + 0.2, baseY + 2.15, az + 6.4);
    camera.lookAt(ax, baseY + 1.2, az - 0.8);
    animateActors(actors, 1.0);
    world.update(1 / 60, 1.0, will.root.position);
    renderer.render(scene, camera);
    overlay.style.display = 'none';
    window.__BENCH_SHOWCASE_READY__ = true;
    if (shouldPost) {
      const dataUrl = renderer.domElement.toDataURL('image/png');
      await fetch('/__bench_result', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ screenshot: dataUrl })
      });
    }
    return null;
  }

  const scenarios = [
    {
      id: 'forest_characters',
      name: 'Forest — Character Crowd (14 NPCs/Actors)',
      mapId: 'forest',
      timeOfDay: 0.33,
      setup() {
        const ax = LANDMARKS.ruins.x;
        const az = LANDMARKS.ruins.z + 2;
        const actors = spawnCharacterLineup(ax, az);
        const baseY = getTerrainHeight(ax, az);
        return {
          actors,
          updateCamera(p) {
            const ang = -0.55 + p * 1.1;
            const dist = 8.2 - Math.sin(p * Math.PI) * 2.2;
            camera.position.set(ax + Math.sin(ang) * dist, baseY + 2.5 + Math.sin(p * Math.PI) * 0.6, az + Math.cos(ang) * dist);
            camera.lookAt(ax, baseY + 1.25, az - 1.2);
          }
        };
      }
    },
    {
      id: 'forest_wide',
      name: 'Forest — Wide Panorama Sweep',
      mapId: 'forest',
      timeOfDay: 0.35,
      setup() {
        const actors = spawnCharacterLineup(LANDMARKS.ruins.x, LANDMARKS.ruins.z + 2);
        return {
          actors,
          updateCamera(p) {
            const ang = p * Math.PI * 1.5;
            const cx = LANDMARKS.ruins.x + Math.cos(ang) * 28;
            const cz = LANDMARKS.ruins.z + Math.sin(ang) * 28;
            camera.position.set(cx, getTerrainHeight(cx, cz) + 9.5, cz);
            camera.lookAt(LANDMARKS.ruins.x, getTerrainHeight(LANDMARKS.ruins.x, LANDMARKS.ruins.z) + 2.0, LANDMARKS.ruins.z);
          }
        };
      }
    },
    {
      id: 'castle_courtyard',
      name: 'Castle Redmont — Courtyard + Crowd',
      mapId: 'castle',
      timeOfDay: 0.31,
      setup() {
        const ax = LANDMARKS.ruins.x;
        const az = LANDMARKS.ruins.z + 4;
        const actors = spawnCharacterLineup(ax, az);
        const baseY = getTerrainHeight(ax, az);
        return {
          actors,
          updateCamera(p) {
            const ang = -0.8 + p * 1.6;
            const dist = 16;
            camera.position.set(ax + Math.sin(ang) * dist, baseY + 5.2, az + Math.cos(ang) * dist);
            camera.lookAt(ax, baseY + 1.6, az - 2.0);
          }
        };
      }
    },
    {
      id: 'skandia_winter',
      name: 'Skandian Coast — Winter Pines + Crowd',
      mapId: 'skandia',
      timeOfDay: 0.34,
      setup() {
        const ax = LANDMARKS.ruins.x;
        const az = LANDMARKS.ruins.z + 2;
        const actors = spawnCharacterLineup(ax, az);
        const baseY = getTerrainHeight(ax, az);
        return {
          actors,
          updateCamera(p) {
            const ang = -0.9 + p * 1.8;
            const dist = 20;
            camera.position.set(ax + Math.sin(ang) * dist, baseY + 7.0, az + Math.cos(ang) * dist);
            camera.lookAt(ax, baseY + 1.8, az - 1.5);
          }
        };
      }
    }
  ];

  const results = [];

  for (const sc of scenarios) {
    overlay.innerHTML = `<strong>Shadow of Redmont — Performance Benchmark</strong><br>Running: ${sc.name} (${sampleFrames} frames)...`;

    world.loadMap(sc.mapId);
    world.timeOfDay = sc.timeOfDay;
    const state = sc.setup();

    const frameDts = [];
    const cpuTimes = [];
    const drawCallsList = [];
    const trianglesList = [];

    await new Promise((resolve) => {
      let frameIdx = 0;
      const total = warmupFrames + sampleFrames;
      let prevNow = performance.now();

      function step(now) {
        const dtMs = now - prevNow;
        prevNow = now;

        const progress = Math.max(0, (frameIdx - warmupFrames) / Math.max(1, sampleFrames));
        const simTime = frameIdx / 60;

        const cpuStart = performance.now();
        state.updateCamera(progress);
        animateActors(state.actors, simTime);
        world.update(1 / 60, simTime, will.root.position);
        renderer.render(scene, camera);
        const cpuEnd = performance.now();

        if (frameIdx >= warmupFrames) {
          frameDts.push(dtMs);
          cpuTimes.push(cpuEnd - cpuStart);
          drawCallsList.push(renderer.info.render.calls);
          trianglesList.push(renderer.info.render.triangles);
        }

        frameIdx++;
        if (frameIdx < total) {
          requestAnimationFrame(step);
        } else {
          resolve();
        }
      }
      requestAnimationFrame(step);
    });

    // Synchronous GPU-synced burst (gl.finish) for VSync/compositor-independent hardware frame cost
    const gl = renderer.getContext();
    gl.finish();
    const burstStart = performance.now();
    for (let b = 0; b < gpuBurstFrames; b++) {
      const p = b / Math.max(1, gpuBurstFrames);
      const simT = (warmupFrames + sampleFrames + b) / 60;
      state.updateCamera(p);
      animateActors(state.actors, simT);
      world.update(1 / 60, simT, will.root.position);
      renderer.render(scene, camera);
    }
    gl.finish();
    const gpuMsAvg = Number(((performance.now() - burstStart) / Math.max(1, gpuBurstFrames)).toFixed(2));
    const maxFps = Number((1000 / Math.max(0.01, gpuMsAvg)).toFixed(1));

    results.push({
      id: sc.id,
      name: sc.name,
      gpuMsAvg,
      maxFps,
      ...summarizeFrames(frameDts, cpuTimes, drawCallsList, trianglesList, renderer)
    });
  }

  clearBenchProps();

  const gl = renderer.getContext();
  const debugExt = gl.getExtension('WEBGL_debug_renderer_info');
  const gpuRenderer = debugExt ? gl.getParameter(debugExt.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER);

  const report = {
    timestamp: new Date().toISOString(),
    viewport: { width: window.innerWidth, height: window.innerHeight, dpr: renderer.getPixelRatio() },
    quality: world.qualityLevel,
    gpu: gpuRenderer,
    scenarios: results
  };

  window.__BENCH_RESULT__ = report;
  console.log('PERF_BENCH_JSON:', JSON.stringify(report));

  const rows = results
    .map(
      (r) =>
        `<tr>
          <td style="padding:4px 6px;border-bottom:1px solid rgba(255,255,255,0.1)">${r.id}</td>
          <td style="padding:4px 6px;text-align:right;border-bottom:1px solid rgba(255,255,255,0.1)">${r.fpsAvg}</td>
          <td style="padding:4px 6px;text-align:right;border-bottom:1px solid rgba(255,255,255,0.1)">${r.gpuMsAvg}ms</td>
          <td style="padding:4px 6px;text-align:right;border-bottom:1px solid rgba(255,255,255,0.1)">${r.maxFps}</td>
          <td style="padding:4px 6px;text-align:right;border-bottom:1px solid rgba(255,255,255,0.1)">${r.drawCalls}</td>
          <td style="padding:4px 6px;text-align:right;border-bottom:1px solid rgba(255,255,255,0.1)">${(r.triangles / 1000).toFixed(1)}k</td>
        </tr>`
    )
    .join('');

  overlay.innerHTML = `
    <div style="margin-bottom:8px"><strong>Performance Benchmark Complete</strong></div>
    <div style="opacity:0.78;margin-bottom:8px;font-size:11px">
      ${report.viewport.width}x${report.viewport.height} @ ${report.viewport.dpr}x · Quality: ${report.quality}<br>
      GPU: ${String(report.gpu).slice(0, 72)}
    </div>
    <table style="width:100%;border-collapse:collapse;font-size:11.5px;margin-bottom:10px">
      <thead>
        <tr style="color:#90e89e;border-bottom:1px solid rgba(144,232,158,0.4)">
          <th style="text-align:left;padding:4px 6px">Scene</th>
          <th style="text-align:right;padding:4px 6px">FPS</th>
          <th style="text-align:right;padding:4px 6px">GPU ms</th>
          <th style="text-align:right;padding:4px 6px">MaxFPS</th>
          <th style="text-align:right;padding:4px 6px">Calls</th>
          <th style="text-align:right;padding:4px 6px">Tris</th>
        </tr>
      </thead>
      <tbody>${rows}</tbody>
    </table>
    <div style="display:flex;gap:8px">
      <button id="bench-copy-json" style="flex:1;padding:6px;background:#2e4a34;color:#e6f2e2;border:1px solid #90e89e;border-radius:6px;cursor:pointer">Copy JSON</button>
      <button id="bench-close" style="padding:6px 10px;background:#242a26;color:#cbd6c8;border:1px solid #556158;border-radius:6px;cursor:pointer">Close</button>
    </div>
  `;

  document.getElementById('bench-copy-json')?.addEventListener('click', () => {
    navigator.clipboard?.writeText(JSON.stringify(report, null, 2));
  });
  document.getElementById('bench-close')?.addEventListener('click', () => {
    overlay.remove();
    setBenchmarkMode(false);
  });

  if (shouldPost) {
    try {
      await fetch('/__bench_result', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(report)
      });
    } catch (_) {}
  }

  return report;
}
