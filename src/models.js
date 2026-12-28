import * as THREE from 'three';

function flatMat(color, extra = {}) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness: 0.88,
    metalness: 0.04,
    flatShading: true,
    ...extra
  });
}

/**
 * Will — Young Ranger Apprentice wearing a hooded, mottled green-and-gray cloak,
 * quiver, recurve longbow, and Saxe knife.
 */
export function createWillModel(textures) {
  const root = new THREE.Group();

  const cloakMat = new THREE.MeshStandardMaterial({
    map: textures.cloak,
    roughness: 0.92,
    metalness: 0.02,
    flatShading: true,
    side: THREE.DoubleSide
  });
  const tunicMat = flatMat(0x3a4736);
  const leatherMat = flatMat(0x4b3523);
  const bootMat = flatMat(0x2d2118);
  const skinMat = flatMat(0xdcb898);
  const woodMat = flatMat(0x6c4a2b);
  const steelMat = flatMat(0xbec6cc, { metalness: 0.55, roughness: 0.35 });

  // Body container (drops smoothly when crouching)
  const body = new THREE.Group();
  root.add(body);

  // Legs
  const leftLeg = new THREE.Group();
  leftLeg.position.set(-0.14, 0.78, 0);
  const legGeo = new THREE.CylinderGeometry(0.085, 0.072, 0.72, 6);
  const lLegMesh = new THREE.Mesh(legGeo, bootMat);
  lLegMesh.position.y = -0.36;
  lLegMesh.castShadow = true;
  leftLeg.add(lLegMesh);

  const rightLeg = new THREE.Group();
  rightLeg.position.set(0.14, 0.78, 0);
  const rLegMesh = new THREE.Mesh(legGeo, bootMat);
  rLegMesh.position.y = -0.36;
  rLegMesh.castShadow = true;
  rightLeg.add(rLegMesh);

  body.add(leftLeg, rightLeg);

  // Torso & Upper Body pivot (rotates into side archery stance when aiming/drawing!)
  const upperBody = new THREE.Group();
  upperBody.position.set(0, 0.84, 0);
  body.add(upperBody);

  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.19, 0.68, 7), tunicMat);
  torso.position.y = 0.28;
  torso.castShadow = true;
  upperBody.add(torso);

  // Leather belt & Saxe knife scabbard on hip
  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.215, 0.215, 0.1, 8), leatherMat);
  belt.position.y = 0.02;
  upperBody.add(belt);

  const scabbard = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.32, 0.09), leatherMat);
  scabbard.position.set(-0.23, -0.06, 0.08);
  scabbard.rotation.z = 0.28;
  upperBody.add(scabbard);

  // Iconic Mottled Ranger Cloak (layered mantle + flowing back cape)
  const mantle = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.44, 9, 1, true), cloakMat);
  mantle.position.y = 0.48;
  mantle.castShadow = true;
  upperBody.add(mantle);

  const cloakBack = new THREE.Group();
  cloakBack.position.set(0, 0.56, -0.14);
  const capeGeo = new THREE.CylinderGeometry(0.2, 0.46, 1.12, 8, 1, true, -Math.PI * 0.65, Math.PI * 1.3);
  const capeMesh = new THREE.Mesh(capeGeo, cloakMat);
  capeMesh.position.y = -0.54;
  capeMesh.rotation.y = Math.PI;
  capeMesh.castShadow = true;
  cloakBack.add(capeMesh);
  upperBody.add(cloakBack);

  // Quiver with fletched arrows on back
  const quiver = new THREE.Group();
  quiver.position.set(0.16, 0.4, -0.2);
  quiver.rotation.z = -0.35;
  quiver.rotation.x = 0.18;
  const qTube = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.052, 0.56, 6), leatherMat);
  quiver.add(qTube);
  for (let i = 0; i < 4; i++) {
    const fletch = new THREE.Mesh(
      new THREE.ConeGeometry(0.028, 0.09, 4),
      flatMat(i % 2 === 0 ? 0xd8e0cc : 0x5c8056)
    );
    fletch.position.set((i - 1.5) * 0.022, 0.31, (i % 2) * 0.02 - 0.01);
    quiver.add(fletch);
  }
  upperBody.add(quiver);

  // Head & Toggleable Ranger Hood (up over head vs. folded back on shoulders!)
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.72, 0);

  const face = new THREE.Mesh(new THREE.IcosahedronGeometry(0.155, 1), skinMat);
  face.position.z = 0.03;
  headGroup.add(face);

  // Will's tousled Ranger hair (visible when hood is lowered!)
  const hairMesh = new THREE.Mesh(
    new THREE.SphereGeometry(0.168, 7, 6, 0, Math.PI * 2, 0, Math.PI * 0.62),
    flatMat(0x4b3421)
  );
  hairMesh.position.set(0, 0.03, 0.01);
  hairMesh.visible = false;
  headGroup.add(hairMesh);

  // Hood UP meshes
  const hoodUpGroup = new THREE.Group();
  const hoodOuter = new THREE.Mesh(new THREE.ConeGeometry(0.25, 0.38, 7), cloakMat);
  hoodOuter.position.set(0, 0.06, -0.04);
  hoodOuter.rotation.x = -0.24;
  hoodOuter.castShadow = true;
  hoodUpGroup.add(hoodOuter);

  const hoodRim = new THREE.Mesh(new THREE.TorusGeometry(0.165, 0.045, 5, 8, Math.PI * 1.45), cloakMat);
  hoodRim.position.set(0, 0.01, 0.09);
  hoodRim.rotation.z = -Math.PI * 0.22;
  hoodUpGroup.add(hoodRim);
  headGroup.add(hoodUpGroup);

  // Folded hood resting behind neck when hood is DOWN
  const hoodDownMesh = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.06, 5, 8), cloakMat);
  hoodDownMesh.position.set(0, 0.56, -0.09);
  hoodDownMesh.rotation.x = Math.PI * 0.42;
  hoodDownMesh.visible = false;
  upperBody.add(hoodDownMesh);

  upperBody.add(headGroup);

  // Left Arm (Bow Arm — 'YXZ' order so horizontal Ry cancels upperBody stance cleanly!)
  const leftArm = new THREE.Group();
  leftArm.rotation.order = 'YXZ';
  leftArm.position.set(-0.26, 0.54, 0.02);
  const upperArmGeo = new THREE.CylinderGeometry(0.065, 0.058, 0.32, 6);
  const forearmGeo = new THREE.CylinderGeometry(0.056, 0.048, 0.3, 6);
  const lUpper = new THREE.Mesh(upperArmGeo, cloakMat);
  lUpper.position.y = -0.15;
  leftArm.add(lUpper);

  const leftForearm = new THREE.Group();
  leftForearm.position.set(0, -0.29, 0);
  const lFore = new THREE.Mesh(forearmGeo, tunicMat);
  lFore.position.y = -0.14;
  const lHand = new THREE.Mesh(new THREE.IcosahedronGeometry(0.052, 0), skinMat);
  lHand.position.y = -0.29;
  leftForearm.add(lFore, lHand);
  leftArm.add(leftForearm);

  // Properly oriented Bow Mount seated cleanly inside left grip hand (0,0,0 = riser grip!)
  const bowGroup = new THREE.Group();
  bowGroup.position.set(0, -0.3, 0);
  // Counter-rotate +PI/2 around X so when leftArm extends forward (-PI/2), bow stands VERTICAL (+Y) facing FORWARD (+Z)!
  bowGroup.rotation.set(Math.PI / 2, 0, -0.12);

  const bowRadius = 0.95;
  const bowArc = Math.PI * 0.44;
  const tipY = Math.sin(bowArc / 2) * bowRadius; // ~0.605m
  const braceZ = -(1 - Math.cos(bowArc / 2)) * bowRadius; // ~-0.218m

  const bowStave = new THREE.Mesh(
    new THREE.TorusGeometry(bowRadius, 0.024, 6, 16, bowArc),
    woodMat
  );
  // Rotate so midpoint of arc is at +Z, then shift back by bowRadius so grip sits at (0,0,0)
  bowStave.rotation.order = 'YXZ';
  bowStave.rotation.y = -Math.PI / 2;
  bowStave.rotation.z = -bowArc / 2;
  bowStave.position.z = -bowRadius;
  bowStave.castShadow = true;
  bowGroup.add(bowStave);

  // Leather wrapped bow riser grip seated directly in the grip hand
  const bowGrip = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.16, 6), leatherMat);
  bowGrip.position.set(0, 0, 0);
  bowGroup.add(bowGrip);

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

  // Exact world-space arrow launch anchor at the bow shelf
  const arrowMuzzleAnchor = new THREE.Object3D();
  arrowMuzzleAnchor.position.set(0.026, 0.035, 0.35);
  bowGroup.add(arrowMuzzleAnchor);

  leftForearm.add(bowGroup);

  // Right Arm (Drawing Arm with elbow joint — pulls string smoothly to cheek/jaw anchor!)
  const rightArm = new THREE.Group();
  rightArm.rotation.order = 'YXZ';
  rightArm.position.set(0.26, 0.54, 0.02);
  const rUpper = new THREE.Mesh(upperArmGeo, cloakMat);
  rUpper.position.y = -0.15;
  rightArm.add(rUpper);

  const rightForearm = new THREE.Group();
  rightForearm.position.set(0, -0.29, 0);
  const rFore = new THREE.Mesh(forearmGeo, tunicMat);
  rFore.position.y = -0.14;
  const rHand = new THREE.Mesh(new THREE.IcosahedronGeometry(0.052, 0), skinMat);
  rHand.position.y = -0.29;
  rightForearm.add(rFore, rHand);
  rightArm.add(rightForearm);

  // Held Saxe Knife in right hand (visible when Saxe Knife is active)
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
      cloakMat.roughness = 0.92 + blendAmount * 0.08;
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

      // Crouch lowering
      const targetBodyY = mounted ? 0.0 : crouched ? -0.34 : 0;
      body.position.y += (targetBodyY - body.position.y) * Math.min(1, dt * 12);

      // Hood & torso lean when crouched (straighten slightly while aiming bow)
      const bowActive = weapon === 'bow' && (aiming || drawAmount > 0.01 || releaseTimer > 0);
      const targetLean = crouched ? (bowActive ? 0.1 : 0.24) : 0;
      body.rotation.x += (targetLean - body.rotation.x) * Math.min(1, dt * 10);

      // Cloak flutter
      cloakBack.rotation.x = 0.08 + Math.min(0.6, speed * 0.055) + Math.sin(time * 4.2) * 0.04;

      // Leg stride or mounted saddle stance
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

      // Weapon visibility
      bowGroup.visible = weapon === 'bow';
      heldKnife.visible = weapon === 'knife';

      const lerpRate = Math.min(1, dt * 16);
      const clampedPitch = Math.max(-0.55, Math.min(0.7, aimPitch));

      if (bowActive) {
        // Side archer stance: turn shoulders ~28 deg so bow arm points cleanly forward, head looks down shaft
        upperBody.rotation.y += (-0.48 - upperBody.rotation.y) * lerpRate;
        headGroup.rotation.y += (0.48 - headGroup.rotation.y) * lerpRate;
        headGroup.rotation.x += (clampedPitch * 0.72 - headGroup.rotation.x) * lerpRate;

        // Extended Bow Arm (left) locked & aligned dead-straight toward target with live aimPitch!
        leftArm.rotation.x += (-Math.PI / 2 + clampedPitch - leftArm.rotation.x) * lerpRate;
        leftArm.rotation.y += (0.48 - leftArm.rotation.y) * lerpRate;
        leftArm.rotation.z += (0 - leftArm.rotation.z) * lerpRate;
        leftForearm.rotation.x += (0 - leftForearm.rotation.x) * lerpRate;
        leftForearm.rotation.y += (0 - leftForearm.rotation.y) * lerpRate;
        leftForearm.rotation.z += (0 - leftForearm.rotation.z) * lerpRate;

        // Vertical bow with subtle natural cant (~7 deg) aligned cleanly with arm
        bowGroup.rotation.x += (Math.PI / 2 - bowGroup.rotation.x) * lerpRate;
        bowGroup.rotation.y += (0 - bowGroup.rotation.y) * lerpRate;
        bowGroup.rotation.z += (-0.12 - bowGroup.rotation.z) * lerpRate;

        // Drawing Arm (right) pulls bowstring & arrow nock cleanly back to Will's cheek/jaw anchor!
        const draw = Math.max(0, Math.min(1, drawAmount));
        const relKick = releaseTimer > 0 ? Math.sin((releaseTimer / 0.28) * Math.PI) * 0.28 : 0;

        // Upper arm lifts to shoulder height and drives elbow back as draw increases 0 -> 1
        const rArmX = -Math.PI / 2 + clampedPitch * 0.85 + draw * 0.35 + relKick;
        const rArmY = -0.18 - draw * 0.65 - relKick * 0.4;
        const rArmZ = -0.22 - draw * 0.42;
        rightArm.rotation.x += (rArmX - rightArm.rotation.x) * lerpRate;
        rightArm.rotation.y += (rArmY - rightArm.rotation.y) * lerpRate;
        rightArm.rotation.z += (rArmZ - rightArm.rotation.z) * lerpRate;

        // Forearm bends cleanly inward so drawing hand meets cheek/jaw anchor at 100% draw
        const rForeX = -0.25 - draw * 1.15;
        const rForeZ = 0.25 + draw * 0.55;
        rightForearm.rotation.x += (rForeX - rightForearm.rotation.x) * lerpRate;
        rightForearm.rotation.z += (rForeZ - rightForearm.rotation.z) * lerpRate;

        // Animate bowstring pull + subtle limb flex + arrow nock LOCKED to string midpoint!
        const stringVib = releaseTimer > 0 ? Math.sin(time * 75) * 0.045 * (releaseTimer / 0.28) : 0;
        const pullBack = draw * 0.42;
        const tipFlex = draw * 0.045;
        const midZ = braceZ - pullBack + stringVib;

        const pos = bowString.geometry.attributes.position;
        pos.setXYZ(0, 0, tipY - tipFlex * 0.3, braceZ - tipFlex);
        pos.setXYZ(1, 0, 0, midZ);
        pos.setXYZ(2, 0, -(tipY - tipFlex * 0.3), braceZ - tipFlex);
        pos.needsUpdate = true;

        // Show nocked arrow while aiming/drawing (hide briefly right after arrow is loosed!)
        nockedArrow.visible = releaseTimer <= 0 && (aiming || draw > 0.01);
        // Arrow nock is at local z = -0.43 -> setting arrow.position.z = midZ + 0.43 locks nock directly onto string!
        nockedArrow.position.set(0.026, 0.035, midZ + 0.43);
      } else {
        // Relaxed carry / running / knife-ready stance (bow carried cleanly outside body, never clipping!)
        upperBody.rotation.y += (0 - upperBody.rotation.y) * lerpRate;
        headGroup.rotation.y += (0 - headGroup.rotation.y) * lerpRate;
        headGroup.rotation.x += (hoodCamoTilt - headGroup.rotation.x) * lerpRate;

        const armSwing = mounted ? 0 : speed > 0.3 ? Math.sin(time * 8.5) * 0.32 : 0;

        if (weapon === 'bow') {
          // Low-ready vertical-angled bow carry at Will's left side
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

        // Rest bowstring & hide nocked arrow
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
 * Tug — Sturdy, shaggy Ranger pony with saddle, mane, tail, and 4 animated legs.
 */
export function createTugModel(textures) {
  const root = new THREE.Group();

  const coatMat = new THREE.MeshStandardMaterial({
    map: textures.horse,
    roughness: 0.94,
    metalness: 0.02,
    flatShading: true
  });
  const maneMat = flatMat(0x2e2a27);
  const hoofMat = flatMat(0x1f1c19);
  const saddleMat = flatMat(0x4f3421);
  const blanketMat = flatMat(0x3a4d39);

  const bodyGroup = new THREE.Group();
  bodyGroup.position.y = 1.08;
  root.add(bodyGroup);

  // Stocky pony barrel
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.44, 1.38, 8), coatMat);
  barrel.rotation.x = Math.PI / 2;
  barrel.castShadow = true;
  barrel.receiveShadow = true;
  bodyGroup.add(barrel);

  const chest = new THREE.Mesh(new THREE.DodecahedronGeometry(0.43, 0), coatMat);
  chest.position.set(0, 0.02, 0.62);
  chest.castShadow = true;
  bodyGroup.add(chest);

  const rump = new THREE.Mesh(new THREE.DodecahedronGeometry(0.44, 0), coatMat);
  rump.position.set(0, 0.04, -0.62);
  rump.castShadow = true;
  bodyGroup.add(rump);

  // Saddle blanket & Ranger leather saddle
  const blanket = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.24, 0.74), blanketMat);
  blanket.position.set(0, 0.3, -0.02);
  bodyGroup.add(blanket);

  const saddle = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.14, 0.56), saddleMat);
  saddle.position.set(0, 0.42, -0.02);
  saddle.castShadow = true;
  bodyGroup.add(saddle);

  // Saddlebags
  const bagGeo = new THREE.BoxGeometry(0.18, 0.28, 0.32);
  const bagL = new THREE.Mesh(bagGeo, saddleMat);
  bagL.position.set(-0.44, 0.16, -0.34);
  const bagR = new THREE.Mesh(bagGeo, saddleMat);
  bagR.position.set(0.44, 0.16, -0.34);
  bodyGroup.add(bagL, bagR);

  // Neck & Shaggy Head
  const neckGroup = new THREE.Group();
  neckGroup.position.set(0, 0.22, 0.68);
  bodyGroup.add(neckGroup);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.3, 0.72, 7), coatMat);
  neck.position.set(0, 0.28, 0.16);
  neck.rotation.x = 0.55;
  neck.castShadow = true;
  neckGroup.add(neck);

  // Shaggy mane tufts
  for (let i = 0; i < 4; i++) {
    const tuft = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.26, 5), maneMat);
    tuft.position.set(0, 0.18 + i * 0.14, 0.02 + i * 0.08);
    tuft.rotation.x = -0.6;
    neckGroup.add(tuft);
  }

  const head = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.28, 0.58), coatMat);
  head.position.set(0, 0.56, 0.48);
  head.rotation.x = 0.34;
  head.castShadow = true;
  neckGroup.add(head);

  const muzzle = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.2, 0.2), maneMat);
  muzzle.position.set(0, 0.45, 0.76);
  muzzle.rotation.x = 0.34;
  neckGroup.add(muzzle);

  // Pony ears
  const earGeo = new THREE.ConeGeometry(0.055, 0.18, 4);
  const earL = new THREE.Mesh(earGeo, coatMat);
  earL.position.set(-0.1, 0.74, 0.33);
  const earR = new THREE.Mesh(earGeo, coatMat);
  earR.position.set(0.1, 0.74, 0.33);
  neckGroup.add(earL, earR);

  // Shaggy Tail
  const tail = new THREE.Group();
  tail.position.set(0, 0.22, -0.95);
  const tailMesh = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.72, 6), maneMat);
  tailMesh.position.set(0, -0.32, -0.1);
  tailMesh.rotation.x = 0.32;
  tail.add(tailMesh);
  bodyGroup.add(tail);

  // 4 Sturdy Legs with shaggy fetlocks
  function makeLeg(x, z) {
    const leg = new THREE.Group();
    leg.position.set(x, -0.18, z);
    const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.085, 0.88, 6), coatMat);
    upper.position.y = -0.42;
    upper.castShadow = true;
    const fetlock = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.18, 5), maneMat);
    fetlock.position.y = -0.78;
    const hoof = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.095, 0.12, 6), hoofMat);
    hoof.position.y = -0.86;
    leg.add(upper, fetlock, hoof);
    bodyGroup.add(leg);
    return leg;
  }

  const legs = {
    fl: makeLeg(-0.25, 0.56),
    fr: makeLeg(0.25, 0.56),
    bl: makeLeg(-0.25, -0.56),
    br: makeLeg(0.25, -0.56)
  };

  // Rider seat anchor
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
 * Forest Bandit with distinct Head & Body meshes for stealth headshot detection.
 * Supports variants: standard, archer, lanternBearer, flanker, mountedRider, warlordBoss.
 */
export function createBanditModel(variant = false) {
  const opts =
    typeof variant === 'boolean'
      ? { isArcher: variant }
      : variant || {};
  const isArcher = Boolean(opts.isArcher);
  const isLantern = Boolean(opts.isLanternBearer);
  const isFlanker = Boolean(opts.isFlanker);
  const isBoss = Boolean(opts.isBoss);
  const isMounted = Boolean(opts.isMounted);

  const root = new THREE.Group();

  const tunicColor = isBoss
    ? 0x2b1718
    : isFlanker
    ? 0x2e3538
    : isArcher
    ? 0x523428
    : 0x4b2a26;
  const cloakColor = isBoss ? 0x6b1d1c : isArcher ? 0x3b2c24 : 0x2e2524;
  const armorMat = flatMat(tunicColor);
  const darkMat = flatMat(cloakColor);
  const pantsMat = flatMat(0x2b241f);
  const skinMat = flatMat(0xd4a986);
  const ironMat = flatMat(isBoss ? 0x525860 : 0x7c838a, { metalness: 0.6, roughness: 0.38 });

  // Optional dark bandit horse for Mission 4 pursuing riders!
  let horseRig = null;
  if (isMounted) {
    horseRig = new THREE.Group();
    const darkCoat = flatMat(0x2b2522);
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.42, 1.45, 7), darkCoat);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.y = 1.05;
    barrel.castShadow = true;
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.28, 0.72, 6), darkCoat);
    neck.position.set(0, 1.42, 0.78);
    neck.rotation.x = 0.52;
    const hHead = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.25, 0.55), darkCoat);
    hHead.position.set(0, 1.68, 1.05);
    hHead.rotation.x = 0.32;
    const hLegs = [];
    for (const [lx, lz] of [[-0.24, 0.55], [0.24, 0.55], [-0.24, -0.55], [0.24, -0.55]]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.075, 0.92, 5), darkCoat);
      leg.position.set(lx, 0.46, lz);
      leg.castShadow = true;
      horseRig.add(leg);
      hLegs.push(leg);
    }
    horseRig.add(barrel, neck, hHead);
    horseRig.userData.legs = hLegs;
    root.add(horseRig);
  }

  const rig = new THREE.Group();
  if (isMounted) rig.position.y = 0.95;
  if (isBoss) rig.scale.set(1.32, 1.32, 1.32);
  root.add(rig);

  const legGeo = new THREE.CylinderGeometry(0.095, 0.08, 0.78, 6);
  const leftLeg = new THREE.Mesh(legGeo, pantsMat);
  leftLeg.position.set(-0.15, 0.39, 0);
  leftLeg.castShadow = true;
  const rightLeg = new THREE.Mesh(legGeo, pantsMat);
  rightLeg.position.set(0.15, 0.39, 0);
  rightLeg.castShadow = true;

  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.23, 0.74, 7), armorMat);
  torso.position.y = 1.14;
  torso.castShadow = true;
  torso.userData.hitPart = 'body';

  const shoulders = new THREE.Mesh(new THREE.BoxGeometry(isBoss ? 0.82 : 0.68, 0.2, 0.34), darkMat);
  shoulders.position.y = 1.46;
  shoulders.castShadow = true;
  shoulders.userData.hitPart = 'body';

  if (isBoss) {
    // Warlord heavy crimson cape & iron shoulder plates
    const cape = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.46, 1.15, 7, 1, true, -Math.PI * 0.55, Math.PI * 1.1),
      flatMat(0x6b1c1c, { side: THREE.DoubleSide })
    );
    cape.position.set(0, 0.92, -0.2);
    cape.rotation.y = Math.PI;
    rig.add(cape);
  }

  // Head + iron cap / hood / horned Warlord helm
  const head = new THREE.Mesh(new THREE.IcosahedronGeometry(0.18, 1), skinMat);
  head.position.y = 1.72;
  head.castShadow = true;
  head.userData.hitPart = 'head';

  const helm = new THREE.Mesh(
    new THREE.ConeGeometry(0.21, 0.26, 6),
    isArcher || isFlanker ? darkMat : ironMat
  );
  helm.position.set(0, 1.84, -0.01);
  helm.userData.hitPart = 'head';

  if (isBoss) {
    for (const s of [-1, 1]) {
      const horn = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.28, 5), flatMat(0xd6cbb2));
      horn.position.set(s * 0.19, 1.9, 0);
      horn.rotation.z = -s * 0.65;
      rig.add(horn);
    }
  }

  // Arms & Weapon / Lantern
  const leftArm = new THREE.Group();
  leftArm.position.set(-0.34, 1.42, 0.04);
  const lArmMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.065, 0.62, 6), darkMat);
  lArmMesh.position.y = -0.26;
  leftArm.add(lArmMesh);

  let lanternLight = null;
  if (isLantern) {
    leftArm.rotation.x = -0.7;
    const cage = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.11, 0.24, 6),
      new THREE.MeshBasicMaterial({ color: 0xffd27a })
    );
    cage.position.set(0, -0.62, 0.16);
    lanternLight = new THREE.PointLight(0xffb84d, 2.2, 16, 1.5);
    lanternLight.position.set(0, -0.62, 0.16);
    leftArm.add(cage, lanternLight);
  }

  const rightArm = new THREE.Group();
  rightArm.position.set(0.34, 1.42, 0.04);
  const rArmMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.065, 0.62, 6), darkMat);
  rArmMesh.position.y = -0.26;
  rightArm.add(rArmMesh);

  if (isArcher || isMounted) {
    const bow = new THREE.Mesh(
      new THREE.TorusGeometry(0.48, 0.024, 5, 10, Math.PI * 0.85),
      flatMat(0x5b3d22)
    );
    bow.position.set(0, -0.45, 0.18);
    bow.rotation.y = Math.PI / 2;
    bow.rotation.z = -Math.PI * 0.425;
    rightArm.add(bow);
  } else {
    const handle = new THREE.Mesh(
      new THREE.CylinderGeometry(0.024, 0.024, isBoss ? 1.0 : 0.66, 5),
      flatMat(0x523720)
    );
    handle.position.set(0, -0.52, 0.22);
    handle.rotation.x = Math.PI * 0.35;
    const blade = new THREE.Mesh(
      new THREE.BoxGeometry(0.06, isBoss ? 0.36 : 0.22, isBoss ? 0.28 : 0.18),
      ironMat
    );
    blade.position.set(0, -0.35, isBoss ? 0.56 : 0.44);
    rightArm.add(handle, blade);
  }

  rig.add(leftLeg, rightLeg, torso, shoulders, head, helm, leftArm, rightArm);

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

      // Soft outer glow
      ctx.save();
      ctx.shadowColor = glowCol;
      ctx.shadowBlur = 10;

      // Almond eye silhouette (half-open for Suspicious, wide-open for Alerted)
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

      // Clip inside eye & draw iris + pupil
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

      // Thin suspicion progress underline for yellow eye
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
 * Wild Forest Deer (ambient wildlife that leaves tracks for Ranger Sense).
 */
export function createDeerModel(hasAntlers = true) {
  const root = new THREE.Group();
  const furMat = flatMat(0x8a6443);
  const bellyMat = flatMat(0xcbb394);
  const antlerMat = flatMat(0xd6c7aa);

  const body = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.44, 1.05), furMat);
  body.position.y = 0.94;
  body.castShadow = true;
  root.add(body);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.16, 0.56, 6), furMat);
  neck.position.set(0, 1.28, 0.44);
  neck.rotation.x = 0.36;
  root.add(neck);

  const head = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.2, 0.36), furMat);
  head.position.set(0, 1.54, 0.62);
  root.add(head);

  const tail = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.22, 4), bellyMat);
  tail.position.set(0, 1.04, -0.58);
  tail.rotation.x = -0.6;
  root.add(tail);

  if (hasAntlers) {
    for (const side of [-1, 1]) {
      const a1 = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.025, 0.42, 4), antlerMat);
      a1.position.set(side * 0.12, 1.78, 0.54);
      a1.rotation.z = -side * 0.45;
      a1.rotation.x = -0.2;
      root.add(a1);
    }
  }

  const legs = [];
  const offsets = [
    [-0.16, 0.36],
    [0.16, 0.36],
    [-0.16, -0.36],
    [0.16, -0.36]
  ];
  for (const [x, z] of offsets) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.04, 0.78, 5), furMat);
    leg.position.set(x, 0.39, z);
    leg.castShadow = true;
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
  const shaft = new THREE.Mesh(
    new THREE.CylinderGeometry(0.013, 0.013, 0.86, 5),
    flatMat(0x7c5834)
  );
  shaft.rotation.x = Math.PI / 2;
  g.add(shaft);

  const head = new THREE.Mesh(
    new THREE.ConeGeometry(0.032, 0.13, 4),
    flatMat(0xc5cdd2, { metalness: 0.6, roughness: 0.35 })
  );
  head.rotation.x = Math.PI / 2;
  head.position.z = 0.46;
  g.add(head);

  const fletchMat = flatMat(0x7eb87a);
  const f1 = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.09, 0.16), fletchMat);
  f1.position.z = -0.34;
  const f2 = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.008, 0.16), fletchMat);
  f2.position.z = -0.34;
  g.add(f1, f2);

  return g;
}

/**
 * Ranger Saxe Knife — heavy balanced throwing/utility blade (+Z tip).
 */
export function createSaxeKnifeMesh() {
  const g = new THREE.Group();
  const blade = new THREE.Mesh(
    new THREE.BoxGeometry(0.025, 0.09, 0.34),
    flatMat(0xcfd8de, { metalness: 0.72, roughness: 0.25 })
  );
  blade.position.z = 0.14;
  g.add(blade);

  const tip = new THREE.Mesh(
    new THREE.ConeGeometry(0.048, 0.13, 4),
    flatMat(0xdce4e8, { metalness: 0.75, roughness: 0.22 })
  );
  tip.rotation.x = Math.PI / 2;
  tip.scale.set(0.4, 1, 1);
  tip.position.z = 0.36;
  g.add(tip);

  const guard = new THREE.Mesh(
    new THREE.BoxGeometry(0.055, 0.14, 0.03),
    flatMat(0xb5954b, { metalness: 0.55, roughness: 0.4 })
  );
  guard.position.z = -0.03;
  g.add(guard);

  const hilt = new THREE.Mesh(
    new THREE.CylinderGeometry(0.028, 0.032, 0.18, 6),
    flatMat(0x432b1c)
  );
  hilt.rotation.x = Math.PI / 2;
  hilt.position.z = -0.13;
  g.add(hilt);

  return g;
}

/**
 * Small forest pebble for silent distraction throws [G].
 */
export function createPebbleMesh() {
  return new THREE.Mesh(
    new THREE.DodecahedronGeometry(0.065, 0),
    flatMat(0x8c8d84)
  );
}

/**
 * Captured Villager NPC for Mission 3 (The Midnight Rescue).
 */
export function createVillagerModel() {
  const root = new THREE.Group();
  const shirtMat = flatMat(0xb8a88a);
  const vestMat = flatMat(0x5d4c3b);
  const pantsMat = flatMat(0x3a322a);
  const skinMat = flatMat(0xdfb999);
  const ropeMat = flatMat(0xa58a58);

  const body = new THREE.Group();
  root.add(body);

  const legGeo = new THREE.CylinderGeometry(0.08, 0.07, 0.72, 6);
  const leftLeg = new THREE.Mesh(legGeo, pantsMat);
  leftLeg.position.set(-0.13, 0.36, 0);
  const rightLeg = new THREE.Mesh(legGeo, pantsMat);
  rightLeg.position.set(0.13, 0.36, 0);

  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.2, 0.68, 7), shirtMat);
  torso.position.y = 1.08;
  torso.castShadow = true;

  const vest = new THREE.Mesh(new THREE.CylinderGeometry(0.235, 0.21, 0.42, 7), vestMat);
  vest.position.y = 1.14;

  const head = new THREE.Mesh(new THREE.IcosahedronGeometry(0.16, 1), skinMat);
  head.position.y = 1.58;
  head.castShadow = true;

  const rope = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.03, 5, 10), ropeMat);
  rope.rotation.x = Math.PI / 2;
  rope.position.y = 1.04;

  body.add(leftLeg, rightLeg, torso, vest, head, rope);

  return {
    root,
    body,
    leftLeg,
    rightLeg,
    rope,
    setBound(bound) {
      rope.visible = bound;
      body.position.y = bound ? -0.35 : 0;
    }
  };
}
