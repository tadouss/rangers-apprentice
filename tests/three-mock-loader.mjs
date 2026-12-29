// Lightweight Node ESM resolve/load hook that stubs bare 'three' imports
// and forces ES module format for extensionless-package .js files under src/
// so pure game logic modules can be unit-tested in Node 20+ with zero npm dependencies.

import { readFile } from 'node:fs/promises';

const THREE_MOCK_URL = 'three-mock:stub';

const THREE_MOCK_SOURCE = `
export const DoubleSide = 2;
export const SRGBColorSpace = 'srgb';
export const PCFSoftShadowMap = 2;
export const ACESFilmicToneMapping = 4;

export class Vector2 {
  constructor(x = 0, y = 0) { this.x = x; this.y = y; }
  normalize() { const l = Math.hypot(this.x, this.y) || 1; this.x /= l; this.y /= l; return this; }
  set(x, y) { this.x = x; this.y = y; return this; }
}

export class Vector3 {
  constructor(x = 0, y = 0, z = 0) { this.x = x; this.y = y; this.z = z; }
  set(x, y, z) { this.x = x; this.y = y; this.z = z; return this; }
  copy(v) { this.x = v.x; this.y = v.y; this.z = v.z; return this; }
  clone() { return new Vector3(this.x, this.y, this.z); }
  distanceTo(v) { return Math.hypot(this.x - v.x, this.y - v.y, this.z - v.z); }
}

export class Color {
  constructor(v = 0xffffff) { this.r = 1; this.g = 1; this.b = 1; this.value = v; }
  set(v) { this.value = v; return this; }
  setHex(v) { this.value = v; return this; }
  setRGB(r, g, b) { this.r = r; this.g = g; this.b = b; return this; }
  copy(c) { this.r = c.r; this.g = c.g; this.b = c.b; return this; }
  clone() { return new Color(this.value); }
  lerp() { return this; }
}

export class Object3D {
  constructor() {
    this.position = new Vector3();
    this.rotation = { x: 0, y: 0, z: 0, order: 'XYZ', set(x, y, z) { this.x = x; this.y = y; this.z = z; } };
    this.scale = new Vector3(1, 1, 1);
    this.children = [];
    this.userData = {};
    this.visible = true;
    this.matrix = { clone: () => ({}) };
  }
  add(...objs) { this.children.push(...objs); }
  remove(obj) { const i = this.children.indexOf(obj); if (i >= 0) this.children.splice(i, 1); }
  traverse(fn) { fn(this); for (const c of this.children) c.traverse?.(fn); }
  updateMatrix() {}
  updateMatrixWorld() {}
}

export class Group extends Object3D {}
export class Mesh extends Object3D { constructor(g, m) { super(); this.geometry = g; this.material = m; } }
export class InstancedMesh extends Mesh {
  setMatrixAt() {}
  setColorAt() {}
  computeBoundingSphere() {}
  dispose() {}
}
export class Sprite extends Object3D { constructor(m) { super(); this.material = m; } }
export class Line extends Object3D { constructor(g, m) { super(); this.geometry = g; this.material = m; } }
export class Points extends Object3D { constructor(g, m) { super(); this.geometry = g; this.material = m; } }
export class BufferGeometry {
  constructor() { this.attributes = {}; }
  setAttribute(k, v) { this.attributes[k] = v; return this; }
  setIndex() { return this; }
  setFromPoints() { return this; }
  computeVertexNormals() {}
  computeBoundingSphere() {}
  applyMatrix4() { return this; }
  toNonIndexed() { return this; }
  clone() { return new BufferGeometry(); }
  dispose() {}
}
export class BoxGeometry extends BufferGeometry {}
export class CylinderGeometry extends BufferGeometry {}
export class ConeGeometry extends BufferGeometry {}
export class SphereGeometry extends BufferGeometry {}
export class IcosahedronGeometry extends BufferGeometry {}
export class DodecahedronGeometry extends BufferGeometry {}
export class OctahedronGeometry extends BufferGeometry {}
export class TorusGeometry extends BufferGeometry {}
export class PlaneGeometry extends BufferGeometry { rotateX() {} }
export class BufferAttribute { constructor(array, itemSize) { this.array = array; this.itemSize = itemSize; this.count = array.length / itemSize; } }
export class Float32BufferAttribute extends BufferAttribute {}
export class MeshStandardMaterial { constructor(opts = {}) { Object.assign(this, opts); } dispose() {} }
export class MeshBasicMaterial { constructor(opts = {}) { Object.assign(this, opts); } dispose() {} }
export class SpriteMaterial { constructor(opts = {}) { Object.assign(this, opts); } dispose() {} }
export class LineBasicMaterial { constructor(opts = {}) { Object.assign(this, opts); } dispose() {} }
export class PointsMaterial { constructor(opts = {}) { Object.assign(this, opts); } dispose() {} }
export class CanvasTexture { constructor() { this.needsUpdate = false; } dispose() {} }
export class Matrix4 { compose() { return this; } }
export class Quaternion { setFromEuler() { return this; } }
export class Euler { set() { return this; } }
export class Raycaster { set() {} intersectObjects() { return []; } }
export class FogExp2 { constructor(c, d) { this.color = new Color(c); this.density = d; } }
export class HemisphereLight extends Object3D {}
export class DirectionalLight extends Object3D { constructor() { super(); this.target = new Object3D(); this.shadow = { mapSize: { set() {} }, camera: {} }; } }
export class PointLight extends Object3D {}
export class CatmullRomCurve3 { constructor(pts = []) { this.pts = pts; } getPoint() { return this.pts[0] || new Vector3(); } }
`;

export async function resolve(specifier, context, nextResolve) {
  if (specifier === 'three') {
    return { shortCircuit: true, url: THREE_MOCK_URL };
  }
  return nextResolve(specifier, context);
}

export async function load(url, context, nextLoad) {
  if (url === THREE_MOCK_URL) {
    return { shortCircuit: true, format: 'module', source: THREE_MOCK_SOURCE };
  }
  if (url.startsWith('file://') && url.endsWith('.js') && url.includes('/src/')) {
    const source = await readFile(new URL(url), 'utf8');
    return { shortCircuit: true, format: 'module', source };
  }
  return nextLoad(url, context);
}
