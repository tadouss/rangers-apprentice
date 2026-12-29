import * as THREE from 'three';

function smoothMat(color, extra = {}) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness: 0.84,
    metalness: 0.04,
    flatShading: false,
    ...extra
  });
}

function vertexMat(extra = {}) {
  return new THREE.MeshStandardMaterial({
    color: 0xffffff,
    vertexColors: true,
    roughness: 0.82,
    metalness: 0.04,
    flatShading: false,
    ...extra
  });
}

function metalVertexMat(extra = {}) {
  return new THREE.MeshStandardMaterial({
    color: 0xffffff,
    vertexColors: true,
    roughness: 0.32,
    metalness: 0.72,
    flatShading: false,
    ...extra
  });
}

/**
 * Merges multiple transformed, per-part colored geometries into a single INDEXED BufferGeometry
 * so rich multi-part character anatomy renders in 1 draw call per rigid segment with full GPU vertex-cache reuse.
 */
function buildMergedMesh(parts, material, { castShadow = true, receiveShadow = false, hitPart = null } = {}) {
  const prepared = [];
  let totalVerts = 0;
  let totalIndices = 0;
  const mat4 = new THREE.Matrix4();
  const quat = new THREE.Quaternion();
  const euler = new THREE.Euler();
  const pos = new THREE.Vector3();
  const scl = new THREE.Vector3();
  const col = new THREE.Color();

  for (const p of parts) {
    if (!p || !p.geo) continue;
    const g = p.geo;

    pos.set(p.pos?.[0] || 0, p.pos?.[1] || 0, p.pos?.[2] || 0);
    euler.set(p.rot?.[0] || 0, p.rot?.[1] || 0, p.rot?.[2] || 0, p.order || 'XYZ');
    quat.setFromEuler(euler);
    scl.set(p.scale?.[0] ?? 1, p.scale?.[1] ?? 1, p.scale?.[2] ?? 1);
    mat4.compose(pos, quat, scl);
    g.applyMatrix4(mat4);

    if (!g.attributes.normal) g.computeVertexNormals();
    const count = g.attributes.position.count;
    const idxAttr = g.index;
    const idxCount = idxAttr ? idxAttr.count : count;
    col.set(p.color ?? 0xffffff);
    prepared.push({ g, count, idxAttr, idxCount, r: col.r, gCol: col.g, b: col.b });
    totalVerts += count;
    totalIndices += idxCount;
  }

  const positions = new Float32Array(totalVerts * 3);
  const normals = new Float32Array(totalVerts * 3);
  const colors = new Float32Array(totalVerts * 3);
  const indices = totalVerts > 65535 ? new Uint32Array(totalIndices) : new Uint16Array(totalIndices);

  let vOffset = 0;
  let iOffset = 0;
  for (const item of prepared) {
    const pAttr = item.g.attributes.position;
    const nAttr = item.g.attributes.normal;
    positions.set(pAttr.array, vOffset * 3);
    normals.set(nAttr.array, vOffset * 3);
    for (let i = 0; i < item.count; i++) {
      const idx = (vOffset + i) * 3;
      colors[idx] = item.r;
      colors[idx + 1] = item.gCol;
      colors[idx + 2] = item.b;
    }
    if (item.idxAttr) {
      const srcIdx = item.idxAttr.array;
      for (let i = 0; i < item.idxCount; i++) {
        indices[iOffset + i] = srcIdx[i] + vOffset;
      }
    } else {
      for (let i = 0; i < item.count; i++) {
        indices[iOffset + i] = vOffset + i;
      }
    }
    vOffset += item.count;
    iOffset += item.idxCount;
    item.g.dispose();
  }

  const merged = new THREE.BufferGeometry();
  merged.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  merged.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  merged.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  merged.setIndex(new THREE.BufferAttribute(indices, 1));
  merged.computeBoundingSphere();

  const mesh = new THREE.Mesh(merged, material);
  mesh.castShadow = castShadow;
  mesh.receiveShadow = receiveShadow;
  if (hitPart) mesh.userData.hitPart = hitPart;
  return mesh;
}

/**
 * Helper building a sculpted humanoid leg (thigh, knee fold, cuffed boot, ankle, foot & sole)
 * pivoted cleanly at the hip (local y = 0 -> foot sole at y = -len).
 */
function makeSculptedLegParts({
  trouserCol = 0x35312a,
  bootCol = 0x2c2017,
  cuffCol = 0x3e2c1e,
  soleCol = 0x19130f,
  scale = 1.0
}) {
  const s = scale;
  return [
    // Sculpted thigh & knee fold
    { geo: new THREE.CylinderGeometry(0.094 * s, 0.075 * s, 0.38 * s, 8), color: trouserCol, pos: [0, -0.19 * s, 0] },
    { geo: new THREE.SphereGeometry(0.075 * s, 6, 5), color: trouserCol, pos: [0, -0.38 * s, 0.012 * s] },
    // Turned-down leather boot cuff
    { geo: new THREE.CylinderGeometry(0.088 * s, 0.078 * s, 0.085 * s, 8), color: cuffCol, pos: [0, -0.43 * s, 0] },
    // Boot shaft / shin
    { geo: new THREE.CylinderGeometry(0.074 * s, 0.062 * s, 0.28 * s, 8), color: bootCol, pos: [0, -0.58 * s, -0.005 * s] },
    // Sculpted boot foot & sole
    { geo: new THREE.BoxGeometry(0.115 * s, 0.08 * s, 0.21 * s), color: bootCol, pos: [0, -0.72 * s, 0.055 * s] },
    { geo: new THREE.BoxGeometry(0.122 * s, 0.032 * s, 0.24 * s), color: soleCol, pos: [0, -0.762 * s, 0.05 * s] }
  ];
}

/**
 * Helper building sculpted facial features (oval cranium, jawline, neck, nose, brow, eyes, ears).
 */
function makeSculptedHeadParts({
  skinCol = 0xdcb898,
  browCol = 0x453121,
  eyeCol = 0x1b1a18,
  lipCol = 0xb98972,
  scale = 1.0,
  beardCol = null,
  maskCol = null
}) {
  const s = scale;
  const parts = [
    // Neck
    { geo: new THREE.CylinderGeometry(0.062 * s, 0.072 * s, 0.14 * s, 7), color: skinCol, pos: [0, -0.11 * s, -0.005 * s] },
    // Sculpted cranium & slightly tapered lower face/jaw
    { geo: new THREE.SphereGeometry(0.148 * s, 9, 7), color: skinCol, pos: [0, 0.025 * s, 0.01 * s], scale: [0.92, 1.04, 0.96] },
    { geo: new THREE.CylinderGeometry(0.118 * s, 0.076 * s, 0.12 * s, 8), color: skinCol, pos: [0, -0.055 * s, 0.038 * s], scale: [0.95, 1.0, 0.92] },
    // Ears
    { geo: new THREE.BoxGeometry(0.028 * s, 0.062 * s, 0.042 * s), color: skinCol, pos: [-0.134 * s, 0.01 * s, 0.0] },
    { geo: new THREE.BoxGeometry(0.028 * s, 0.062 * s, 0.042 * s), color: skinCol, pos: [0.134 * s, 0.01 * s, 0.0] },
    // Nose bridge
    { geo: new THREE.ConeGeometry(0.026 * s, 0.065 * s, 4), color: skinCol, pos: [0, -0.005 * s, 0.155 * s], rot: [Math.PI * 0.44, 0, 0] },
    // Brow ridge
    { geo: new THREE.BoxGeometry(0.058 * s, 0.016 * s, 0.024 * s), color: browCol, pos: [-0.048 * s, 0.048 * s, 0.138 * s], rot: [0, 0.15, -0.08] },
    { geo: new THREE.BoxGeometry(0.058 * s, 0.016 * s, 0.024 * s), color: browCol, pos: [0.048 * s, 0.048 * s, 0.138 * s], rot: [0, -0.15, 0.08] },
    // Eyes
    { geo: new THREE.BoxGeometry(0.028 * s, 0.022 * s, 0.02 * s), color: eyeCol, pos: [-0.046 * s, 0.024 * s, 0.136 * s] },
    { geo: new THREE.BoxGeometry(0.028 * s, 0.022 * s, 0.02 * s), color: eyeCol, pos: [0.046 * s, 0.024 * s, 0.136 * s] }
  ];

  if (maskCol !== null) {
    parts.push(
      { geo: new THREE.CylinderGeometry(0.142 * s, 0.118 * s, 0.11 * s, 8), color: maskCol, pos: [0, -0.042 * s, 0.032 * s] },
      { geo: new THREE.ConeGeometry(0.115 * s, 0.11 * s, 6), color: maskCol, pos: [0, -0.11 * s, 0.055 * s], rot: [Math.PI, 0, 0] }
    );
  } else if (beardCol !== null) {
    parts.push(
      { geo: new THREE.CylinderGeometry(0.125 * s, 0.082 * s, 0.11 * s, 7), color: beardCol, pos: [0, -0.072 * s, 0.045 * s] },
      { geo: new THREE.ConeGeometry(0.085 * s, 0.11 * s, 6), color: beardCol, pos: [0, -0.14 * s, 0.068 * s], rot: [Math.PI, 0, 0] },
      { geo: new THREE.BoxGeometry(0.11 * s, 0.024 * s, 0.032 * s), color: beardCol, pos: [0, -0.034 * s, 0.14 * s] }
    );
  } else {
    parts.push({ geo: new THREE.BoxGeometry(0.052 * s, 0.011 * s, 0.018 * s), color: lipCol, pos: [0, -0.055 * s, 0.132 * s] });
  }

  return parts;
}

/**
 * Will — Young Ranger Apprentice wearing a hooded, mottled green-and-gray cloak,
 * sculpted leather gear, quiver, recurve longbow, and Saxe knife.
 */
export function createWillModel(textures) {
  const root = new THREE.Group();

  const cloakMat = new THREE.MeshStandardMaterial({
    map: textures.cloak,
    roughness: 0.9,
    metalness: 0.02,
    flatShading: false,
    side: THREE.DoubleSide
  });
  const bodyMat = vertexMat({ roughness: 0.82, metalness: 0.04 });
  const metalMat = metalVertexMat();

  const C_TUNIC = 0x3b4a36;
  const C_TUNIC_DARK = 0x2d392a;
  const C_LEATHER = 0x523925;
  const C_LEATHER_DARK = 0x392719;
  const C_SKIN = 0xddb998;
  const C_WOOD = 0x6f4c2c;
  const C_HORN = 0x2b241e;
  const C_BRASS = 0xc5a255;
  const C_STEEL = 0xc4ccd2;
  const C_HAIR = 0x4b3320;

  // Body container (drops smoothly when crouching)
  const body = new THREE.Group();
  root.add(body);

  // Sculpted Legs (trousers, knee folds, cuffed Ranger boots, soles)
  const leftLeg = new THREE.Group();
  leftLeg.position.set(-0.14, 0.78, 0);
  leftLeg.add(
    buildMergedMesh(
      makeSculptedLegParts({ trouserCol: 0x353b31, bootCol: 0x2f2218, cuffCol: 0x473322, soleCol: 0x1a130e }),
      bodyMat,
      { castShadow: true }
    )
  );

  const rightLeg = new THREE.Group();
  rightLeg.position.set(0.14, 0.78, 0);
  rightLeg.add(
    buildMergedMesh(
      makeSculptedLegParts({ trouserCol: 0x353b31, bootCol: 0x2f2218, cuffCol: 0x473322, soleCol: 0x1a130e }),
      bodyMat,
      { castShadow: true }
    )
  );

  body.add(leftLeg, rightLeg);

  // Torso & Upper Body pivot (rotates into side archery stance when aiming/drawing!)
  const upperBody = new THREE.Group();
  upperBody.position.set(0, 0.84, 0);
  body.add(upperBody);

  // Sculpted chest, waist, tunic skirt, belt, pouches, baldric, scabbard & quiver (merged -> 1 draw call!)
  const torsoParts = [
    // Tapered ribcage/chest & waist
    { geo: new THREE.CylinderGeometry(0.225, 0.178, 0.44, 12), color: C_TUNIC, pos: [0, 0.36, 0], scale: [1.05, 1, 0.82] },
    { geo: new THREE.CylinderGeometry(0.185, 0.215, 0.24, 12), color: C_TUNIC, pos: [0, 0.06, 0], scale: [1.04, 1, 0.84] },
    // Flared Ranger tunic skirt below belt
    { geo: new THREE.CylinderGeometry(0.215, 0.255, 0.22, 12), color: C_TUNIC_DARK, pos: [0, -0.1, 0], scale: [1.04, 1, 0.86] },
    // Stand-up tunic collar
    { geo: new THREE.CylinderGeometry(0.115, 0.135, 0.1, 10), color: C_TUNIC_DARK, pos: [0, 0.59, 0] },
    // Leather belt + side pouches
    { geo: new THREE.CylinderGeometry(0.222, 0.226, 0.09, 12), color: C_LEATHER, pos: [0, 0.02, 0], scale: [1.05, 1, 0.86] },
    { geo: new THREE.BoxGeometry(0.085, 0.12, 0.075), color: C_LEATHER_DARK, pos: [0.21, -0.02, 0.07] },
    { geo: new THREE.BoxGeometry(0.09, 0.04, 0.08), color: C_LEATHER, pos: [0.21, 0.035, 0.075] },
    { geo: new THREE.BoxGeometry(0.095, 0.11, 0.075), color: C_LEATHER_DARK, pos: [0.14, -0.02, -0.17] },
    // Diagonal leather chest baldric strap
    { geo: new THREE.BoxGeometry(0.055, 0.66, 0.035), color: C_LEATHER, pos: [0.01, 0.31, 0.165], rot: [0, 0, -0.58] },
    { geo: new THREE.BoxGeometry(0.055, 0.66, 0.035), color: C_LEATHER, pos: [0.01, 0.31, -0.165], rot: [0, 0, 0.58] },
    // Sculpted Saxe knife leather scabbard on left hip
    { geo: new THREE.BoxGeometry(0.052, 0.34, 0.085), color: C_LEATHER_DARK, pos: [-0.24, -0.07, 0.06], rot: [0.12, 0, 0.26] },
    { geo: new THREE.CylinderGeometry(0.022, 0.024, 0.11, 7), color: C_LEATHER, pos: [-0.285, 0.12, 0.08], rot: [0.12, 0, 0.26] },
    // Leather quiver body & rim on back
    { geo: new THREE.CylinderGeometry(0.072, 0.052, 0.56, 10), color: C_LEATHER, pos: [0.16, 0.4, -0.2], rot: [0.18, 0, -0.35] },
    { geo: new THREE.CylinderGeometry(0.082, 0.076, 0.065, 10), color: C_LEATHER_DARK, pos: [0.245, 0.64, -0.16], rot: [0.18, 0, -0.35] }
  ];
  // 5 fletched arrow ends protruding from quiver
  const qCenter = new THREE.Vector3(0.255, 0.68, -0.15);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const ox = Math.cos(a) * 0.03;
    const oz = Math.sin(a) * 0.026;
    torsoParts.push(
      { geo: new THREE.CylinderGeometry(0.008, 0.008, 0.14, 5), color: C_WOOD, pos: [qCenter.x + ox, qCenter.y, qCenter.z + oz], rot: [0.18, 0, -0.35] },
      { geo: new THREE.ConeGeometry(0.024, 0.085, 5), color: i % 2 === 0 ? 0xdce4d0 : 0x5c8556, pos: [qCenter.x + ox + 0.02, qCenter.y + 0.06, qCenter.z + oz + 0.01], rot: [0.18, 0, -0.35] }
    );
  }
  upperBody.add(buildMergedMesh(torsoParts, bodyMat, { castShadow: true }));

  // Metallic Ranger accents: Silver Oakleaf cloak clasp, belt buckle, scabbard fittings (1 draw call!)
  upperBody.add(
    buildMergedMesh(
      [
        { geo: new THREE.BoxGeometry(0.075, 0.075, 0.035), color: C_BRASS, pos: [0, 0.02, 0.2] },
        { geo: new THREE.CylinderGeometry(0.042, 0.036, 0.02, 8), color: 0xd9e4dc, pos: [0, 0.54, 0.195], rot: [Math.PI / 2, 0, 0] }, // Silver Oakleaf brooch!
        { geo: new THREE.BoxGeometry(0.062, 0.038, 0.095), color: C_BRASS, pos: [-0.268, 0.07, 0.075], rot: [0.12, 0, 0.26] },
        { geo: new THREE.SphereGeometry(0.026, 7, 5), color: C_STEEL, pos: [-0.302, 0.175, 0.09] }
      ],
      metalMat,
      { castShadow: false }
    )
  );

  // Iconic Mottled Ranger Cloak (smooth draped shoulder mantle + flowing curved back cape)
  const mantle = new THREE.Mesh(new THREE.ConeGeometry(0.43, 0.44, 14, 2, true), cloakMat);
  mantle.position.y = 0.48;
  mantle.scale.set(1.06, 1, 0.92);
  mantle.castShadow = true;
  upperBody.add(mantle);

  const cloakBack = new THREE.Group();
  cloakBack.position.set(0, 0.56, -0.13);
  const capeGeo = new THREE.CylinderGeometry(0.21, 0.47, 1.14, 14, 3, true, -Math.PI * 0.65, Math.PI * 1.3);
  // Subtle organic wave along cape hem
  const capePos = capeGeo.attributes.position;
  for (let i = 0; i < capePos.count; i++) {
    const y = capePos.getY(i);
    if (y < 0) {
      const ang = Math.atan2(capePos.getX(i), capePos.getZ(i));
      const wave = Math.sin(ang * 5) * 0.028 * (-y / 0.57);
      capePos.setZ(i, capePos.getZ(i) + wave);
    }
  }
  capeGeo.computeVertexNormals();
  const capeMesh = new THREE.Mesh(capeGeo, cloakMat);
  capeMesh.position.y = -0.55;
  capeMesh.rotation.y = Math.PI;
  capeMesh.castShadow = true;
  cloakBack.add(capeMesh);
  upperBody.add(cloakBack);

  // Head & Toggleable Ranger Hood (up over head vs. folded back on shoulders!)
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.72, 0);

  headGroup.add(
    buildMergedMesh(
      makeSculptedHeadParts({ skinCol: C_SKIN, browCol: C_HAIR, eyeCol: 0x20261e }),
      bodyMat,
      { castShadow: true }
    )
  );

  // Will's sculpted tousled Ranger hair (visible when hood is lowered!)
  const hairMesh = buildMergedMesh(
    [
      { geo: new THREE.SphereGeometry(0.162, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.64), color: C_HAIR, pos: [0, 0.04, -0.005], scale: [0.96, 1.02, 1.0] },
      { geo: new THREE.ConeGeometry(0.06, 0.12, 6), color: C_HAIR, pos: [-0.05, 0.11, 0.12], rot: [0.75, 0, 0.3] },
      { geo: new THREE.ConeGeometry(0.055, 0.11, 6), color: C_HAIR, pos: [0.04, 0.115, 0.12], rot: [0.8, 0, -0.25] },
      { geo: new THREE.SphereGeometry(0.095, 8, 6), color: C_HAIR, pos: [0, -0.01, -0.1], scale: [1.3, 1.0, 0.7] }
    ],
    bodyMat,
    { castShadow: false }
  );
  hairMesh.visible = false;
  headGroup.add(hairMesh);

  // Hood UP meshes (smoother cowl + sculpted rim framing face cleanly)
  const hoodUpGroup = new THREE.Group();
  const hoodOuter = new THREE.Mesh(new THREE.ConeGeometry(0.25, 0.39, 12, 2), cloakMat);
  hoodOuter.position.set(0, 0.085, -0.04);
  hoodOuter.rotation.x = -0.25;
  hoodOuter.castShadow = true;
  hoodUpGroup.add(hoodOuter);

  const hoodRim = new THREE.Mesh(new THREE.TorusGeometry(0.165, 0.032, 7, 12, Math.PI * 1.18), cloakMat);
  hoodRim.position.set(0, 0.03, 0.075);
  hoodRim.rotation.z = -Math.PI * 0.09;
  hoodUpGroup.add(hoodRim);
  headGroup.add(hoodUpGroup);

  // Folded hood resting behind neck when hood is DOWN
  const hoodDownMesh = new THREE.Mesh(new THREE.TorusGeometry(0.175, 0.058, 8, 14), cloakMat);
  hoodDownMesh.position.set(0, 0.565, -0.085);
  hoodDownMesh.rotation.x = Math.PI * 0.42;
  hoodDownMesh.visible = false;
  upperBody.add(hoodDownMesh);

  upperBody.add(headGroup);

  // Helper for sculpted forearm + leather archery bracer + hand with thumb
  const makeForearmMesh = () =>
    buildMergedMesh(
      [
        { geo: new THREE.SphereGeometry(0.058, 8, 6), color: C_TUNIC, pos: [0, 0, 0] },
        { geo: new THREE.CylinderGeometry(0.056, 0.05, 0.14, 10), color: C_TUNIC, pos: [0, -0.07, 0] },
        // Leather archery bracer with edge cuff
        { geo: new THREE.CylinderGeometry(0.055, 0.047, 0.145, 10), color: C_LEATHER, pos: [0, -0.2, 0] },
        { geo: new THREE.CylinderGeometry(0.058, 0.058, 0.022, 10), color: C_LEATHER_DARK, pos: [0, -0.135, 0] },
        // Sculpted hand & thumb
        { geo: new THREE.SphereGeometry(0.048, 8, 6), color: C_SKIN, pos: [0, -0.29, 0.005], scale: [0.88, 1.08, 0.78] },
        { geo: new THREE.CylinderGeometry(0.016, 0.014, 0.055, 6), color: C_SKIN, pos: [0.032, -0.285, 0.03], rot: [0.5, 0, -0.5] }
      ],
      bodyMat,
      { castShadow: true }
    );

  // Left Arm (Bow Arm — 'YXZ' order so horizontal Ry cancels upperBody stance cleanly!)
  const leftArm = new THREE.Group();
  leftArm.rotation.order = 'YXZ';
  leftArm.position.set(-0.26, 0.54, 0.02);
  const lUpper = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.06, 0.31, 10), cloakMat);
  lUpper.position.y = -0.15;
  lUpper.castShadow = true;
  leftArm.add(lUpper);

  const leftForearm = new THREE.Group();
  leftForearm.position.set(0, -0.29, 0);
  leftForearm.add(makeForearmMesh());
  leftArm.add(leftForearm);

  // Properly oriented Recurve Longbow seated cleanly inside left grip hand (0,0,0 = riser grip!)
  const bowGroup = new THREE.Group();
  bowGroup.position.set(0, -0.3, 0);
  bowGroup.rotation.set(Math.PI / 2, 0, -0.12);

  const bowRadius = 0.95;
  const bowArc = Math.PI * 0.44;
  const tipY = Math.sin(bowArc / 2) * bowRadius;
  const braceZ = -(1 - Math.cos(bowArc / 2)) * bowRadius;

  // Merged bow stave, sculpted riser, leather grip wrap & horn nock tips (1 draw call!)
  const bowStaveGeo = new THREE.TorusGeometry(bowRadius, 0.022, 8, 22, bowArc);
  const bowMesh = buildMergedMesh(
    [
      { geo: bowStaveGeo, color: C_WOOD, pos: [0, 0, -bowRadius], rot: [0, -Math.PI / 2, -bowArc / 2], order: 'YXZ' },
      // Contoured riser & leather grip
      { geo: new THREE.CylinderGeometry(0.031, 0.031, 0.17, 10), color: C_LEATHER, pos: [0, 0, 0] },
      { geo: new THREE.CylinderGeometry(0.035, 0.028, 0.04, 10), color: C_LEATHER_DARK, pos: [0, 0.095, 0] },
      { geo: new THREE.CylinderGeometry(0.028, 0.035, 0.04, 10), color: C_LEATHER_DARK, pos: [0, -0.095, 0] },
      // Horn bow tip nocks
      { geo: new THREE.ConeGeometry(0.022, 0.075, 7), color: C_HORN, pos: [0, tipY + 0.02, braceZ - 0.015], rot: [-0.45, 0, 0] },
      { geo: new THREE.ConeGeometry(0.022, 0.075, 7), color: C_HORN, pos: [0, -tipY - 0.02, braceZ - 0.015], rot: [Math.PI + 0.45, 0, 0] }
    ],
    bodyMat,
    { castShadow: true }
  );
  bowGroup.add(bowMesh);

  // Dynamic bowstring connecting top limb tip -> nock point -> bottom limb tip
  const stringGeo = new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(0, tipY, braceZ),
    new THREE.Vector3(0, 0, braceZ),
    new THREE.Vector3(0, -tipY, braceZ)
  ]);
  const bowString = new THREE.Line(
    stringGeo,
    new THREE.LineBasicMaterial({ color: 0xeee6ce })
  );
  bowGroup.add(bowString);

  // Nocked arrow: shaft length 0.86m (nock at local z = -0.43), mathematically locked to string!
  const nockedArrow = createArrowMesh();
  nockedArrow.position.set(0.026, 0.035, braceZ + 0.43);
  nockedArrow.visible = false;
  bowGroup.add(nockedArrow);

  const arrowMuzzleAnchor = new THREE.Object3D();
  arrowMuzzleAnchor.position.set(0.026, 0.035, 0.35);
  bowGroup.add(arrowMuzzleAnchor);

  leftForearm.add(bowGroup);

  // Right Arm (Drawing Arm with elbow joint)
  const rightArm = new THREE.Group();
  rightArm.rotation.order = 'YXZ';
  rightArm.position.set(0.26, 0.54, 0.02);
  const rUpper = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.06, 0.31, 10), cloakMat);
  rUpper.position.y = -0.15;
  rUpper.castShadow = true;
  rightArm.add(rUpper);

  const rightForearm = new THREE.Group();
  rightForearm.position.set(0, -0.29, 0);
  rightForearm.add(makeForearmMesh());
  rightArm.add(rightForearm);

  const heldKnife = createSaxeKnifeMesh();
  heldKnife.position.set(0, -0.31, 0.08);
  heldKnife.rotation.x = Math.PI / 2;
  heldKnife.visible = false;
  rightForearm.add(heldKnife);

  upperBody.add(leftArm, rightArm);

  const cloakColorBase = new THREE.Color(0xffffff);
  const cloakColorCur = new THREE.Color(0xffffff);
  let releaseTimer = 0;
  let hoodCamoTilt = 0;

  return {
    root,
    body,
    upperBody,
    leftLeg,
    rightLeg,
    leftArm,
    leftForearm,
    rightArm,
    rightForearm,
    headGroup,
    cloakBack,
    cloakMat,
    bowGroup,
    bowString,
    nockedArrow,
    arrowMuzzleAnchor,
    heldKnife,
    triggerBowRelease() {
      releaseTimer = 0.28;
    },
    setHoodUp(isUp) {
      hoodUpGroup.visible = Boolean(isUp);
      hairMesh.visible = !isUp;
      hoodDownMesh.visible = !isUp;
    },
    getArrowMuzzleWorld(targetVec = new THREE.Vector3()) {
      root.updateMatrixWorld(true);
      return arrowMuzzleAnchor.getWorldPosition(targetVec);
    },
    setCloakCamouflage(blendAmount, envColor, dt) {
      const targetColor = cloakColorBase.clone().lerp(envColor, blendAmount);
      cloakColorCur.lerp(targetColor, Math.min(1, dt * 6.5));
      cloakMat.color.copy(cloakColorCur);
      cloakMat.roughness = 0.9 + blendAmount * 0.08;
      hoodCamoTilt += (blendAmount * 0.14 - hoodCamoTilt) * Math.min(1, dt * 8);
    },
    updateAnimation({
      dt,
      speed,
      crouched,
      mounted,
      weapon,
      aiming = false,
      drawAmount = 0,
      aimPitch = 0,
      time
    }) {
      releaseTimer = Math.max(0, releaseTimer - dt);

      const targetBodyY = mounted ? 0.0 : crouched ? -0.34 : 0;
      body.position.y += (targetBodyY - body.position.y) * Math.min(1, dt * 12);

      const bowActive = weapon === 'bow' && (aiming || drawAmount > 0.01 || releaseTimer > 0);
      const targetLean = crouched ? (bowActive ? 0.1 : 0.24) : 0;
      body.rotation.x += (targetLean - body.rotation.x) * Math.min(1, dt * 10);

      cloakBack.rotation.x = 0.08 + Math.min(0.6, speed * 0.055) + Math.sin(time * 4.2) * 0.04;

      if (mounted) {
        leftLeg.rotation.x = -0.35;
        rightLeg.rotation.x = -0.35;
        leftLeg.rotation.z = -0.42;
        rightLeg.rotation.z = 0.42;
      } else {
        leftLeg.rotation.z = 0;
        rightLeg.rotation.z = 0;
        const swing = speed > 0.3 ? Math.sin(time * (speed > 6 ? 13 : 8.5)) * Math.min(0.72, speed * 0.1) : 0;
        leftLeg.rotation.x = swing;
        rightLeg.rotation.x = -swing;
      }

      bowGroup.visible = weapon === 'bow';
      heldKnife.visible = weapon === 'knife';

      const lerpRate = Math.min(1, dt * 16);
      const clampedPitch = Math.max(-0.55, Math.min(0.7, aimPitch));

      if (bowActive) {
        upperBody.rotation.y += (-0.48 - upperBody.rotation.y) * lerpRate;
        headGroup.rotation.y += (0.48 - headGroup.rotation.y) * lerpRate;
        headGroup.rotation.x += (clampedPitch * 0.72 - headGroup.rotation.x) * lerpRate;

        leftArm.rotation.x += (-Math.PI / 2 + clampedPitch - leftArm.rotation.x) * lerpRate;
        leftArm.rotation.y += (0.48 - leftArm.rotation.y) * lerpRate;
        leftArm.rotation.z += (0 - leftArm.rotation.z) * lerpRate;
        leftForearm.rotation.x += (0 - leftForearm.rotation.x) * lerpRate;
        leftForearm.rotation.y += (0 - leftForearm.rotation.y) * lerpRate;
        leftForearm.rotation.z += (0 - leftForearm.rotation.z) * lerpRate;

        bowGroup.rotation.x += (Math.PI / 2 - bowGroup.rotation.x) * lerpRate;
        bowGroup.rotation.y += (0 - bowGroup.rotation.y) * lerpRate;
        bowGroup.rotation.z += (-0.12 - bowGroup.rotation.z) * lerpRate;

        const draw = Math.max(0, Math.min(1, drawAmount));
        const relKick = releaseTimer > 0 ? Math.sin((releaseTimer / 0.28) * Math.PI) * 0.28 : 0;

        const rArmX = -Math.PI / 2 + clampedPitch * 0.85 + draw * 0.35 + relKick;
        const rArmY = -0.18 - draw * 0.65 - relKick * 0.4;
        const rArmZ = -0.22 - draw * 0.42;
        rightArm.rotation.x += (rArmX - rightArm.rotation.x) * lerpRate;
        rightArm.rotation.y += (rArmY - rightArm.rotation.y) * lerpRate;
        rightArm.rotation.z += (rArmZ - rightArm.rotation.z) * lerpRate;

        const rForeX = -0.25 - draw * 1.15;
        const rForeZ = 0.25 + draw * 0.55;
        rightForearm.rotation.x += (rForeX - rightForearm.rotation.x) * lerpRate;
        rightForearm.rotation.z += (rForeZ - rightForearm.rotation.z) * lerpRate;

        const stringVib = releaseTimer > 0 ? Math.sin(time * 75) * 0.045 * (releaseTimer / 0.28) : 0;
        const pullBack = draw * 0.42;
        const tipFlex = draw * 0.045;
        const midZ = braceZ - pullBack + stringVib;

        const pos = bowString.geometry.attributes.position;
        pos.setXYZ(0, 0, tipY - tipFlex * 0.3, braceZ - tipFlex);
        pos.setXYZ(1, 0, 0, midZ);
        pos.setXYZ(2, 0, -(tipY - tipFlex * 0.3), braceZ - tipFlex);
        pos.needsUpdate = true;

        nockedArrow.visible = releaseTimer <= 0 && (aiming || draw > 0.01);
        nockedArrow.position.set(0.026, 0.035, midZ + 0.43);
      } else {
        upperBody.rotation.y += (0 - upperBody.rotation.y) * lerpRate;
        headGroup.rotation.y += (0 - headGroup.rotation.y) * lerpRate;
        headGroup.rotation.x += (hoodCamoTilt - headGroup.rotation.x) * lerpRate;

        const armSwing = mounted ? 0 : speed > 0.3 ? Math.sin(time * 8.5) * 0.32 : 0;

        if (weapon === 'bow') {
          leftArm.rotation.x += (-0.34 - armSwing * 0.4 - leftArm.rotation.x) * lerpRate;
          leftArm.rotation.y += (0.12 - leftArm.rotation.y) * lerpRate;
          leftArm.rotation.z += (0.16 - leftArm.rotation.z) * lerpRate;
          leftForearm.rotation.x += (-0.35 - leftForearm.rotation.x) * lerpRate;
          bowGroup.rotation.x += (0.72 - bowGroup.rotation.x) * lerpRate;
          bowGroup.rotation.y += (0 - bowGroup.rotation.y) * lerpRate;
          bowGroup.rotation.z += (-0.18 - bowGroup.rotation.z) * lerpRate;

          rightArm.rotation.x += (armSwing * 0.7 - rightArm.rotation.x) * lerpRate;
          rightArm.rotation.y += (0 - rightArm.rotation.y) * lerpRate;
          rightArm.rotation.z += (-0.08 - rightArm.rotation.z) * lerpRate;
          rightForearm.rotation.x += (-0.25 - rightForearm.rotation.x) * lerpRate;
          rightForearm.rotation.z += (0 - rightForearm.rotation.z) * lerpRate;
        } else {
          leftArm.rotation.x += (-armSwing - leftArm.rotation.x) * lerpRate;
          leftArm.rotation.y += (0 - leftArm.rotation.y) * lerpRate;
          leftArm.rotation.z += (0.06 - leftArm.rotation.z) * lerpRate;
          leftForearm.rotation.x += (-0.22 - leftForearm.rotation.x) * lerpRate;

          rightArm.rotation.x += (-0.55 + armSwing * 0.3 - rightArm.rotation.x) * lerpRate;
          rightArm.rotation.y += (0 - rightArm.rotation.y) * lerpRate;
          rightArm.rotation.z += (-0.08 - rightArm.rotation.z) * lerpRate;
          rightForearm.rotation.x += (-0.42 - rightForearm.rotation.x) * lerpRate;
          rightForearm.rotation.z += (0 - rightForearm.rotation.z) * lerpRate;
        }

        nockedArrow.visible = false;
        const pos = bowString.geometry.attributes.position;
        pos.setXYZ(0, 0, tipY, braceZ);
        pos.setXYZ(1, 0, 0, braceZ);
        pos.setXYZ(2, 0, -tipY, braceZ);
        pos.needsUpdate = true;
      }
    }
  };
}

/**
 * Tug — Sturdy, shaggy Ranger pony with sculpted head, bridle, Ranger saddle,
 * stirrups, saddlebags, shaggy mane/tail, and 4 animated tapered legs.
 */
export function createTugModel(textures) {
  const root = new THREE.Group();

  const coatMat = new THREE.MeshStandardMaterial({
    map: textures.horse,
    roughness: 0.9,
    metalness: 0.02,
    flatShading: false
  });
  const tackMat = vertexMat({ roughness: 0.78, metalness: 0.05 });
  const brassMat = metalVertexMat();

  const C_MANE = 0x2b2724;
  const C_HOOF = 0x1c1917;
  const C_SADDLE = 0x523622;
  const C_SADDLE_DARK = 0x3b2617;
  const C_BLANKET = 0x374c36;
  const C_BEDROLL = 0x676f5e;
  const C_EYE = 0x181513;

  const bodyGroup = new THREE.Group();
  bodyGroup.position.y = 1.08;
  root.add(bodyGroup);

  // Stocky smooth pony barrel, chest & hindquarters
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.41, 0.43, 1.34, 14), coatMat);
  barrel.rotation.x = Math.PI / 2;
  barrel.scale.set(0.95, 1.0, 1.04);
  barrel.castShadow = true;
  barrel.receiveShadow = true;
  bodyGroup.add(barrel);

  const chest = new THREE.Mesh(new THREE.SphereGeometry(0.43, 12, 10), coatMat);
  chest.position.set(0, 0.02, 0.62);
  chest.scale.set(0.94, 1.02, 1.0);
  chest.castShadow = true;
  bodyGroup.add(chest);

  const rump = new THREE.Mesh(new THREE.SphereGeometry(0.44, 12, 10), coatMat);
  rump.position.set(0, 0.04, -0.62);
  rump.scale.set(0.96, 1.0, 1.06);
  rump.castShadow = true;
  bodyGroup.add(rump);

  // Merged Ranger saddle, blanket, pommel/cantle, girth, bedroll, saddlebags & stirrup straps (1 draw call!)
  bodyGroup.add(
    buildMergedMesh(
      [
        // Shaped wool blanket
        { geo: new THREE.CylinderGeometry(0.455, 0.455, 0.78, 12, 1, false, -Math.PI * 0.48, Math.PI * 0.96), color: C_BLANKET, pos: [0, 0.04, -0.02], rot: [Math.PI / 2, 0, Math.PI / 2] },
        { geo: new THREE.BoxGeometry(0.84, 0.14, 0.76), color: C_BLANKET, pos: [0, 0.34, -0.02] },
        // Sculpted leather saddle seat, pommel & cantle
        { geo: new THREE.BoxGeometry(0.64, 0.11, 0.56), color: C_SADDLE, pos: [0, 0.43, -0.02] },
        { geo: new THREE.CylinderGeometry(0.16, 0.24, 0.14, 10), color: C_SADDLE_DARK, pos: [0, 0.51, 0.21], scale: [1.35, 1, 0.65] },
        { geo: new THREE.CylinderGeometry(0.19, 0.25, 0.14, 10), color: C_SADDLE_DARK, pos: [0, 0.51, -0.25], scale: [1.45, 1, 0.65] },
        // Rolled ranger bedroll behind cantle
        { geo: new THREE.CylinderGeometry(0.1, 0.1, 0.58, 10), color: C_BEDROLL, pos: [0, 0.49, -0.44], rot: [0, 0, Math.PI / 2] },
        // Girth strap & stirrup leathers
        { geo: new THREE.TorusGeometry(0.435, 0.026, 6, 16), color: C_SADDLE_DARK, pos: [0, 0.01, 0.04] },
        { geo: new THREE.BoxGeometry(0.035, 0.42, 0.055), color: C_SADDLE_DARK, pos: [-0.41, 0.14, 0.05], rot: [0, 0, 0.08] },
        { geo: new THREE.BoxGeometry(0.035, 0.42, 0.055), color: C_SADDLE_DARK, pos: [0.41, 0.14, 0.05], rot: [0, 0, -0.08] },
        // Saddlebags with flaps
        { geo: new THREE.BoxGeometry(0.17, 0.27, 0.34), color: C_SADDLE, pos: [-0.44, 0.15, -0.34] },
        { geo: new THREE.BoxGeometry(0.185, 0.08, 0.35), color: C_SADDLE_DARK, pos: [-0.445, 0.25, -0.34] },
        { geo: new THREE.BoxGeometry(0.17, 0.27, 0.34), color: C_SADDLE, pos: [0.44, 0.15, -0.34] },
        { geo: new THREE.BoxGeometry(0.185, 0.08, 0.35), color: C_SADDLE_DARK, pos: [0.445, 0.25, -0.34] }
      ],
      tackMat,
      { castShadow: true }
    )
  );

  // Brass stirrup irons & bag buckles
  bodyGroup.add(
    buildMergedMesh(
      [
        { geo: new THREE.TorusGeometry(0.055, 0.012, 6, 10), color: 0xbda158, pos: [-0.43, -0.08, 0.05], rot: [0, Math.PI / 2, 0] },
        { geo: new THREE.TorusGeometry(0.055, 0.012, 6, 10), color: 0xbda158, pos: [0.43, -0.08, 0.05], rot: [0, Math.PI / 2, 0] }
      ],
      brassMat,
      { castShadow: false }
    )
  );

  // Neck & Sculpted Shaggy Head
  const neckGroup = new THREE.Group();
  neckGroup.position.set(0, 0.22, 0.68);
  bodyGroup.add(neckGroup);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.31, 0.74, 12), coatMat);
  neck.position.set(0, 0.28, 0.16);
  neck.rotation.x = 0.56;
  neck.castShadow = true;
  neckGroup.add(neck);

  // Sculpted horse cranium & tapered muzzle using coat texture
  const headSkull = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 10), coatMat);
  headSkull.position.set(0, 0.61, 0.39);
  headSkull.scale.set(0.84, 0.94, 1.12);
  headSkull.castShadow = true;
  neckGroup.add(headSkull);

  const headBridge = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.148, 0.42, 10), coatMat);
  headBridge.position.set(0, 0.52, 0.58);
  headBridge.rotation.x = Math.PI * 0.61;
  headBridge.castShadow = true;
  neckGroup.add(headBridge);

  const earGeo = new THREE.ConeGeometry(0.048, 0.17, 7);
  const earL = new THREE.Mesh(earGeo, coatMat);
  earL.position.set(-0.095, 0.76, 0.34);
  earL.rotation.set(0.12, 0, 0.18);
  const earR = new THREE.Mesh(earGeo, coatMat);
  earR.position.set(0.095, 0.76, 0.34);
  earR.rotation.set(0.12, 0, -0.18);
  neckGroup.add(earL, earR);

  // Merged mane tufts, forelock, soft muzzle, eyes, leather bridle & reins (1 draw call!)
  const headAccParts = [
    // Soft dark muzzle & nostrils
    { geo: new THREE.SphereGeometry(0.105, 10, 8), color: C_MANE, pos: [0, 0.43, 0.77], scale: [0.95, 0.85, 0.9] },
    // Expressive eyes
    { geo: new THREE.SphereGeometry(0.028, 7, 5), color: C_EYE, pos: [-0.132, 0.61, 0.46] },
    { geo: new THREE.SphereGeometry(0.028, 7, 5), color: C_EYE, pos: [0.132, 0.61, 0.46] },
    // Leather bridle noseband, cheek straps & browband
    { geo: new THREE.TorusGeometry(0.112, 0.015, 6, 12), color: C_SADDLE_DARK, pos: [0, 0.47, 0.68], rot: [0.35, 0, 0] },
    { geo: new THREE.BoxGeometry(0.022, 0.028, 0.36), color: C_SADDLE_DARK, pos: [-0.122, 0.56, 0.52], rot: [0.35, 0.08, 0] },
    { geo: new THREE.BoxGeometry(0.022, 0.028, 0.36), color: C_SADDLE_DARK, pos: [0.122, 0.56, 0.52], rot: [0.35, -0.08, 0] },
    // Forelock tuft between ears
    { geo: new THREE.ConeGeometry(0.065, 0.19, 6), color: C_MANE, pos: [0, 0.73, 0.45], rot: [0.95, 0, 0] }
  ];
  for (let i = 0; i < 6; i++) {
    headAccParts.push({
      geo: new THREE.ConeGeometry(0.095, 0.24, 6),
      color: C_MANE,
      pos: [0, 0.14 + i * 0.11, -0.02 + i * 0.065],
      rot: [-0.62, 0, 0]
    });
  }
  neckGroup.add(buildMergedMesh(headAccParts, tackMat, { castShadow: false }));

  // Shaggy Tail (layered multi-lock cone)
  const tail = new THREE.Group();
  tail.position.set(0, 0.22, -0.96);
  tail.add(
    buildMergedMesh(
      [
        { geo: new THREE.CylinderGeometry(0.075, 0.12, 0.34, 8), color: C_MANE, pos: [0, -0.14, -0.05], rot: [0.34, 0, 0] },
        { geo: new THREE.ConeGeometry(0.13, 0.56, 8), color: C_MANE, pos: [0, -0.45, -0.14], rot: [0.22, 0, 0] }
      ],
      tackMat,
      { castShadow: true }
    )
  );
  bodyGroup.add(tail);

  // 4 Sturdy Tapered Legs with knees, shaggy fetlocks & beveled hooves
  function makeLeg(x, z) {
    const leg = new THREE.Group();
    leg.position.set(x, -0.18, z);

    const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.088, 0.46, 10), coatMat);
    upper.position.y = -0.21;
    upper.castShadow = true;
    const lower = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.068, 0.42, 10), coatMat);
    lower.position.y = -0.6;
    lower.castShadow = true;

    const lowerDetails = buildMergedMesh(
      [
        { geo: new THREE.ConeGeometry(0.098, 0.17, 7), color: C_MANE, pos: [0, -0.78, 0] },
        { geo: new THREE.CylinderGeometry(0.074, 0.088, 0.11, 9), color: C_HOOF, pos: [0, -0.865, 0.008] }
      ],
      tackMat,
      { castShadow: false }
    );
    leg.add(upper, lower, lowerDetails);
    bodyGroup.add(leg);
    return leg;
  }

  const legs = {
    fl: makeLeg(-0.25, 0.56),
    fr: makeLeg(0.25, 0.56),
    bl: makeLeg(-0.25, -0.56),
    br: makeLeg(0.25, -0.56)
  };

  const seatAnchor = new THREE.Object3D();
  seatAnchor.position.set(0, 1.48, -0.02);
  root.add(seatAnchor);

  return {
    root,
    bodyGroup,
    neckGroup,
    tail,
    legs,
    seatAnchor,
    updateAnimation({ speed, airborne, time }) {
      const gallop = speed > 8.5;
      const freq = gallop ? 13.5 : 8.5;
      const amp = airborne ? 0.55 : Math.min(0.75, speed * 0.075);

      if (airborne) {
        legs.fl.rotation.x = -0.85;
        legs.fr.rotation.x = -0.7;
        legs.bl.rotation.x = 0.72;
        legs.br.rotation.x = 0.62;
        bodyGroup.rotation.x = -0.14;
      } else if (speed > 0.35) {
        if (gallop) {
          legs.fl.rotation.x = Math.sin(time * freq) * amp;
          legs.fr.rotation.x = Math.sin(time * freq + 0.5) * amp;
          legs.bl.rotation.x = Math.sin(time * freq + Math.PI) * amp;
          legs.br.rotation.x = Math.sin(time * freq + Math.PI + 0.5) * amp;
        } else {
          legs.fl.rotation.x = Math.sin(time * freq) * amp;
          legs.br.rotation.x = Math.sin(time * freq) * amp;
          legs.fr.rotation.x = -Math.sin(time * freq) * amp;
          legs.bl.rotation.x = -Math.sin(time * freq) * amp;
        }
        bodyGroup.position.y = 1.08 + Math.abs(Math.sin(time * freq)) * (gallop ? 0.1 : 0.045);
        bodyGroup.rotation.x = Math.sin(time * freq) * (gallop ? 0.06 : 0.02);
      } else {
        legs.fl.rotation.x *= 0.85;
        legs.fr.rotation.x *= 0.85;
        legs.bl.rotation.x *= 0.85;
        legs.br.rotation.x *= 0.85;
        bodyGroup.position.y = 1.08 + Math.sin(time * 2.2) * 0.014;
        bodyGroup.rotation.x *= 0.85;
      }

      neckGroup.rotation.x = speed > 0.4 ? Math.sin(time * freq) * 0.08 : Math.sin(time * 1.4) * 0.05;
      tail.rotation.z = Math.sin(time * 3.1) * 0.14;
    }
  };
}

/**
 * Forest Bandit with sculpted humanoid anatomy, distinct archetype armor/gear,
 * and preserved Head & Body hitParts for stealth headshot detection.
 * Supports: standard, archer, lanternBearer, flanker, mountedRider, warlordBoss.
 */
export function createBanditModel(variant = false) {
  const opts = typeof variant === 'boolean' ? { isArcher: variant } : variant || {};
  const isArcher = Boolean(opts.isArcher);
  const isLantern = Boolean(opts.isLanternBearer);
  const isFlanker = Boolean(opts.isFlanker);
  const isBoss = Boolean(opts.isBoss);
  const isMounted = Boolean(opts.isMounted);

  const root = new THREE.Group();

  const bodyMat = vertexMat({ roughness: 0.83, metalness: 0.05 });
  const metalMat = metalVertexMat({ roughness: 0.34, metalness: 0.7 });

  const tunicColor = isBoss ? 0x2b1618 : isFlanker ? 0x2d3539 : isArcher ? 0x4f3626 : 0x522e28;
  const trimColor = isBoss ? 0x6f1d1d : isFlanker ? 0x1e2428 : isArcher ? 0x3b2c22 : 0x322623;
  const leatherColor = isBoss ? 0x2c1f1a : 0x4a3321;
  const trouserColor = 0x2c2520;
  const bootColor = 0x211914;
  const skinColor = 0xd5aa86;
  const ironColor = isBoss ? 0x5b626b : 0x868f97;
  const brassColor = 0xb8964c;

  // Optional sculpted dark bandit warhorse for mounted raiders
  let horseRig = null;
  if (isMounted) {
    horseRig = new THREE.Group();
    const C_COAT = 0x2d2622;
    const C_MANE = 0x181412;
    const C_SADDLE = 0x4a2920;

    // Merged warhorse torso, neck, sculpted head, ears, mane, saddle & tail (1 draw call!)
    horseRig.add(
      buildMergedMesh(
        [
          { geo: new THREE.CylinderGeometry(0.39, 0.41, 1.38, 12), color: C_COAT, pos: [0, 1.05, 0], rot: [Math.PI / 2, 0, 0] },
          { geo: new THREE.SphereGeometry(0.41, 10, 8), color: C_COAT, pos: [0, 1.07, 0.64] },
          { geo: new THREE.SphereGeometry(0.42, 10, 8), color: C_COAT, pos: [0, 1.08, -0.64] },
          { geo: new THREE.CylinderGeometry(0.18, 0.29, 0.72, 10), color: C_COAT, pos: [0, 1.44, 0.8], rot: [0.54, 0, 0] },
          { geo: new THREE.SphereGeometry(0.17, 10, 8), color: C_COAT, pos: [0, 1.72, 1.01], scale: [0.85, 0.94, 1.12] },
          { geo: new THREE.CylinderGeometry(0.095, 0.14, 0.4, 9), color: C_COAT, pos: [0, 1.63, 1.19], rot: [Math.PI * 0.6, 0, 0] },
          { geo: new THREE.SphereGeometry(0.095, 8, 6), color: C_MANE, pos: [0, 1.54, 1.37] },
          { geo: new THREE.ConeGeometry(0.045, 0.16, 6), color: C_COAT, pos: [-0.09, 1.87, 0.96], rot: [0.1, 0, 0.15] },
          { geo: new THREE.ConeGeometry(0.045, 0.16, 6), color: C_COAT, pos: [0.09, 1.87, 0.96], rot: [0.1, 0, -0.15] },
          { geo: new THREE.BoxGeometry(0.72, 0.16, 0.62), color: C_SADDLE, pos: [0, 1.46, -0.02] },
          { geo: new THREE.ConeGeometry(0.12, 0.62, 7), color: C_MANE, pos: [0, 0.88, -1.08], rot: [0.3, 0, 0] }
        ],
        bodyMat,
        { castShadow: true }
      )
    );

    const hLegs = [];
    for (const [lx, lz] of [[-0.24, 0.55], [0.24, 0.55], [-0.24, -0.55], [0.24, -0.55]]) {
      const leg = new THREE.Group();
      leg.position.set(lx, 0.92, lz);
      leg.add(
        buildMergedMesh(
          [
            { geo: new THREE.CylinderGeometry(0.105, 0.075, 0.48, 8), color: C_COAT, pos: [0, -0.24, 0] },
            { geo: new THREE.CylinderGeometry(0.072, 0.06, 0.38, 8), color: C_COAT, pos: [0, -0.64, 0] },
            { geo: new THREE.CylinderGeometry(0.068, 0.08, 0.1, 8), color: C_MANE, pos: [0, -0.87, 0] }
          ],
          bodyMat,
          { castShadow: true }
        )
      );
      horseRig.add(leg);
      hLegs.push(leg);
    }
    horseRig.userData.legs = hLegs;
    root.add(horseRig);
  }

  const rig = new THREE.Group();
  if (isMounted) rig.position.y = 0.95;
  if (isBoss) rig.scale.set(1.32, 1.32, 1.32);
  root.add(rig);

  // Hip-pivoted sculpted legs (natural walking stride + boots!)
  const leftLeg = new THREE.Group();
  leftLeg.position.set(-0.15, 0.78, 0);
  leftLeg.add(
    buildMergedMesh(
      makeSculptedLegParts({ trouserCol: trouserColor, bootCol: bootColor, cuffCol: leatherColor, scale: 1.02 }),
      bodyMat,
      { castShadow: true }
    )
  );

  const rightLeg = new THREE.Group();
  rightLeg.position.set(0.15, 0.78, 0);
  rightLeg.add(
    buildMergedMesh(
      makeSculptedLegParts({ trouserCol: trouserColor, bootCol: bootColor, cuffCol: leatherColor, scale: 1.02 }),
      bodyMat,
      { castShadow: true }
    )
  );

  // Sculpted Torso, Layered Tunic Skirt, Belt, Pouches, Baldric & Sloped Shoulder Pauldrons (merged -> 1 draw call!)
  const torsoParts = [
    // Tapered broad chest & narrower waist
    { geo: new THREE.CylinderGeometry(0.275, 0.21, 0.48, 9), color: tunicColor, pos: [0, 1.24, 0], scale: [1.08, 1, 0.82] },
    { geo: new THREE.CylinderGeometry(0.215, 0.24, 0.24, 9), color: tunicColor, pos: [0, 0.92, 0], scale: [1.04, 1, 0.84] },
    // Layered tunic skirt / tassets over hips
    { geo: new THREE.CylinderGeometry(0.242, 0.278, 0.22, 9), color: trimColor, pos: [0, 0.74, 0], scale: [1.04, 1, 0.86] },
    // Collar / gorget base
    { geo: new THREE.CylinderGeometry(0.13, 0.175, 0.1, 8), color: trimColor, pos: [0, 1.5, 0] },
    // Heavy leather belt & hip pouches
    { geo: new THREE.CylinderGeometry(0.248, 0.252, 0.1, 9), color: leatherColor, pos: [0, 0.86, 0], scale: [1.06, 1, 0.86] },
    { geo: new THREE.BoxGeometry(0.095, 0.13, 0.08), color: 0x352316, pos: [-0.235, 0.81, 0.07] },
    { geo: new THREE.BoxGeometry(0.095, 0.13, 0.08), color: 0x352316, pos: [0.235, 0.81, -0.05] },
    // Cross-chest leather harness / baldric
    { geo: new THREE.BoxGeometry(0.065, 0.68, 0.04), color: leatherColor, pos: [0, 1.2, 0.195], rot: [0, 0, -0.56] },
    { geo: new THREE.BoxGeometry(0.065, 0.68, 0.04), color: leatherColor, pos: [0, 1.2, -0.195], rot: [0, 0, 0.56] },
    // Sloped sculpted shoulder caps tucked cleanly into upper torso
    { geo: new THREE.SphereGeometry(isBoss ? 0.175 : 0.135, 7, 5), color: trimColor, pos: [-0.275, 1.41, 0], scale: [1.1, 0.78, 0.96] },
    { geo: new THREE.SphereGeometry(isBoss ? 0.175 : 0.135, 7, 5), color: trimColor, pos: [0.275, 1.41, 0], scale: [1.1, 0.78, 0.96] }
  ];

  // Archer back quiver with arrows
  if (isArcher || isMounted) {
    torsoParts.push(
      { geo: new THREE.CylinderGeometry(0.068, 0.052, 0.52, 8), color: leatherColor, pos: [0.16, 1.24, -0.22], rot: [0.18, 0, -0.34] },
      { geo: new THREE.ConeGeometry(0.032, 0.1, 5), color: 0xc9b892, pos: [0.24, 1.52, -0.17], rot: [0.18, 0, -0.34] },
      { geo: new THREE.ConeGeometry(0.032, 0.1, 5), color: 0x8f342c, pos: [0.27, 1.5, -0.19], rot: [0.18, 0, -0.34] }
    );
  }

  const torso = buildMergedMesh(torsoParts, bodyMat, { castShadow: true, hitPart: 'body' });

  // Metallic armor & trim on torso (belt buckle, Boss breastplate & iron pauldrons, brigand studs)
  const torsoMetalParts = [
    { geo: new THREE.BoxGeometry(0.085, 0.085, 0.04), color: brassColor, pos: [0, 0.86, 0.225] }
  ];
  if (isBoss) {
    torsoMetalParts.push(
      { geo: new THREE.CylinderGeometry(0.282, 0.222, 0.42, 9), color: ironColor, pos: [0, 1.24, 0.015], scale: [1.06, 1, 0.83] },
      { geo: new THREE.SphereGeometry(0.185, 9, 7, 0, Math.PI * 2, 0, Math.PI * 0.55), color: ironColor, pos: [-0.3, 1.44, 0], rot: [0, 0, 0.28], scale: [1.1, 0.86, 1.0] },
      { geo: new THREE.SphereGeometry(0.185, 9, 7, 0, Math.PI * 2, 0, Math.PI * 0.55), color: ironColor, pos: [0.3, 1.44, 0], rot: [0, 0, -0.28], scale: [1.1, 0.86, 1.0] },
      { geo: new THREE.ConeGeometry(0.035, 0.13, 5), color: 0xb6bec6, pos: [-0.38, 1.56, 0], rot: [0, 0, 0.42] },
      { geo: new THREE.ConeGeometry(0.035, 0.13, 5), color: 0xb6bec6, pos: [0.38, 1.56, 0], rot: [0, 0, -0.42] }
    );
  } else if (!isArcher && !isFlanker) {
    // Contoured curved iron cuirass hugging chest & riveted shoulder pauldrons
    torsoMetalParts.push(
      {
        geo: new THREE.CylinderGeometry(0.282, 0.22, 0.36, 9, 1, false, -Math.PI * 0.36, Math.PI * 0.72),
        color: 0x6c737b,
        pos: [0, 1.25, 0.015],
        scale: [1.07, 1, 0.84]
      },
      { geo: new THREE.SphereGeometry(0.115, 7, 5, 0, Math.PI * 2, 0, Math.PI * 0.52), color: 0x6c737b, pos: [-0.285, 1.45, 0], rot: [0, 0, 0.26] },
      { geo: new THREE.SphereGeometry(0.115, 7, 5, 0, Math.PI * 2, 0, Math.PI * 0.52), color: 0x6c737b, pos: [0.285, 1.45, 0], rot: [0, 0, -0.26] }
    );
  }
  const torsoMetal = buildMergedMesh(torsoMetalParts, metalMat, { castShadow: false, hitPart: 'body' });

  if (isBoss) {
    const cape = new THREE.Mesh(
      new THREE.CylinderGeometry(0.26, 0.52, 1.22, 12, 2, true, -Math.PI * 0.55, Math.PI * 1.1),
      smoothMat(0x6b1c1c, { side: THREE.DoubleSide })
    );
    cape.position.set(0, 0.94, -0.22);
    cape.rotation.y = Math.PI;
    cape.castShadow = true;
    rig.add(cape);
  }

  // Sculpted Head + Archetype Headgear (beard / face mask / hood / brimmed iron helm / horned warlord helm)
  const headParts = makeSculptedHeadParts({
    skinCol: skinColor,
    browCol: 0x2e2118,
    eyeCol: 0x161412,
    scale: 1.06,
    beardCol: !isFlanker && !isBoss ? 0x3b281a : null,
    maskCol: isFlanker ? 0x1f2529 : null
  });

  // Cloth hood for Archers & Flankers (cleanly framing face)
  if (isArcher || isFlanker) {
    headParts.push(
      { geo: new THREE.ConeGeometry(0.235, 0.36, 9), color: trimColor, pos: [0, 0.11, -0.04], rot: [-0.24, 0, 0] },
      { geo: new THREE.TorusGeometry(0.165, 0.032, 5, 9, Math.PI * 1.16), color: trimColor, pos: [0, 0.04, 0.07], rot: [0, 0, -Math.PI * 0.08] }
    );
  }
  // Curved bone horns on Warlord Boss helm
  if (isBoss) {
    for (const s of [-1, 1]) {
      headParts.push(
        { geo: new THREE.CylinderGeometry(0.034, 0.048, 0.18, 6), color: 0xd6cbb2, pos: [s * 0.19, 0.17, 0.01], rot: [0.1, 0, -s * 0.78] },
        { geo: new THREE.ConeGeometry(0.034, 0.2, 6), color: 0xe6dec8, pos: [s * 0.3, 0.28, 0.03], rot: [0.15, 0, -s * 0.28] }
      );
    }
  }

  const head = buildMergedMesh(headParts, bodyMat, { castShadow: true, hitPart: 'head' });
  head.position.set(0, 1.72, 0);

  // Metallic Helm for Standard / Lantern / Boss
  let helm = null;
  if (!isArcher && !isFlanker) {
    const helmParts = [
      // Rounded steel helmet dome
      { geo: new THREE.SphereGeometry(0.185, 9, 6, 0, Math.PI * 2, 0, Math.PI * 0.56), color: ironColor, pos: [0, 0.06, 0.005] },
      // Riveted brow band & brim
      { geo: new THREE.CylinderGeometry(0.205, 0.225, 0.045, 9), color: isBoss ? brassColor : ironColor, pos: [0, 0.075, 0.005] },
      // Nasal guard bar
      { geo: new THREE.BoxGeometry(0.032, 0.115, 0.028), color: ironColor, pos: [0, 0.025, 0.182] }
    ];
    if (isBoss) {
      // Heavy Warlord cheek guards & ridge crest
      helmParts.push(
        { geo: new THREE.BoxGeometry(0.04, 0.16, 0.15), color: ironColor, pos: [-0.175, -0.02, 0.04], rot: [0, 0.18, 0.08] },
        { geo: new THREE.BoxGeometry(0.04, 0.16, 0.15), color: ironColor, pos: [0.175, -0.02, 0.04], rot: [0, -0.18, -0.08] },
        { geo: new THREE.BoxGeometry(0.038, 0.07, 0.34), color: brassColor, pos: [0, 0.23, 0] }
      );
    } else {
      // Subtle top boss knob on brigand kettle/spangenhelm
      helmParts.push({ geo: new THREE.ConeGeometry(0.042, 0.075, 6), color: ironColor, pos: [0, 0.26, 0.005] });
    }
    helm = buildMergedMesh(helmParts, metalMat, { castShadow: false, hitPart: 'head' });
    helm.position.set(0, 1.72, 0);
  }

  // Sculpted Arms (upper sleeve, elbow, bracer cuff, hand)
  const makeBanditArmParts = () => [
    { geo: new THREE.CylinderGeometry(0.08, 0.068, 0.32, 7), color: trimColor, pos: [0, -0.15, 0] },
    { geo: new THREE.SphereGeometry(0.066, 6, 4), color: trimColor, pos: [0, -0.31, 0] },
    { geo: new THREE.CylinderGeometry(0.066, 0.054, 0.26, 7), color: leatherColor, pos: [0, -0.44, 0] },
    { geo: new THREE.SphereGeometry(0.054, 6, 4), color: skinColor, pos: [0, -0.59, 0.01], scale: [0.9, 1.08, 0.85] }
  ];

  const leftArm = new THREE.Group();
  leftArm.position.set(-0.34, 1.42, 0.03);
  leftArm.add(buildMergedMesh(makeBanditArmParts(), bodyMat, { castShadow: true }));

  let lanternLight = null;
  if (isLantern) {
    leftArm.rotation.x = -0.7;
    // Wrought-iron lantern frame + warm glowing flame glass
    const frameParts = [
      { geo: new THREE.ConeGeometry(0.145, 0.09, 6), color: 0x2c2f33, pos: [0, -0.49, 0.17] },
      { geo: new THREE.CylinderGeometry(0.125, 0.115, 0.04, 6), color: 0x2c2f33, pos: [0, -0.75, 0.17] }
    ];
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
      frameParts.push({
        geo: new THREE.CylinderGeometry(0.012, 0.012, 0.24, 4),
        color: 0x2c2f33,
        pos: [Math.cos(a) * 0.105, -0.62, 0.17 + Math.sin(a) * 0.105]
      });
    }
    leftArm.add(buildMergedMesh(frameParts, metalMat, { castShadow: false }));

    const cage = new THREE.Mesh(
      new THREE.CylinderGeometry(0.095, 0.09, 0.22, 8),
      new THREE.MeshBasicMaterial({ color: 0xffd584 })
    );
    cage.position.set(0, -0.62, 0.17);
    lanternLight = new THREE.PointLight(0xffb84d, 2.2, 16, 1.5);
    lanternLight.position.set(0, -0.62, 0.17);
    leftArm.add(cage, lanternLight);
  }

  const rightArm = new THREE.Group();
  rightArm.position.set(0.34, 1.42, 0.03);
  const rArmParts = makeBanditArmParts();

  if (isArcher || isMounted) {
    // Detailed bandit recurve bow merged cleanly onto right arm
    rArmParts.push(
      { geo: new THREE.TorusGeometry(0.49, 0.024, 7, 14, Math.PI * 0.85), color: 0x5f3f24, pos: [0, -0.46, 0.18], rot: [0, Math.PI / 2, -Math.PI * 0.425] },
      { geo: new THREE.CylinderGeometry(0.03, 0.03, 0.14, 7), color: leatherColor, pos: [0, -0.46, 0.67] }
    );
    rightArm.add(buildMergedMesh(rArmParts, bodyMat, { castShadow: true }));
  } else {
    // Wooden haft merged into arm, glossy iron axe/war-axe head on metallic mesh
    rArmParts.push({
      geo: new THREE.CylinderGeometry(0.024, 0.028, isBoss ? 1.12 : 0.72, 8),
      color: 0x543820,
      pos: [0, -0.52, 0.24],
      rot: [Math.PI * 0.36, 0, 0]
    });
    rightArm.add(buildMergedMesh(rArmParts, bodyMat, { castShadow: true }));

    const weaponMetal = [
      { geo: new THREE.BoxGeometry(0.055, isBoss ? 0.34 : 0.22, isBoss ? 0.26 : 0.18), color: ironColor, pos: [0, -0.34, isBoss ? 0.58 : 0.45] },
      { geo: new THREE.CylinderGeometry(0.035, 0.035, 0.06, 6), color: brassColor, pos: [0, -0.71, -0.02], rot: [Math.PI * 0.36, 0, 0] }
    ];
    if (isBoss) {
      // Double-headed bearded Warlord battle-axe
      weaponMetal.push(
        { geo: new THREE.BoxGeometry(0.055, 0.3, 0.22), color: ironColor, pos: [0, -0.42, 0.36] },
        { geo: new THREE.ConeGeometry(0.045, 0.18, 5), color: 0xbac3cb, pos: [0, -0.25, 0.72], rot: [Math.PI * 0.36, 0, 0] }
      );
    }
    rightArm.add(buildMergedMesh(weaponMetal, metalMat, { castShadow: true }));
  }

  rig.add(leftLeg, rightLeg, torso, torsoMetal, head, leftArm, rightArm);
  if (helm) rig.add(helm);

  // Floating stylized Eye awareness icon (Yellow = Suspicious, Red = Alerted)
  const statusCanvas = document.createElement('canvas');
  statusCanvas.width = 96;
  statusCanvas.height = 64;
  const statusTex = new THREE.CanvasTexture(statusCanvas);
  const statusSprite = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: statusTex, transparent: true, depthTest: false })
  );
  statusSprite.position.set(0, isBoss ? 3.25 : isMounted ? 3.35 : 2.42, 0);
  statusSprite.scale.set(0.84, 0.56, 1);
  statusSprite.visible = false;
  root.add(statusSprite);

  return {
    root,
    rig,
    horseRig,
    lanternLight,
    leftLeg,
    rightLeg,
    leftArm,
    rightArm,
    head,
    torso,
    statusCanvas,
    statusTex,
    statusSprite,
    setStatusIcon(stateType, fillRatio = 1) {
      if (!stateType) {
        statusSprite.visible = false;
        return;
      }
      statusSprite.visible = true;
      const ctx = statusCanvas.getContext('2d');
      ctx.clearRect(0, 0, 96, 64);

      const isAlerted = stateType === 'alerted';
      const strokeCol = isAlerted ? '#ff4f47' : '#f2c94c';
      const irisCol = isAlerted ? '#ff3b30' : '#f2c94c';
      const glowCol = isAlerted ? 'rgba(255, 68, 58, 0.45)' : 'rgba(242, 201, 76, 0.35)';

      ctx.save();
      ctx.shadowColor = glowCol;
      ctx.shadowBlur = 10;

      const openH = isAlerted ? 22 : 11 + Math.min(1, fillRatio) * 9;
      ctx.beginPath();
      ctx.moveTo(10, 32);
      ctx.quadraticCurveTo(48, 32 - openH * 1.35, 86, 32);
      ctx.quadraticCurveTo(48, 32 + openH * 1.35, 10, 32);
      ctx.closePath();
      ctx.fillStyle = 'rgba(10, 14, 11, 0.84)';
      ctx.fill();
      ctx.lineWidth = 3.5;
      ctx.strokeStyle = strokeCol;
      ctx.stroke();

      ctx.clip();
      const irisR = isAlerted ? 12 : 9.5;
      ctx.beginPath();
      ctx.arc(48, 32, irisR, 0, Math.PI * 2);
      ctx.fillStyle = irisCol;
      ctx.fill();

      ctx.beginPath();
      ctx.arc(48, 32, isAlerted ? 5.2 : 4.2, 0, Math.PI * 2);
      ctx.fillStyle = '#0e110f';
      ctx.fill();

      ctx.beginPath();
      ctx.arc(51.5, 28.5, 2.1, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255,255,255,0.8)';
      ctx.fill();
      ctx.restore();

      if (!isAlerted) {
        const barW = 54;
        ctx.fillStyle = 'rgba(10, 14, 11, 0.72)';
        ctx.fillRect(21, 55, barW, 5);
        ctx.fillStyle = '#f2c94c';
        ctx.fillRect(21, 55, barW * Math.max(0.08, Math.min(1, fillRatio)), 5);
      }
      statusTex.needsUpdate = true;
    }
  };
}

/**
 * Wild Forest Deer — sculpted body, slender neck, head with ears/eyes,
 * branched antlers, and 4 animated tapered legs.
 */
export function createDeerModel(hasAntlers = true) {
  const root = new THREE.Group();
  const mat = vertexMat({ roughness: 0.88, metalness: 0.02 });
  const C_FUR = 0x8b6543;
  const C_BELLY = 0xd2bc9e;
  const C_ANTLER = 0xdacbb0;
  const C_NOSE = 0x1d1815;

  const bodyParts = [
    // Rounded barrel, chest & rump
    { geo: new THREE.CylinderGeometry(0.22, 0.24, 0.92, 10), color: C_FUR, pos: [0, 0.95, 0], rot: [Math.PI / 2, 0, 0], scale: [0.92, 1, 1.05] },
    { geo: new THREE.SphereGeometry(0.23, 10, 8), color: C_FUR, pos: [0, 0.96, 0.44] },
    { geo: new THREE.SphereGeometry(0.24, 10, 8), color: C_FUR, pos: [0, 0.96, -0.44] },
    { geo: new THREE.CylinderGeometry(0.16, 0.17, 0.72, 8), color: C_BELLY, pos: [0, 0.82, 0], rot: [Math.PI / 2, 0, 0] },
    // Slender neck & sculpted head
    { geo: new THREE.CylinderGeometry(0.095, 0.155, 0.58, 9), color: C_FUR, pos: [0, 1.29, 0.46], rot: [0.42, 0, 0] },
    { geo: new THREE.SphereGeometry(0.125, 10, 8), color: C_FUR, pos: [0, 1.56, 0.62], scale: [0.85, 0.9, 1.1] },
    { geo: new THREE.CylinderGeometry(0.052, 0.088, 0.24, 8), color: C_FUR, pos: [0, 1.51, 0.76], rot: [Math.PI * 0.55, 0, 0] },
    { geo: new THREE.SphereGeometry(0.044, 7, 5), color: C_NOSE, pos: [0, 1.49, 0.88] },
    { geo: new THREE.SphereGeometry(0.02, 6, 5), color: C_NOSE, pos: [-0.09, 1.57, 0.68] },
    { geo: new THREE.SphereGeometry(0.02, 6, 5), color: C_NOSE, pos: [0.09, 1.57, 0.68] },
    // Cupped ears & white tail
    { geo: new THREE.ConeGeometry(0.048, 0.16, 6), color: C_FUR, pos: [-0.1, 1.69, 0.56], rot: [-0.15, 0, 0.45] },
    { geo: new THREE.ConeGeometry(0.048, 0.16, 6), color: C_FUR, pos: [0.1, 1.69, 0.56], rot: [-0.15, 0, -0.45] },
    { geo: new THREE.ConeGeometry(0.08, 0.24, 6), color: C_BELLY, pos: [0, 1.04, -0.62], rot: [-0.62, 0, 0] }
  ];

  if (hasAntlers) {
    for (const side of [-1, 1]) {
      bodyParts.push(
        { geo: new THREE.CylinderGeometry(0.016, 0.024, 0.42, 6), color: C_ANTLER, pos: [side * 0.12, 1.8, 0.56], rot: [-0.22, 0, -side * 0.48] },
        { geo: new THREE.CylinderGeometry(0.01, 0.016, 0.2, 5), color: C_ANTLER, pos: [side * 0.17, 1.89, 0.61], rot: [0.35, 0, -side * 0.25] },
        { geo: new THREE.CylinderGeometry(0.01, 0.015, 0.18, 5), color: C_ANTLER, pos: [side * 0.22, 1.98, 0.52], rot: [-0.45, 0, -side * 0.62] }
      );
    }
  }
  root.add(buildMergedMesh(bodyParts, mat, { castShadow: true }));

  const legs = [];
  const offsets = [[-0.15, 0.36], [0.15, 0.36], [-0.15, -0.36], [0.15, -0.36]];
  for (const [x, z] of offsets) {
    const leg = new THREE.Group();
    leg.position.set(x, 0.78, z);
    leg.add(
      buildMergedMesh(
        [
          { geo: new THREE.CylinderGeometry(0.056, 0.04, 0.4, 7), color: C_FUR, pos: [0, -0.2, 0] },
          { geo: new THREE.CylinderGeometry(0.038, 0.03, 0.34, 7), color: C_FUR, pos: [0, -0.56, 0] },
          { geo: new THREE.CylinderGeometry(0.032, 0.038, 0.07, 7), color: C_NOSE, pos: [0, -0.75, 0] }
        ],
        mat,
        { castShadow: true }
      )
    );
    root.add(leg);
    legs.push(leg);
  }

  return { root, legs };
}

/**
 * Ranger Longbow Arrow mesh (+Z forward).
 */
export function createArrowMesh() {
  const g = new THREE.Group();
  const bodyMat = vertexMat({ roughness: 0.78 });
  const steelMat = metalVertexMat({ roughness: 0.28, metalness: 0.78 });

  g.add(
    buildMergedMesh(
      [
        { geo: new THREE.CylinderGeometry(0.012, 0.011, 0.86, 7), color: 0x7e5a36, rot: [Math.PI / 2, 0, 0] },
        { geo: new THREE.BoxGeometry(0.008, 0.09, 0.16), color: 0x7eb87a, pos: [0, 0, -0.34] },
        { geo: new THREE.BoxGeometry(0.09, 0.008, 0.16), color: 0xdbe3cf, pos: [0, 0, -0.34] }
      ],
      bodyMat,
      { castShadow: false }
    )
  );
  g.add(
    buildMergedMesh(
      [{ geo: new THREE.ConeGeometry(0.031, 0.135, 6), color: 0xc9d2d8, pos: [0, 0, 0.46], rot: [Math.PI / 2, 0, 0] }],
      steelMat,
      { castShadow: false }
    )
  );
  return g;
}

/**
 * Ranger Saxe Knife — heavy balanced throwing/utility blade (+Z tip).
 */
export function createSaxeKnifeMesh() {
  const g = new THREE.Group();
  const hiltMat = vertexMat({ roughness: 0.8 });
  const steelMat = metalVertexMat({ roughness: 0.24, metalness: 0.8 });

  g.add(
    buildMergedMesh(
      [
        { geo: new THREE.BoxGeometry(0.022, 0.088, 0.34), color: 0xd0d9df, pos: [0, 0, 0.14] },
        { geo: new THREE.ConeGeometry(0.048, 0.135, 5), color: 0xdee6eb, pos: [0, 0, 0.36], rot: [Math.PI / 2, 0, 0], scale: [0.38, 1, 1] },
        { geo: new THREE.BoxGeometry(0.055, 0.145, 0.032), color: 0xb9984d, pos: [0, 0, -0.03] },
        { geo: new THREE.SphereGeometry(0.034, 7, 5), color: 0xb9984d, pos: [0, 0, -0.22] }
      ],
      steelMat,
      { castShadow: false }
    )
  );
  g.add(
    buildMergedMesh(
      [{ geo: new THREE.CylinderGeometry(0.027, 0.031, 0.18, 8), color: 0x452d1d, pos: [0, 0, -0.13], rot: [Math.PI / 2, 0, 0] }],
      hiltMat,
      { castShadow: false }
    )
  );
  return g;
}

/**
 * Small forest pebble for silent distraction throws.
 */
export function createPebbleMesh() {
  return new THREE.Mesh(
    new THREE.DodecahedronGeometry(0.065, 1),
    smoothMat(0x8c8d84, { roughness: 0.92 })
  );
}

/**
 * Captured Villager NPC — full sculpted humanoid with arms, hands, hair,
 * face, laced tunic/vest, belt, boots, and toggleable hemp ropes.
 */
export function createVillagerModel() {
  const root = new THREE.Group();
  const bodyMat = vertexMat({ roughness: 0.85, metalness: 0.02 });

  const C_SHIRT = 0xc2b294;
  const C_VEST = 0x5d4a38;
  const C_PANTS = 0x3b332b;
  const C_BOOT = 0x2a1f16;
  const C_SKIN = 0xdfb998;
  const C_HAIR = 0x5b422a;
  const C_ROPE = 0xa88d5a;

  const body = new THREE.Group();
  root.add(body);

  const leftLeg = new THREE.Group();
  leftLeg.position.set(-0.13, 0.74, 0);
  leftLeg.add(
    buildMergedMesh(
      makeSculptedLegParts({ trouserCol: C_PANTS, bootCol: C_BOOT, cuffCol: 0x423020, scale: 0.95 }),
      bodyMat,
      { castShadow: true }
    )
  );

  const rightLeg = new THREE.Group();
  rightLeg.position.set(0.13, 0.74, 0);
  rightLeg.add(
    buildMergedMesh(
      makeSculptedLegParts({ trouserCol: C_PANTS, bootCol: C_BOOT, cuffCol: 0x423020, scale: 0.95 }),
      bodyMat,
      { castShadow: true }
    )
  );

  // Merged villager torso, laced vest, collar, belt, pouch, sculpted head & hair (1 draw call!)
  const upperParts = [
    { geo: new THREE.CylinderGeometry(0.21, 0.18, 0.44, 11), color: C_SHIRT, pos: [0, 1.18, 0], scale: [1.05, 1, 0.82] },
    { geo: new THREE.CylinderGeometry(0.185, 0.215, 0.24, 11), color: C_SHIRT, pos: [0, 0.88, 0], scale: [1.04, 1, 0.84] },
    { geo: new THREE.CylinderGeometry(0.228, 0.2, 0.42, 11), color: C_VEST, pos: [0, 1.18, -0.008], scale: [1.04, 1, 0.84] },
    { geo: new THREE.CylinderGeometry(0.21, 0.215, 0.08, 11), color: 0x463222, pos: [0, 0.82, 0], scale: [1.05, 1, 0.86] },
    { geo: new THREE.BoxGeometry(0.08, 0.1, 0.07), color: 0x3b2819, pos: [0.19, 0.78, 0.06] },
    // Hair crown + side locks
    { geo: new THREE.SphereGeometry(0.16, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.62), color: C_HAIR, pos: [0, 1.63, -0.01] },
    { geo: new THREE.SphereGeometry(0.09, 7, 5), color: C_HAIR, pos: [0, 1.56, -0.1], scale: [1.3, 1.0, 0.75] }
  ];
  for (const hp of makeSculptedHeadParts({ skinCol: C_SKIN, browCol: C_HAIR, scale: 0.98 })) {
    hp.pos = [hp.pos?.[0] || 0, (hp.pos?.[1] || 0) + 1.58, hp.pos?.[2] || 0];
    upperParts.push(hp);
  }
  const upperMesh = buildMergedMesh(upperParts, bodyMat, { castShadow: true });

  // Villager Arms (actually present now!)
  const makeVillagerArm = () =>
    buildMergedMesh(
      [
        { geo: new THREE.SphereGeometry(0.072, 8, 6), color: C_SHIRT, pos: [0, 0, 0] },
        { geo: new THREE.CylinderGeometry(0.068, 0.056, 0.28, 9), color: C_SHIRT, pos: [0, -0.14, 0] },
        { geo: new THREE.CylinderGeometry(0.052, 0.044, 0.24, 9), color: C_SKIN, pos: [0, -0.39, 0] },
        { geo: new THREE.SphereGeometry(0.046, 7, 5), color: C_SKIN, pos: [0, -0.52, 0.01] }
      ],
      bodyMat,
      { castShadow: true }
    );

  const leftArm = new THREE.Group();
  leftArm.position.set(-0.26, 1.34, 0.02);
  leftArm.add(makeVillagerArm());

  const rightArm = new THREE.Group();
  rightArm.position.set(0.26, 1.34, 0.02);
  rightArm.add(makeVillagerArm());

  // Coiled hemp binding ropes (visible while captive)
  const rope = buildMergedMesh(
    [
      { geo: new THREE.TorusGeometry(0.245, 0.026, 7, 14), color: C_ROPE, pos: [0, 1.08, 0], rot: [Math.PI / 2, 0, 0] },
      { geo: new THREE.TorusGeometry(0.24, 0.024, 7, 14), color: C_ROPE, pos: [0, 1.01, 0], rot: [Math.PI / 2 + 0.08, 0, 0] },
      { geo: new THREE.TorusGeometry(0.235, 0.024, 7, 14), color: C_ROPE, pos: [0, 0.94, 0], rot: [Math.PI / 2 - 0.06, 0, 0] }
    ],
    bodyMat,
    { castShadow: false }
  );

  body.add(leftLeg, rightLeg, upperMesh, leftArm, rightArm, rope);

  return {
    root,
    body,
    leftLeg,
    rightLeg,
    leftArm,
    rightArm,
    rope,
    setBound(bound) {
      rope.visible = bound;
      body.position.y = bound ? -0.35 : 0;
      leftArm.rotation.z = bound ? 0.14 : 0.08;
      rightArm.rotation.z = bound ? -0.14 : -0.08;
      leftArm.rotation.x = bound ? -0.35 : 0;
      rightArm.rotation.x = bound ? -0.35 : 0;
    }
  };
}
