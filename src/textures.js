import * as THREE from 'three';

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

function seededRand(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export function createTextures() {
  return {
    cloak: createCloakTexture(),
    ground: createForestGroundTexture(),
    cobble: createCobbleTexture(),
    frontier: createFrontierGroundTexture(),
    canyon: createCanyonGroundTexture(),
    snow: createSnowGroundTexture(),
    stone: createMossyStoneTexture(),
    bark: createBarkTexture(),
    horse: createHorseCoatTexture(),
    glow: createGlowTexture(),
    footprint: createFootprintTexture(),
    hoofprint: createHoofprintTexture()
  };
}

/**
 * Will's iconic Ranger's Apprentice mottled green-and-gray camouflage cloak.
 */
function createCloakTexture() {
  const c = makeCanvas(256, 256);
  const ctx = c.getContext('2d');
  const rand = seededRand(4207);

  ctx.fillStyle = '#3b4d3b';
  ctx.fillRect(0, 0, 256, 256);

  const palette = [
    '#2a3a2d',
    '#4c5d47',
    '#5e6b62',
    '#48524d',
    '#344434',
    '#67735f',
    '#3f4640',
    '#263129'
  ];

  // Layered painterly organic mottling
  for (let i = 0; i < 240; i++) {
    ctx.fillStyle = palette[Math.floor(rand() * palette.length)];
    ctx.globalAlpha = 0.32 + rand() * 0.42;
    const x = rand() * 256;
    const y = rand() * 256;
    const rx = 8 + rand() * 26;
    const ry = 6 + rand() * 20;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rand() * Math.PI);
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Subtle woven wool/linen threads
  ctx.globalAlpha = 0.08;
  ctx.strokeStyle = '#d6dec8';
  for (let y = 0; y < 256; y += 4) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(256, y);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createForestGroundTexture() {
  const c = makeCanvas(512, 512);
  const ctx = c.getContext('2d');
  const rand = seededRand(9011);

  ctx.fillStyle = '#35492e';
  ctx.fillRect(0, 0, 512, 512);

  const greens = ['#2c3f27', '#3f5633', '#49613a', '#3a4a2d', '#4c5434', '#263622'];
  for (let i = 0; i < 900; i++) {
    ctx.fillStyle = greens[Math.floor(rand() * greens.length)];
    ctx.globalAlpha = 0.35 + rand() * 0.35;
    const x = rand() * 512;
    const y = rand() * 512;
    const r = 4 + rand() * 22;
    ctx.beginPath();
    ctx.ellipse(x, y, r, r * (0.4 + rand() * 0.6), rand() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }

  // Pine needle & moss strokes
  ctx.globalAlpha = 0.25;
  for (let i = 0; i < 1200; i++) {
    ctx.strokeStyle = rand() > 0.45 ? '#617445' : '#4a3d2b';
    ctx.lineWidth = 1 + rand() * 1.4;
    const x = rand() * 512;
    const y = rand() * 512;
    const a = rand() * Math.PI * 2;
    const len = 4 + rand() * 8;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(22, 22);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createMossyStoneTexture() {
  const c = makeCanvas(256, 256);
  const ctx = c.getContext('2d');
  const rand = seededRand(3117);

  ctx.fillStyle = '#6f736d';
  ctx.fillRect(0, 0, 256, 256);

  // Stone blocks
  const rows = 6;
  const rowH = 256 / rows;
  for (let r = 0; r < rows; r++) {
    const offset = (r % 2) * 32;
    for (let x = -32; x < 256; x += 64) {
      const shade = 95 + Math.floor(rand() * 34);
      ctx.fillStyle = `rgb(${shade}, ${shade + 2}, ${shade - 4})`;
      ctx.fillRect(x + offset + 2, r * rowH + 2, 60, rowH - 4);
    }
  }

  // Painterly moss patches
  for (let i = 0; i < 95; i++) {
    ctx.fillStyle = rand() > 0.35 ? '#486238' : '#5f7a44';
    ctx.globalAlpha = 0.25 + rand() * 0.45;
    ctx.beginPath();
    ctx.arc(rand() * 256, rand() * 256, 4 + rand() * 16, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createBarkTexture() {
  const c = makeCanvas(128, 256);
  const ctx = c.getContext('2d');
  const rand = seededRand(1337);

  ctx.fillStyle = '#4c382a';
  ctx.fillRect(0, 0, 128, 256);

  for (let i = 0; i < 160; i++) {
    ctx.fillStyle = rand() > 0.5 ? '#3a2a1e' : '#5e4736';
    ctx.globalAlpha = 0.4 + rand() * 0.4;
    ctx.fillRect(rand() * 128, rand() * 256, 2 + rand() * 7, 18 + rand() * 48);
  }
  ctx.globalAlpha = 1;

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createHorseCoatTexture() {
  const c = makeCanvas(256, 256);
  const ctx = c.getContext('2d');
  const rand = seededRand(7721);

  // Tug's shaggy gray-brown dappled pony coat
  ctx.fillStyle = '#7c756c';
  ctx.fillRect(0, 0, 256, 256);

  const tones = ['#686159', '#928a80', '#5b544c', '#a39c92', '#70685d'];
  for (let i = 0; i < 260; i++) {
    ctx.fillStyle = tones[Math.floor(rand() * tones.length)];
    ctx.globalAlpha = 0.28 + rand() * 0.35;
    ctx.beginPath();
    ctx.ellipse(rand() * 256, rand() * 256, 6 + rand() * 16, 4 + rand() * 10, rand() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }

  // Shaggy hair strokes
  ctx.globalAlpha = 0.22;
  for (let i = 0; i < 600; i++) {
    ctx.strokeStyle = rand() > 0.5 ? '#b3aba0' : '#4a433c';
    ctx.lineWidth = 1.2;
    const x = rand() * 256;
    const y = rand() * 256;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + (rand() - 0.5) * 4, y + 6 + rand() * 7);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createGlowTexture() {
  const c = makeCanvas(128, 128);
  const ctx = c.getContext('2d');
  const grad = ctx.createRadialGradient(64, 64, 4, 64, 64, 62);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.35, 'rgba(255,255,255,0.55)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}

function createFootprintTexture() {
  const c = makeCanvas(128, 128);
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, 128, 128);
  ctx.fillStyle = '#ffffff';
  // Boot sole
  ctx.beginPath();
  ctx.ellipse(64, 44, 22, 30, 0, 0, Math.PI * 2);
  ctx.fill();
  // Boot heel
  ctx.beginPath();
  ctx.ellipse(64, 92, 18, 16, 0, 0, Math.PI * 2);
  ctx.fill();
  return new THREE.CanvasTexture(c);
}

function createHoofprintTexture() {
  const c = makeCanvas(128, 128);
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, 128, 128);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 14;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(64, 64, 30, Math.PI * 0.82, Math.PI * 2.18);
  ctx.stroke();
  return new THREE.CanvasTexture(c);
}

/** Castle Redmont flagstone & courtyard cobblestone texture */
function createCobbleTexture() {
  const c = makeCanvas(512, 512);
  const ctx = c.getContext('2d');
  const rand = seededRand(5123);
  ctx.fillStyle = '#3d4042';
  ctx.fillRect(0, 0, 512, 512);

  const rows = 12;
  const rh = 512 / rows;
  for (let r = 0; r < rows; r++) {
    const off = (r % 2) * 24;
    for (let x = -32; x < 512; x += 48) {
      const v = 74 + Math.floor(rand() * 28);
      ctx.fillStyle = `rgb(${v}, ${v + 2}, ${v + 5})`;
      ctx.fillRect(x + off + 2, r * rh + 2, 44, rh - 4);
    }
  }
  for (let i = 0; i < 120; i++) {
    ctx.fillStyle = rand() > 0.5 ? '#354830' : '#2c2f32';
    ctx.globalAlpha = 0.25;
    ctx.beginPath();
    ctx.arc(rand() * 512, rand() * 512, 6 + rand() * 16, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(24, 24);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Wargal Pass highland rocky dirt & lichen ground texture */
function createCanyonGroundTexture() {
  const c = makeCanvas(512, 512);
  const ctx = c.getContext('2d');
  const rand = seededRand(6189);
  ctx.fillStyle = '#534c40';
  ctx.fillRect(0, 0, 512, 512);

  const tones = ['#494338', '#5e574a', '#646055', '#424b38', '#3c372f'];
  for (let i = 0; i < 950; i++) {
    ctx.fillStyle = tones[Math.floor(rand() * tones.length)];
    ctx.globalAlpha = 0.35 + rand() * 0.32;
    ctx.beginPath();
    ctx.ellipse(rand() * 512, rand() * 512, 5 + rand() * 20, 4 + rand() * 14, rand() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(22, 22);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Skandian Coast painterly crisp snow & frost drift texture */
function createSnowGroundTexture() {
  const c = makeCanvas(512, 512);
  const ctx = c.getContext('2d');
  const rand = seededRand(8831);
  ctx.fillStyle = '#cfdce6';
  ctx.fillRect(0, 0, 512, 512);

  const tones = ['#dce7ef', '#bfd0dd', '#e7eff5', '#b4c6d5', '#cedbe4'];
  for (let i = 0; i < 750; i++) {
    ctx.fillStyle = tones[Math.floor(rand() * tones.length)];
    ctx.globalAlpha = 0.32 + rand() * 0.34;
    ctx.beginPath();
    ctx.ellipse(rand() * 512, rand() * 512, 8 + rand() * 28, 4 + rand() * 16, rand() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(22, 22);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Baron's Outpost packed highland earth, timber-yard gravel, and weathered slate texture */
function createFrontierGroundTexture() {
  const c = makeCanvas(512, 512);
  const ctx = c.getContext('2d');
  const rand = seededRand(6429);
  ctx.fillStyle = '#5c5344';
  ctx.fillRect(0, 0, 512, 512);

  const earthTones = ['#6b614e', '#4f483b', '#766b56', '#565042', '#645c4b'];
  for (let i = 0; i < 820; i++) {
    ctx.fillStyle = earthTones[Math.floor(rand() * earthTones.length)];
    ctx.globalAlpha = 0.34 + rand() * 0.34;
    ctx.beginPath();
    ctx.ellipse(
      rand() * 512,
      rand() * 512,
      4 + rand() * 20,
      3 + rand() * 14,
      rand() * Math.PI,
      0,
      Math.PI * 2
    );
    ctx.fill();
  }

  // Packed border road gravel & wagon ruts
  ctx.globalAlpha = 0.24;
  for (let i = 0; i < 550; i++) {
    ctx.fillStyle = rand() > 0.5 ? '#877c68' : '#3d372e';
    ctx.fillRect(rand() * 512, rand() * 512, 3 + rand() * 5, 2 + rand() * 4);
  }
  ctx.globalAlpha = 1;

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(22, 22);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
