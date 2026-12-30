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
  add(v) { this.x += v.x; this.y += v.y; this.z += v.z; return this; }
  sub(v) { this.x -= v.x; this.y -= v.y; this.z -= v.z; return this; }
  addScaledVector(v, s) { this.x += v.x * s; this.y += v.y * s; this.z += v.z * s; return this; }
  multiplyScalar(s) { this.x *= s; this.y *= s; this.z *= s; return this; }
  divideScalar(s) { const inv = s ? 1 / s : 0; this.x *= inv; this.y *= inv; this.z *= inv; return this; }
  lengthSq() { return this.x * this.x + this.y * this.y + this.z * this.z; }
  length() { return Math.sqrt(this.lengthSq()); }
  normalize() { const l = this.length() || 1; return this.divideScalar(l); }
  dot(v) { return this.x * v.x + this.y * v.y + this.z * v.z; }
  lerp(v, a) { this.x += (v.x - this.x) * a; this.y += (v.y - this.y) * a; this.z += (v.z - this.z) * a; return this; }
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
    this.parent = null;
    this.userData = {};
    this.visible = true;
    this.matrix = { clone: () => ({}) };
  }
  add(...objs) {
    for (const o of objs) {
      if (!o) continue;
      o.parent = this;
      this.children.push(o);
    }
  }
  remove(obj) {
    const i = this.children.indexOf(obj);
    if (i >= 0) {
      this.children.splice(i, 1);
      if (obj) obj.parent = null;
    }
  }
  traverse(fn) { fn(this); for (const c of this.children) c.traverse?.(fn); }
  updateMatrix() {}
  updateMatrixWorld() {}
  lookAt() {}
  rotateX() {}
  getWorldPosition(target = new Vector3()) {
    let x = this.position.x;
    let y = this.position.y;
    let z = this.position.z;
    let p = this.parent;
    while (p) {
      const cy = Math.cos(p.rotation.y || 0);
      const sy = Math.sin(p.rotation.y || 0);
      const rx = x * cy + z * sy;
      const rz = -x * sy + z * cy;
      x = rx + p.position.x;
      y = y + p.position.y;
      z = rz + p.position.z;
      p = p.parent;
    }
    target.set(x, y, z);
    return target;
  }
}

export class Scene extends Object3D {
  constructor() { super(); this.background = null; this.fog = null; }
}
export class Group extends Object3D {}
export class Mesh extends Object3D { constructor(g, m) { super(); this.geometry = g; this.material = m; } }
export class InstancedMesh extends Mesh {
  constructor(g, m, count = 0) {
    super(g, m);
    this.count = count;
    this.instanceMatrix = { needsUpdate: false };
    this.instanceColor = null;
  }
  setMatrixAt() {}
  setColorAt() { this.instanceColor = { needsUpdate: false }; }
  computeBoundingSphere() {}
  dispose() {}
}
export class Sprite extends Object3D { constructor(m) { super(); this.material = m; } }
export class Line extends Object3D { constructor(g, m) { super(); this.geometry = g; this.material = m; } }
export class LineSegments extends Line {}
export class Points extends Object3D { constructor(g, m) { super(); this.geometry = g; this.material = m; } }
export class BufferAttribute {
  constructor(array, itemSize) {
    this.array = array;
    this.itemSize = itemSize;
    this.count = Math.floor(array.length / itemSize);
    this.needsUpdate = false;
  }
  getX(i) { return this.array[i * this.itemSize] || 0; }
  getY(i) { return this.array[i * this.itemSize + 1] || 0; }
  getZ(i) { return this.array[i * this.itemSize + 2] || 0; }
  setY(i, v) { this.array[i * this.itemSize + 1] = v; }
  setXYZ(i, x, y, z) {
    const o = i * this.itemSize;
    this.array[o] = x;
    this.array[o + 1] = y;
    this.array[o + 2] = z;
  }
}
export class Float32BufferAttribute extends BufferAttribute {
  constructor(arr, itemSize) {
    super(arr instanceof Float32Array ? arr : new Float32Array(arr), itemSize);
  }
}
export class BufferGeometry {
  constructor() {
    this.attributes = {
      position: new BufferAttribute(new Float32Array(9), 3),
      normal: new BufferAttribute(new Float32Array(9), 3)
    };
    this.index = null;
  }
  setAttribute(k, v) { this.attributes[k] = v; return this; }
  setIndex(idx) { this.index = idx; return this; }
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
class BaseMaterial {
  constructor(opts = {}) {
    Object.assign(this, opts);
    this.color = opts.color instanceof Color ? opts.color.clone() : new Color(opts.color ?? 0xffffff);
  }
  clone() {
    const copy = new this.constructor(this);
    copy.color = this.color.clone();
    return copy;
  }
  dispose() {}
}
export class MeshStandardMaterial extends BaseMaterial {}
export class MeshBasicMaterial extends BaseMaterial {}
export class SpriteMaterial extends BaseMaterial {}
export class LineBasicMaterial extends BaseMaterial {}
export class PointsMaterial extends BaseMaterial {}
export class CanvasTexture { constructor() { this.needsUpdate = false; } dispose() {} }
export class Matrix4 { compose() { return this; } }
export class Quaternion { setFromEuler() { return this; } }
export class Euler { set() { return this; } }
export class Raycaster { set() {} intersectObjects() { return []; } }
export class FogExp2 { constructor(c, d) { this.color = new Color(c); this.density = d; } }
export class HemisphereLight extends Object3D {}
export class DirectionalLight extends Object3D { constructor() { super(); this.target = new Object3D(); this.shadow = { mapSize: { set() {} }, camera: {} }; } }
export class PointLight extends Object3D { constructor(c, i = 1) { super(); this.color = new Color(c); this.intensity = i; } }
export class CatmullRomCurve3 {
  constructor(pts = []) { this.pts = pts; }
  getPoint(t = 0) {
    if (!this.pts.length) return new Vector3();
    if (this.pts.length === 1) return this.pts[0].clone();
    const clamped = Math.max(0, Math.min(1, t));
    const scaled = clamped * (this.pts.length - 1);
    const i = Math.min(this.pts.length - 2, Math.floor(scaled));
    const f = scaled - i;
    return this.pts[i].clone().lerp(this.pts[i + 1], f);
  }
}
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
