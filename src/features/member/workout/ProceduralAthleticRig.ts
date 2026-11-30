import * as THREE from "three";

export interface RigJoints {
  root: THREE.Group;
  pelvis: THREE.Group;
  spineLower: THREE.Group;
  spineUpper: THREE.Group;
  neck: THREE.Group;
  head: THREE.Group;
  leftClavicle: THREE.Group;
  leftShoulder: THREE.Group;
  leftElbow: THREE.Group;
  leftHand: THREE.Group;
  rightClavicle: THREE.Group;
  rightShoulder: THREE.Group;
  rightElbow: THREE.Group;
  rightHand: THREE.Group;
  leftHip: THREE.Group;
  leftKnee: THREE.Group;
  leftAnkle: THREE.Group;
  leftFoot: THREE.Group;
  rightHip: THREE.Group;
  rightKnee: THREE.Group;
  rightAnkle: THREE.Group;
  rightFoot: THREE.Group;
  // Equipment
  equipmentGroup: THREE.Group;
  barbell: THREE.Group;
  dumbbells: THREE.Group;
  bench: THREE.Group;
  benchBackrest: THREE.Group;
  pullupBar: THREE.Group;
  cablePulley: THREE.Group;
  mat: THREE.Group;
  // Muscle highlight meshes
  muscleMeshes: Record<string, THREE.Mesh[]>;
}

export function createAthleticRig(): { container: THREE.Group; joints: RigJoints; resetPose: () => void } {
  const container = new THREE.Group();
  container.name = "AthleticCharacter";

  // Base Materials (cloned per muscle group so emissive highlighting never leaks)
  const skinBase = new THREE.MeshStandardMaterial({
    color: 0xd9b89f,
    roughness: 0.55,
    metalness: 0.05,
  });

  const tankTopBase = new THREE.MeshStandardMaterial({
    color: 0x222a3d,
    roughness: 0.7,
    metalness: 0.1,
  });

  const shortsBase = new THREE.MeshStandardMaterial({
    color: 0x141824,
    roughness: 0.8,
    metalness: 0.05,
  });

  const sneakerWhiteMaterial = new THREE.MeshStandardMaterial({
    color: 0xf5f5f7,
    roughness: 0.4,
    metalness: 0.1,
  });

  const emberTrimMaterial = new THREE.MeshStandardMaterial({
    color: 0xfc5200,
    roughness: 0.3,
    metalness: 0.2,
  });

  const equipmentSteelMaterial = new THREE.MeshStandardMaterial({
    color: 0x9ca3af,
    roughness: 0.25,
    metalness: 0.85,
  });

  const weightPlateMaterial = new THREE.MeshStandardMaterial({
    color: 0x1f2937,
    roughness: 0.6,
    metalness: 0.3,
  });

  const benchPadMaterial = new THREE.MeshStandardMaterial({
    color: 0x181e2b,
    roughness: 0.65,
    metalness: 0.1,
  });

  const muscleMeshes: Record<string, THREE.Mesh[]> = {
    chest: [],
    back: [],
    shoulders: [],
    biceps: [],
    triceps: [],
    quads: [],
    hamstrings: [],
    glutes: [],
    core: [],
    calves: [],
  };

  function createLimb(
    length: number,
    radiusTop: number,
    radiusBottom: number,
    material: THREE.Material,
    yOffset = -length / 2,
    muscleGroups?: string[]
  ): { mesh: THREE.Mesh; group: THREE.Group } {
    const group = new THREE.Group();
    const geom = new THREE.CylinderGeometry(radiusTop, radiusBottom, length, 16);
    geom.translate(0, yOffset, 0);
    // Always clone material if this mesh can be highlighted so emissive never leaks to other parts
    const mat = muscleGroups?.length ? material.clone() : material;
    const mesh = new THREE.Mesh(geom, mat);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);

    if (muscleGroups) {
      for (const mg of muscleGroups) {
        if (muscleMeshes[mg]) muscleMeshes[mg].push(mesh);
      }
    }
    return { mesh, group };
  }

  // --- HIERARCHY SETUP ---
  const root = new THREE.Group();
  container.add(root);

  // Pelvis / Hips
  const pelvis = new THREE.Group();
  pelvis.position.y = 0.96;
  root.add(pelvis);

  const pelvisGeom = new THREE.CylinderGeometry(0.165, 0.145, 0.18, 16);
  const pelvisMesh = new THREE.Mesh(pelvisGeom, shortsBase.clone());
  pelvisMesh.castShadow = true;
  pelvis.add(pelvisMesh);
  muscleMeshes.glutes.push(pelvisMesh);

  // Lower Spine (Core)
  const spineLower = new THREE.Group();
  spineLower.position.y = 0.09;
  pelvis.add(spineLower);
  const lowerTorsoGeom = new THREE.CylinderGeometry(0.16, 0.155, 0.16, 16);
  lowerTorsoGeom.translate(0, 0.08, 0);
  const lowerTorsoMesh = new THREE.Mesh(lowerTorsoGeom, tankTopBase.clone());
  lowerTorsoMesh.castShadow = true;
  spineLower.add(lowerTorsoMesh);
  muscleMeshes.core.push(lowerTorsoMesh);

  // Upper Spine / Chest + Back
  const spineUpper = new THREE.Group();
  spineUpper.position.y = 0.16;
  spineLower.add(spineUpper);
  const chestGeom = new THREE.CylinderGeometry(0.185, 0.16, 0.22, 16);
  chestGeom.translate(0, 0.11, 0);
  const chestBaseMesh = new THREE.Mesh(chestGeom, tankTopBase);
  chestBaseMesh.castShadow = true;
  spineUpper.add(chestBaseMesh);

  // Dedicated front chest & rear back highlight panels so chest/back highlight independently
  const pecGeom = new THREE.BoxGeometry(0.28, 0.14, 0.06);
  const pecMesh = new THREE.Mesh(pecGeom, tankTopBase.clone());
  pecMesh.position.set(0, 0.13, 0.14);
  spineUpper.add(pecMesh);
  muscleMeshes.chest.push(pecMesh);

  const latGeom = new THREE.BoxGeometry(0.28, 0.16, 0.06);
  const latMesh = new THREE.Mesh(latGeom, tankTopBase.clone());
  latMesh.position.set(0, 0.12, -0.14);
  spineUpper.add(latMesh);
  muscleMeshes.back.push(latMesh);

  // Neck
  const neck = new THREE.Group();
  neck.position.y = 0.22;
  spineUpper.add(neck);
  const neckGeom = new THREE.CylinderGeometry(0.065, 0.075, 0.09, 16);
  neckGeom.translate(0, 0.045, 0);
  const neckMesh = new THREE.Mesh(neckGeom, skinBase);
  neckMesh.castShadow = true;
  neck.add(neckMesh);

  // Head
  const head = new THREE.Group();
  head.position.y = 0.09;
  neck.add(head);
  const headGeom = new THREE.SphereGeometry(0.11, 20, 20);
  headGeom.scale(0.9, 1.15, 0.95);
  headGeom.translate(0, 0.1, 0.01);
  const headMesh = new THREE.Mesh(headGeom, skinBase);
  headMesh.castShadow = true;
  head.add(headMesh);

  const jointSphereGeom = new THREE.SphereGeometry(0.052, 12, 12);
  const kneeSphereGeom = new THREE.SphereGeometry(0.066, 12, 12);

  // --- SHOULDERS & ARMS ---
  // Left Clavicle & Shoulder
  const leftClavicle = new THREE.Group();
  leftClavicle.position.set(0.18, 0.18, 0);
  spineUpper.add(leftClavicle);

  const leftShoulder = new THREE.Group();
  leftClavicle.add(leftShoulder);
  const shoulderGeom = new THREE.SphereGeometry(0.068, 16, 16);
  const leftShoulderMesh = new THREE.Mesh(shoulderGeom, skinBase.clone());
  leftShoulderMesh.castShadow = true;
  leftShoulder.add(leftShoulderMesh);
  muscleMeshes.shoulders.push(leftShoulderMesh);

  const leftUpperArm = createLimb(0.28, 0.06, 0.05, skinBase, -0.14, ["biceps", "triceps"]);
  leftShoulder.add(leftUpperArm.group);

  const leftElbow = new THREE.Group();
  leftElbow.position.y = -0.28;
  leftUpperArm.group.add(leftElbow);
  leftElbow.add(new THREE.Mesh(jointSphereGeom, skinBase));

  const leftForearm = createLimb(0.25, 0.048, 0.038, skinBase, -0.125);
  leftElbow.add(leftForearm.group);

  const leftHand = new THREE.Group();
  leftHand.position.y = -0.25;
  leftForearm.group.add(leftHand);
  const handGeom = new THREE.BoxGeometry(0.05, 0.08, 0.04);
  handGeom.translate(0, -0.04, 0);
  const leftHandMesh = new THREE.Mesh(handGeom, skinBase);
  leftHandMesh.castShadow = true;
  leftHand.add(leftHandMesh);

  // Right Clavicle & Shoulder
  const rightClavicle = new THREE.Group();
  rightClavicle.position.set(-0.18, 0.18, 0);
  spineUpper.add(rightClavicle);

  const rightShoulder = new THREE.Group();
  rightClavicle.add(rightShoulder);
  const rightShoulderMesh = new THREE.Mesh(shoulderGeom, skinBase.clone());
  rightShoulderMesh.castShadow = true;
  rightShoulder.add(rightShoulderMesh);
  muscleMeshes.shoulders.push(rightShoulderMesh);

  const rightUpperArm = createLimb(0.28, 0.06, 0.05, skinBase, -0.14, ["biceps", "triceps"]);
  rightShoulder.add(rightUpperArm.group);

  const rightElbow = new THREE.Group();
  rightElbow.position.y = -0.28;
  rightUpperArm.group.add(rightElbow);
  rightElbow.add(new THREE.Mesh(jointSphereGeom, skinBase));

  const rightForearm = createLimb(0.25, 0.048, 0.038, skinBase, -0.125);
  rightElbow.add(rightForearm.group);

  const rightHand = new THREE.Group();
  rightHand.position.y = -0.25;
  rightForearm.group.add(rightHand);
  const rightHandMesh = new THREE.Mesh(handGeom, skinBase);
  rightHandMesh.castShadow = true;
  rightHand.add(rightHandMesh);

  // --- LEGS ---
  // Left Hip & Thigh
  const leftHip = new THREE.Group();
  leftHip.position.set(0.105, -0.05, 0);
  pelvis.add(leftHip);
  leftHip.add(new THREE.Mesh(kneeSphereGeom, shortsBase));

  const leftThigh = createLimb(0.42, 0.086, 0.066, shortsBase, -0.21, ["quads", "hamstrings"]);
  leftHip.add(leftThigh.group);

  const leftKnee = new THREE.Group();
  leftKnee.position.y = -0.42;
  leftThigh.group.add(leftKnee);
  leftKnee.add(new THREE.Mesh(kneeSphereGeom, skinBase));

  const leftShin = createLimb(0.42, 0.064, 0.048, skinBase, -0.21, ["calves"]);
  leftKnee.add(leftShin.group);

  const leftAnkle = new THREE.Group();
  leftAnkle.position.y = -0.42;
  leftShin.group.add(leftAnkle);

  const leftFoot = new THREE.Group();
  leftAnkle.add(leftFoot);
  const footGeom = new THREE.BoxGeometry(0.085, 0.07, 0.20);
  footGeom.translate(0, -0.035, 0.05);
  const leftFootMesh = new THREE.Mesh(footGeom, sneakerWhiteMaterial);
  leftFootMesh.castShadow = true;
  leftFoot.add(leftFootMesh);

  // Right Hip & Thigh
  const rightHip = new THREE.Group();
  rightHip.position.set(-0.105, -0.05, 0);
  pelvis.add(rightHip);
  rightHip.add(new THREE.Mesh(kneeSphereGeom, shortsBase));

  const rightThigh = createLimb(0.42, 0.086, 0.066, shortsBase, -0.21, ["quads", "hamstrings"]);
  rightHip.add(rightThigh.group);

  const rightKnee = new THREE.Group();
  rightKnee.position.y = -0.42;
  rightThigh.group.add(rightKnee);
  rightKnee.add(new THREE.Mesh(kneeSphereGeom, skinBase));

  const rightShin = createLimb(0.42, 0.064, 0.048, skinBase, -0.21, ["calves"]);
  rightKnee.add(rightShin.group);

  const rightAnkle = new THREE.Group();
  rightAnkle.position.y = -0.42;
  rightShin.group.add(rightAnkle);

  const rightFoot = new THREE.Group();
  rightAnkle.add(rightFoot);
  const rightFootMesh = new THREE.Mesh(footGeom, sneakerWhiteMaterial);
  rightFootMesh.castShadow = true;
  rightFoot.add(rightFootMesh);

  // --- EQUIPMENT MODELS ---
  const equipmentGroup = new THREE.Group();
  container.add(equipmentGroup);

  // Barbell
  const barbell = new THREE.Group();
  const barShaftGeom = new THREE.CylinderGeometry(0.015, 0.015, 1.8, 16);
  barShaftGeom.rotateZ(Math.PI / 2);
  const barShaft = new THREE.Mesh(barShaftGeom, equipmentSteelMaterial);
  barbell.add(barShaft);

  const plateGeom = new THREE.CylinderGeometry(0.21, 0.21, 0.04, 24);
  plateGeom.rotateZ(Math.PI / 2);
  const plateL1 = new THREE.Mesh(plateGeom, weightPlateMaterial);
  plateL1.position.x = 0.72;
  const plateL2 = new THREE.Mesh(plateGeom, weightPlateMaterial);
  plateL2.position.x = 0.78;
  const plateR1 = new THREE.Mesh(plateGeom, weightPlateMaterial);
  plateR1.position.x = -0.72;
  const plateR2 = new THREE.Mesh(plateGeom, weightPlateMaterial);
  plateR2.position.x = -0.78;
  barbell.add(plateL1, plateL2, plateR1, plateR2);
  barbell.visible = false;
  equipmentGroup.add(barbell);

  // Dumbbells (Pair)
  const dumbbells = new THREE.Group();
  function makeDumbbell(): THREE.Group {
    const db = new THREE.Group();
    const handleGeom = new THREE.CylinderGeometry(0.014, 0.014, 0.16, 12);
    const handle = new THREE.Mesh(handleGeom, equipmentSteelMaterial);
    db.add(handle);
    const dbHeadGeom = new THREE.CylinderGeometry(0.065, 0.065, 0.045, 16);
    const headTop = new THREE.Mesh(dbHeadGeom, weightPlateMaterial);
    headTop.position.y = 0.085;
    const headBottom = new THREE.Mesh(dbHeadGeom, weightPlateMaterial);
    headBottom.position.y = -0.085;
    db.add(headTop, headBottom);
    return db;
  }
  const dumbbellL = makeDumbbell();
  dumbbellL.name = "dumbbellL";
  const dumbbellR = makeDumbbell();
  dumbbellR.name = "dumbbellR";
  dumbbells.add(dumbbellL, dumbbellR);
  dumbbells.visible = false;
  equipmentGroup.add(dumbbells);

  // Adjustable Bench (seat + hinged backrest)
  const bench = new THREE.Group();
  const seatGeom = new THREE.BoxGeometry(0.32, 0.08, 0.42);
  const seatPad = new THREE.Mesh(seatGeom, benchPadMaterial);
  seatPad.position.set(0, 0.44, 0.36);
  seatPad.castShadow = true;
  seatPad.receiveShadow = true;

  const benchBackrest = new THREE.Group();
  benchBackrest.position.set(0, 0.44, 0.14);
  const backPadGeom = new THREE.BoxGeometry(0.32, 0.08, 0.82);
  backPadGeom.translate(0, 0, -0.41);
  const backPad = new THREE.Mesh(backPadGeom, benchPadMaterial);
  backPad.castShadow = true;
  backPad.receiveShadow = true;
  benchBackrest.add(backPad);

  const legGeom = new THREE.BoxGeometry(0.05, 0.40, 0.05);
  const legFront = new THREE.Mesh(legGeom, equipmentSteelMaterial);
  legFront.position.set(0, 0.20, 0.48);
  const legBack = new THREE.Mesh(legGeom, equipmentSteelMaterial);
  legBack.position.set(0, 0.20, -0.50);
  bench.add(seatPad, benchBackrest, legFront, legBack);
  bench.visible = false;
  equipmentGroup.add(bench);

  // Pull-up Bar
  const pullupBar = new THREE.Group();
  const pubBarGeom = new THREE.CylinderGeometry(0.018, 0.018, 1.4, 16);
  pubBarGeom.rotateZ(Math.PI / 2);
  const pubBar = new THREE.Mesh(pubBarGeom, equipmentSteelMaterial);
  pubBar.position.y = 2.22;
  const pubUprightGeom = new THREE.CylinderGeometry(0.03, 0.03, 2.3, 16);
  const pubUprightL = new THREE.Mesh(pubUprightGeom, equipmentSteelMaterial);
  pubUprightL.position.set(0.68, 1.15, 0);
  const pubUprightR = new THREE.Mesh(pubUprightGeom, equipmentSteelMaterial);
  pubUprightR.position.set(-0.68, 1.15, 0);
  pullupBar.add(pubBar, pubUprightL, pubUprightR);
  pullupBar.visible = false;
  equipmentGroup.add(pullupBar);

  // Cable Stack Pulley
  const cablePulley = new THREE.Group();
  const cableStackGeom = new THREE.BoxGeometry(0.4, 2.3, 0.4);
  cableStackGeom.translate(0, 1.15, -0.85);
  const cableStack = new THREE.Mesh(cableStackGeom, equipmentSteelMaterial);
  const handleBarGeom = new THREE.CylinderGeometry(0.012, 0.012, 0.5, 12);
  handleBarGeom.rotateZ(Math.PI / 2);
  const handleBar = new THREE.Mesh(handleBarGeom, emberTrimMaterial);
  handleBar.position.set(0, 1.4, -0.3);
  cablePulley.add(cableStack, handleBar);
  cablePulley.visible = false;
  equipmentGroup.add(cablePulley);

  // Floor Mat
  const mat = new THREE.Group();
  const matGeom = new THREE.BoxGeometry(0.85, 0.015, 1.8);
  matGeom.translate(0, 0.008, 0);
  const matMesh = new THREE.Mesh(
    matGeom,
    new THREE.MeshStandardMaterial({ color: 0x272d3d, roughness: 0.9 })
  );
  matMesh.receiveShadow = true;
  mat.add(matMesh);
  mat.visible = false;
  equipmentGroup.add(mat);

  // Studio Ground Disc
  const discGeom = new THREE.CylinderGeometry(1.65, 1.65, 0.01, 36);
  discGeom.translate(0, -0.005, 0);
  const discMesh = new THREE.Mesh(
    discGeom,
    new THREE.MeshStandardMaterial({
      color: 0xefebf4,
      roughness: 0.85,
      metalness: 0.05,
    })
  );
  discMesh.receiveShadow = true;
  container.add(discMesh);

  const ringGeom = new THREE.RingGeometry(1.58, 1.62, 48);
  ringGeom.rotateX(-Math.PI / 2);
  const ringMesh = new THREE.Mesh(
    ringGeom,
    new THREE.MeshBasicMaterial({ color: 0xded8e6, transparent: true, opacity: 0.8 })
  );
  ringMesh.position.y = 0.002;
  container.add(ringMesh);

  const joints: RigJoints = {
    root,
    pelvis,
    spineLower,
    spineUpper,
    neck,
    head,
    leftClavicle,
    leftShoulder,
    leftElbow,
    leftHand,
    rightClavicle,
    rightShoulder,
    rightElbow,
    rightHand,
    leftHip,
    leftKnee,
    leftAnkle,
    leftFoot,
    rightHip,
    rightKnee,
    rightAnkle,
    rightFoot,
    equipmentGroup,
    barbell,
    dumbbells,
    bench,
    benchBackrest,
    pullupBar,
    cablePulley,
    mat,
    muscleMeshes,
  };

  function resetPose() {
    root.position.set(0, 0, 0);
    root.rotation.set(0, 0, 0);
    pelvis.position.set(0, 0.96, 0);
    pelvis.rotation.set(0, 0, 0);
    spineLower.rotation.set(0, 0, 0);
    spineUpper.rotation.set(0, 0, 0);
    neck.rotation.set(0, 0, 0);
    head.rotation.set(0, 0, 0);

    leftClavicle.rotation.set(0, 0, 0);
    leftShoulder.rotation.set(0, 0, 0);
    leftElbow.rotation.set(0, 0, 0);
    leftHand.rotation.set(0, 0, 0);

    rightClavicle.rotation.set(0, 0, 0);
    rightShoulder.rotation.set(0, 0, 0);
    rightElbow.rotation.set(0, 0, 0);
    rightHand.rotation.set(0, 0, 0);

    leftHip.position.set(0.105, -0.05, 0);
    leftHip.rotation.set(0, 0, 0);
    leftKnee.position.set(0, -0.42, 0);
    leftKnee.rotation.set(0, 0, 0);
    leftAnkle.rotation.set(0, 0, 0);

    rightHip.position.set(-0.105, -0.05, 0);
    rightHip.rotation.set(0, 0, 0);
    rightKnee.position.set(0, -0.42, 0);
    rightKnee.rotation.set(0, 0, 0);
    rightAnkle.rotation.set(0, 0, 0);

    // Reset equipment visibility, transforms, and sub-parts
    barbell.visible = false;
    barbell.position.set(0, 0, 0);
    barbell.rotation.set(0, 0, 0);

    dumbbells.visible = false;
    dumbbellL.visible = true;
    dumbbellL.position.set(0, 0, 0);
    dumbbellL.rotation.set(0, 0, 0);
    dumbbellR.visible = true;
    dumbbellR.position.set(0, 0, 0);
    dumbbellR.rotation.set(0, 0, 0);

    bench.visible = false;
    bench.position.set(0, 0, 0);
    bench.rotation.set(0, 0, 0);
    benchBackrest.rotation.set(0, 0, 0);

    pullupBar.visible = false;
    cablePulley.visible = false;
    mat.visible = false;

    // Clear all muscle highlight emissive state so nothing leaks across frames or exercises
    for (const groupMeshes of Object.values(muscleMeshes)) {
      for (const mesh of groupMeshes) {
        if (mesh.material instanceof THREE.MeshStandardMaterial) {
          mesh.material.emissive.setHex(0x000000);
          mesh.material.emissiveIntensity = 0;
        }
      }
    }
  }

  return { container, joints, resetPose };
}
