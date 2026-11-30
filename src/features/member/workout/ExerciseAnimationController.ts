import * as THREE from "three";
import type { RigJoints } from "./ProceduralAthleticRig";

export interface ExerciseCyclePhase {
  phase: "setup" | "start_hold" | "movement" | "end_hold" | "return" | "reset";
  progress: number;
}

export function getCyclePhase(t: number): ExerciseCyclePhase {
  const norm = ((t % 1) + 1) % 1;
  if (norm < 0.15) return { phase: "setup", progress: norm / 0.15 };
  if (norm < 0.25) return { phase: "start_hold", progress: (norm - 0.15) / 0.10 };
  if (norm < 0.55) return { phase: "movement", progress: (norm - 0.25) / 0.30 };
  if (norm < 0.65) return { phase: "end_hold", progress: (norm - 0.55) / 0.10 };
  if (norm < 0.95) return { phase: "return", progress: (norm - 0.65) / 0.30 };
  return { phase: "reset", progress: (norm - 0.95) / 0.05 };
}

function smoothStep(t: number): number {
  return 0.5 - 0.5 * Math.cos(t * Math.PI);
}

/**
 * Updates the athletic rig bones using right-hand-rule joint coordinates:
 * - shoulder.x < 0 raises arm forward/overhead; shoulder.z > 0 (L) / < 0 (R) abducts outward
 * - elbow.x < 0 flexes forearm forward toward bicep
 * - hip.x < 0 flexes thigh forward; knee.x > 0 flexes shin backward
 * - pelvis.x > 0 hinges torso forward
 */
export function animateExercise(
  joints: RigJoints,
  animationKey: string,
  cycleTime: number
): void {
  const normalizedTime = (cycleTime % 4.0) / 4.0;
  const { phase, progress } = getCyclePhase(normalizedTime);

  let alpha = 0;
  if (phase === "movement") alpha = smoothStep(progress);
  else if (phase === "end_hold") alpha = 1;
  else if (phase === "return") alpha = 1 - smoothStep(progress);

  const setupAlpha = phase === "setup" ? smoothStep(progress) : 1;

  switch (animationKey) {
    case "bench_press": {
      joints.bench.visible = true;
      joints.barbell.visible = true;
      // Supine on flat bench: local +Y points along -Z, so chest (local y~1.21) sits at world z = -0.16
      joints.root.position.set(0, 0.54, 1.05);
      joints.root.rotation.set(-Math.PI / 2, 0, 0);

      // Thighs extend along bench edge, shins drop downward so feet plant on the floor
      joints.leftHip.rotation.set(0.22 * setupAlpha, 0, 0.15);
      joints.rightHip.rotation.set(0.22 * setupAlpha, 0, -0.15);
      joints.leftKnee.rotation.set(1.35 * setupAlpha, 0, 0);
      joints.rightKnee.rotation.set(1.35 * setupAlpha, 0, 0);

      // Arms pointing up (+Y world = -X local shoulder rotation -1.57)
      const shoulderFlex = THREE.MathUtils.lerp(-1.57, -1.15, alpha);
      const shoulderAbduct = THREE.MathUtils.lerp(0.25, 0.75, alpha);
      const elbowFlex = THREE.MathUtils.lerp(-0.1, -1.45, alpha);

      joints.leftShoulder.rotation.set(shoulderFlex, 0, shoulderAbduct);
      joints.rightShoulder.rotation.set(shoulderFlex, 0, -shoulderAbduct);
      joints.leftElbow.rotation.set(elbowFlex, 0, 0);
      joints.rightElbow.rotation.set(elbowFlex, 0, 0);

      // Barbell directly over chest (z = -0.16)
      const barY = THREE.MathUtils.lerp(1.06, 0.72, alpha);
      joints.barbell.position.set(0, barY, -0.16);
      break;
    }

    case "db_bench": {
      joints.bench.visible = true;
      joints.dumbbells.visible = true;
      joints.root.position.set(0, 0.54, 1.05);
      joints.root.rotation.set(-Math.PI / 2, 0, 0);

      joints.leftHip.rotation.set(0.22 * setupAlpha, 0, 0.15);
      joints.rightHip.rotation.set(0.22 * setupAlpha, 0, -0.15);
      joints.leftKnee.rotation.set(1.35 * setupAlpha, 0, 0);
      joints.rightKnee.rotation.set(1.35 * setupAlpha, 0, 0);

      const shoulderFlex = THREE.MathUtils.lerp(-1.57, -1.15, alpha);
      const shoulderAbduct = THREE.MathUtils.lerp(0.22, 0.78, alpha);
      const elbowFlex = THREE.MathUtils.lerp(-0.1, -1.45, alpha);

      joints.leftShoulder.rotation.set(shoulderFlex, 0, shoulderAbduct);
      joints.rightShoulder.rotation.set(shoulderFlex, 0, -shoulderAbduct);
      joints.leftElbow.rotation.set(elbowFlex, 0, 0);
      joints.rightElbow.rotation.set(elbowFlex, 0, 0);

      const dbL = joints.dumbbells.getObjectByName("dumbbellL");
      const dbR = joints.dumbbells.getObjectByName("dumbbellR");
      if (dbL && dbR) {
        const dbX = THREE.MathUtils.lerp(0.24, 0.38, alpha);
        const dbY = THREE.MathUtils.lerp(1.06, 0.72, alpha);
        dbL.position.set(dbX, dbY, -0.16);
        dbL.rotation.set(0, 0, Math.PI / 2);
        dbR.position.set(-dbX, dbY, -0.16);
        dbR.rotation.set(0, 0, Math.PI / 2);
      }
      break;
    }

    case "incline_press": {
      joints.bench.visible = true;
      joints.benchBackrest.rotation.x = -Math.PI / 4; // 45-degree incline upward
      joints.dumbbells.visible = true;

      // Seated on bench seat, torso reclined 45 degrees along backrest
      joints.pelvis.position.set(0, 0.56, 0.22);
      joints.spineLower.rotation.x = -Math.PI / 4;
      joints.leftHip.rotation.set(-1.3, 0.15, 0);
      joints.rightHip.rotation.set(-1.3, -0.15, 0);
      joints.leftKnee.rotation.set(1.3, 0, 0);
      joints.rightKnee.rotation.set(1.3, 0, 0);

      const shoulderFlex = THREE.MathUtils.lerp(-2.3, -1.2, alpha);
      const shoulderAbduct = THREE.MathUtils.lerp(0.22, 0.65, alpha);
      const elbowFlex = THREE.MathUtils.lerp(-0.1, -1.45, alpha);

      joints.leftShoulder.rotation.set(shoulderFlex, 0, shoulderAbduct);
      joints.rightShoulder.rotation.set(shoulderFlex, 0, -shoulderAbduct);
      joints.leftElbow.rotation.set(elbowFlex, 0, 0);
      joints.rightElbow.rotation.set(elbowFlex, 0, 0);

      const dbL = joints.dumbbells.getObjectByName("dumbbellL");
      const dbR = joints.dumbbells.getObjectByName("dumbbellR");
      if (dbL && dbR) {
        const dbX = THREE.MathUtils.lerp(0.22, 0.36, alpha);
        const dbY = THREE.MathUtils.lerp(1.42, 1.05, alpha);
        dbL.position.set(dbX, dbY, 0.06);
        dbL.rotation.set(0, 0, Math.PI / 2);
        dbR.position.set(-dbX, dbY, 0.06);
        dbR.rotation.set(0, 0, Math.PI / 2);
      }
      break;
    }

    case "pushup": {
      joints.mat.visible = true;
      // Prone plank pivoting near toes (z = -0.75)
      const tilt = THREE.MathUtils.lerp(0, 0.08, alpha);
      joints.root.position.set(0, 0.24 - alpha * 0.10, -0.45);
      joints.root.rotation.set(Math.PI / 2 + tilt, 0, 0);

      joints.leftAnkle.rotation.set(0.4, 0, 0);
      joints.rightAnkle.rotation.set(0.4, 0, 0);

      const shoulderFlex = THREE.MathUtils.lerp(-1.5, -1.1, alpha);
      const elbowFlex = THREE.MathUtils.lerp(-0.1, -1.5, alpha);
      joints.leftShoulder.rotation.set(shoulderFlex, 0, 0.35);
      joints.rightShoulder.rotation.set(shoulderFlex, 0, -0.35);
      joints.leftElbow.rotation.set(elbowFlex, 0, 0);
      joints.rightElbow.rotation.set(elbowFlex, 0, 0);
      break;
    }

    case "squat":
    case "back_squat": {
      joints.barbell.visible = true;
      joints.leftHip.position.x = 0.14;
      joints.rightHip.position.x = -0.14;

      const hipDrop = alpha * 0.34;
      joints.pelvis.position.y = 0.96 - hipDrop;

      const hipFlex = alpha * 1.55;
      const kneeFlex = alpha * 1.70;
      const ankleDorsi = alpha * 0.38;
      const spineLean = alpha * 0.38;

      joints.spineLower.rotation.x = spineLean;
      joints.spineUpper.rotation.x = -spineLean * 0.25;

      joints.leftHip.rotation.x = -hipFlex;
      joints.rightHip.rotation.x = -hipFlex;
      joints.leftKnee.rotation.x = kneeFlex;
      joints.rightKnee.rotation.x = kneeFlex;
      joints.leftAnkle.rotation.x = -ankleDorsi;
      joints.rightAnkle.rotation.x = -ankleDorsi;

      // Arms abducted & elbows flexed backward/upward to grip bar on upper traps
      joints.leftShoulder.rotation.set(0.45, 0, 1.15);
      joints.rightShoulder.rotation.set(0.45, 0, -1.15);
      joints.leftElbow.rotation.set(-2.15, 0, 0);
      joints.rightElbow.rotation.set(-2.15, 0, 0);

      // Bar positioned on upper traps BEHIND neck (negative Z offset at upright, leaning slightly forward with torso)
      joints.barbell.position.set(0, 1.44 - hipDrop, -0.10 + spineLean * 0.28);
      break;
    }

    case "goblet_squat": {
      joints.dumbbells.visible = true;
      const dbL = joints.dumbbells.getObjectByName("dumbbellL");
      const dbR = joints.dumbbells.getObjectByName("dumbbellR");
      if (dbL && dbR) {
        dbL.position.set(0, 1.24 - alpha * 0.32, 0.24);
        dbR.visible = false;
      }

      const hipDrop = alpha * 0.34;
      joints.pelvis.position.y = 0.96 - hipDrop;

      joints.spineLower.rotation.x = alpha * 0.22;
      joints.leftHip.rotation.x = -alpha * 1.6;
      joints.rightHip.rotation.x = -alpha * 1.6;
      joints.leftKnee.rotation.x = alpha * 1.75;
      joints.rightKnee.rotation.x = alpha * 1.75;

      joints.leftShoulder.rotation.set(-0.55, 0, -0.25);
      joints.rightShoulder.rotation.set(-0.55, 0, 0.25);
      joints.leftElbow.rotation.set(-2.1, 0, 0);
      joints.rightElbow.rotation.set(-2.1, 0, 0);
      break;
    }

    case "leg_press": {
      joints.bench.visible = true;
      joints.benchBackrest.rotation.x = -0.6;
      joints.pelvis.position.set(0, 0.56, 0.20);
      joints.spineLower.rotation.x = -0.5;

      // Legs extend forward/up and flex to 90 degrees
      const hipFlex = THREE.MathUtils.lerp(-1.1, -2.0, alpha);
      const kneeFlex = THREE.MathUtils.lerp(0.15, 1.55, alpha);
      joints.leftHip.rotation.x = hipFlex;
      joints.rightHip.rotation.x = hipFlex;
      joints.leftKnee.rotation.x = kneeFlex;
      joints.rightKnee.rotation.x = kneeFlex;
      break;
    }

    case "leg_curl": {
      joints.bench.visible = true;
      // Prone on flat bench
      joints.root.position.set(0, 0.52, -0.62);
      joints.root.rotation.set(Math.PI / 2, 0, 0);

      const kneeCurl = THREE.MathUtils.lerp(0.1, 1.75, alpha);
      joints.leftKnee.rotation.x = kneeCurl;
      joints.rightKnee.rotation.x = kneeCurl;
      break;
    }

    case "calf_raise": {
      const rise = alpha * 0.08;
      joints.root.position.y = rise;
      joints.leftAnkle.rotation.x = alpha * 0.45;
      joints.rightAnkle.rotation.x = alpha * 0.45;
      break;
    }

    case "lunge": {
      joints.dumbbells.visible = true;
      const dbL = joints.dumbbells.getObjectByName("dumbbellL");
      const dbR = joints.dumbbells.getObjectByName("dumbbellR");

      const drop = alpha * 0.28;
      joints.pelvis.position.y = 0.96 - drop;

      joints.rightHip.rotation.x = -alpha * 1.35;
      joints.rightKnee.rotation.x = alpha * 1.45;
      joints.leftHip.rotation.x = alpha * 0.65;
      joints.leftKnee.rotation.x = alpha * 1.55;

      joints.leftShoulder.rotation.set(0, 0, 0.1);
      joints.rightShoulder.rotation.set(0, 0, -0.1);
      if (dbL && dbR) {
        dbL.position.set(0.24, 0.78 - drop, 0);
        dbR.position.set(-0.24, 0.78 - drop, 0);
      }
      break;
    }

    case "lat_pulldown": {
      joints.cablePulley.visible = true;
      joints.pelvis.position.y = 0.58;
      joints.leftHip.rotation.x = -1.57;
      joints.rightHip.rotation.x = -1.57;
      joints.leftKnee.rotation.x = 1.57;
      joints.rightKnee.rotation.x = 1.57;

      joints.spineUpper.rotation.x = -alpha * 0.20;

      const shoulderFlex = THREE.MathUtils.lerp(-2.85, -1.1, alpha);
      const shoulderAbduct = THREE.MathUtils.lerp(0.45, 0.95, alpha);
      const elbowBend = THREE.MathUtils.lerp(-0.1, -2.0, alpha);

      joints.leftShoulder.rotation.set(shoulderFlex, 0, shoulderAbduct);
      joints.rightShoulder.rotation.set(shoulderFlex, 0, -shoulderAbduct);
      joints.leftElbow.rotation.set(elbowBend, 0, 0);
      joints.rightElbow.rotation.set(elbowBend, 0, 0);
      break;
    }

    case "pullup": {
      joints.pullupBar.visible = true;
      const bodyY = THREE.MathUtils.lerp(1.35, 1.82, alpha);
      joints.root.position.y = bodyY - 0.96;

      joints.leftKnee.rotation.x = 0.8;
      joints.rightKnee.rotation.x = 0.8;

      const shoulderFlex = THREE.MathUtils.lerp(-2.9, -1.1, alpha);
      const shoulderAbduct = THREE.MathUtils.lerp(0.35, 0.85, alpha);
      const elbowBend = THREE.MathUtils.lerp(-0.1, -2.2, alpha);

      joints.leftShoulder.rotation.set(shoulderFlex, 0, shoulderAbduct);
      joints.rightShoulder.rotation.set(shoulderFlex, 0, -shoulderAbduct);
      joints.leftElbow.rotation.set(elbowBend, 0, 0);
      joints.rightElbow.rotation.set(elbowBend, 0, 0);
      break;
    }

    case "knee_raise": {
      joints.pullupBar.visible = true;
      joints.root.position.y = 0.39; // Dead hang from pullup bar

      joints.leftShoulder.rotation.set(-2.95, 0, 0.25);
      joints.rightShoulder.rotation.set(-2.95, 0, -0.25);

      const hipFlex = THREE.MathUtils.lerp(0, -1.65, alpha);
      const kneeFlex = THREE.MathUtils.lerp(0.1, 1.75, alpha);
      joints.leftHip.rotation.x = hipFlex;
      joints.rightHip.rotation.x = hipFlex;
      joints.leftKnee.rotation.x = kneeFlex;
      joints.rightKnee.rotation.x = kneeFlex;
      joints.pelvis.rotation.x = -alpha * 0.25;
      break;
    }

    case "barbell_row": {
      joints.barbell.visible = true;
      joints.leftKnee.rotation.x = 0.35;
      joints.rightKnee.rotation.x = 0.35;
      joints.pelvis.rotation.x = 0.78;
      joints.spineLower.rotation.x = -0.1;

      const shoulderFlex = THREE.MathUtils.lerp(-0.65, 0.25, alpha);
      const elbowFlex = THREE.MathUtils.lerp(-0.1, -1.75, alpha);

      joints.leftShoulder.rotation.set(shoulderFlex, 0, 0.15);
      joints.rightShoulder.rotation.set(shoulderFlex, 0, -0.15);
      joints.leftElbow.rotation.set(elbowFlex, 0, 0);
      joints.rightElbow.rotation.set(elbowFlex, 0, 0);

      const barY = THREE.MathUtils.lerp(0.58, 0.90, alpha);
      const barZ = THREE.MathUtils.lerp(0.32, 0.20, alpha);
      joints.barbell.position.set(0, barY, barZ);
      break;
    }

    case "db_row": {
      joints.bench.visible = true;
      joints.bench.position.set(0.26, 0, 0);
      joints.dumbbells.visible = true;
      const dbL = joints.dumbbells.getObjectByName("dumbbellL");
      const dbR = joints.dumbbells.getObjectByName("dumbbellR");

      // Keep leftKnee properly attached at (0, -0.42, 0); hinge torso forward
      joints.pelvis.rotation.x = 0.95;
      joints.leftHip.rotation.x = -0.5;
      joints.leftKnee.rotation.x = 0.5;
      joints.leftShoulder.rotation.set(-1.35, 0, 0); // Left hand braced on bench

      const shoulderPull = THREE.MathUtils.lerp(-0.8, 0.25, alpha);
      const elbowFlex = THREE.MathUtils.lerp(-0.1, -1.85, alpha);
      joints.rightShoulder.rotation.set(shoulderPull, 0, -0.12);
      joints.rightElbow.rotation.set(elbowFlex, 0, 0);

      if (dbL && dbR) {
        dbL.visible = false;
        const dbY = THREE.MathUtils.lerp(0.48, 0.84, alpha);
        dbR.position.set(-0.22, dbY, 0.22);
      }
      break;
    }

    case "ohp": {
      joints.barbell.visible = true;
      joints.spineUpper.rotation.x = alpha < 0.2 ? -0.08 : 0.04;

      const shoulderFlex = THREE.MathUtils.lerp(-0.45, -2.95, alpha);
      const elbowFlex = THREE.MathUtils.lerp(-2.1, -0.08, alpha);

      joints.leftShoulder.rotation.set(shoulderFlex, 0, 0.2);
      joints.rightShoulder.rotation.set(shoulderFlex, 0, -0.2);
      joints.leftElbow.rotation.set(elbowFlex, 0, 0);
      joints.rightElbow.rotation.set(elbowFlex, 0, 0);

      const barY = THREE.MathUtils.lerp(1.42, 2.12, alpha);
      const barZ = THREE.MathUtils.lerp(0.16, 0.04, alpha);
      joints.barbell.position.set(0, barY, barZ);
      break;
    }

    case "db_ohp": {
      joints.bench.visible = true;
      joints.benchBackrest.rotation.x = -1.35; // Upright backrest
      joints.dumbbells.visible = true;
      joints.pelvis.position.set(0, 0.56, 0.22);
      joints.leftHip.rotation.x = -1.4;
      joints.rightHip.rotation.x = -1.4;
      joints.leftKnee.rotation.x = 1.4;
      joints.rightKnee.rotation.x = 1.4;

      const shoulderFlex = THREE.MathUtils.lerp(-1.2, -2.9, alpha);
      const shoulderAbduct = THREE.MathUtils.lerp(0.65, 0.22, alpha);
      const elbowFlex = THREE.MathUtils.lerp(-1.6, -0.08, alpha);

      joints.leftShoulder.rotation.set(shoulderFlex, 0, shoulderAbduct);
      joints.rightShoulder.rotation.set(shoulderFlex, 0, -shoulderAbduct);
      joints.leftElbow.rotation.set(elbowFlex, 0, 0);
      joints.rightElbow.rotation.set(elbowFlex, 0, 0);

      const dbL = joints.dumbbells.getObjectByName("dumbbellL");
      const dbR = joints.dumbbells.getObjectByName("dumbbellR");
      if (dbL && dbR) {
        const dbX = THREE.MathUtils.lerp(0.32, 0.20, alpha);
        const dbY = THREE.MathUtils.lerp(1.18, 1.72, alpha);
        dbL.position.set(dbX, dbY, 0.22);
        dbL.rotation.set(0, 0, Math.PI / 2);
        dbR.position.set(-dbX, dbY, 0.22);
        dbR.rotation.set(0, 0, Math.PI / 2);
      }
      break;
    }

    case "lateral_raise": {
      joints.dumbbells.visible = true;
      const dbL = joints.dumbbells.getObjectByName("dumbbellL");
      const dbR = joints.dumbbells.getObjectByName("dumbbellR");

      joints.leftElbow.rotation.set(-0.22, 0, 0);
      joints.rightElbow.rotation.set(-0.22, 0, 0);

      const armAbduct = THREE.MathUtils.lerp(0.15, 1.52, alpha);
      joints.leftShoulder.rotation.set(-0.18, 0, armAbduct);
      joints.rightShoulder.rotation.set(-0.18, 0, -armAbduct);

      if (dbL && dbR) {
        const dbX = THREE.MathUtils.lerp(0.24, 0.72, alpha);
        const dbY = THREE.MathUtils.lerp(0.76, 1.44, alpha);
        dbL.position.set(dbX, dbY, 0.12);
        dbR.position.set(-dbX, dbY, 0.12);
      }
      break;
    }

    case "arm_circles": {
      const circleAngle = normalizedTime * Math.PI * 2;
      joints.leftShoulder.rotation.set(Math.cos(circleAngle) * 0.35, 0, 1.48 + Math.sin(circleAngle) * 0.25);
      joints.rightShoulder.rotation.set(Math.cos(circleAngle) * 0.35, 0, -1.48 - Math.sin(circleAngle) * 0.25);
      joints.leftElbow.rotation.set(-0.08, 0, 0);
      joints.rightElbow.rotation.set(-0.08, 0, 0);
      break;
    }

    case "bicep_curl": {
      joints.dumbbells.visible = true;
      const dbL = joints.dumbbells.getObjectByName("dumbbellL");
      const dbR = joints.dumbbells.getObjectByName("dumbbellR");

      joints.leftShoulder.rotation.set(-0.05, 0, 0.1);
      joints.rightShoulder.rotation.set(-0.05, 0, -0.1);

      // Negative X rotation curls forearms forward and upward
      const curlAngle = -THREE.MathUtils.lerp(0.08, 2.25, alpha);
      joints.leftElbow.rotation.set(curlAngle, 0, 0);
      joints.rightElbow.rotation.set(curlAngle, 0, 0);

      if (dbL && dbR) {
        const dbY = THREE.MathUtils.lerp(0.76, 1.28, alpha);
        const dbZ = THREE.MathUtils.lerp(0.06, 0.22, alpha);
        dbL.position.set(0.22, dbY, dbZ);
        dbL.rotation.set(0, 0, Math.PI / 2);
        dbR.position.set(-0.22, dbY, dbZ);
        dbR.rotation.set(0, 0, Math.PI / 2);
      }
      break;
    }

    case "tricep_pushdown": {
      joints.cablePulley.visible = true;
      joints.spineLower.rotation.x = 0.18;
      joints.leftKnee.rotation.x = 0.15;
      joints.rightKnee.rotation.x = 0.15;

      joints.leftShoulder.rotation.set(0.15, 0, 0.12);
      joints.rightShoulder.rotation.set(0.15, 0, -0.12);

      const elbowFlex = -THREE.MathUtils.lerp(1.65, 0.08, alpha);
      joints.leftElbow.rotation.set(elbowFlex, 0, 0);
      joints.rightElbow.rotation.set(elbowFlex, 0, 0);
      break;
    }

    case "deadlift": {
      joints.barbell.visible = true;
      const hinge = 1 - alpha;
      joints.pelvis.position.y = 0.96 - hinge * 0.25;

      joints.leftHip.rotation.x = -hinge * 1.4;
      joints.rightHip.rotation.x = -hinge * 1.4;
      joints.leftKnee.rotation.x = hinge * 0.85;
      joints.rightKnee.rotation.x = hinge * 0.85;

      joints.spineLower.rotation.x = hinge * 0.8;
      joints.spineUpper.rotation.x = -hinge * 0.2;

      joints.leftShoulder.rotation.set(-hinge * 0.5, 0, 0.1);
      joints.rightShoulder.rotation.set(-hinge * 0.5, 0, -0.1);

      const barY = THREE.MathUtils.lerp(0.22, 0.86, alpha);
      const barZ = THREE.MathUtils.lerp(0.26, 0.14, alpha);
      joints.barbell.position.set(0, barY, barZ);
      break;
    }

    case "rdl": {
      joints.barbell.visible = true;
      joints.leftKnee.rotation.x = 0.25;
      joints.rightKnee.rotation.x = 0.25;

      joints.pelvis.rotation.x = alpha * 1.25;
      joints.spineLower.rotation.x = -alpha * 0.2;

      joints.leftShoulder.rotation.set(-alpha * 0.9, 0, 0.1);
      joints.rightShoulder.rotation.set(-alpha * 0.9, 0, -0.1);

      const barY = THREE.MathUtils.lerp(0.86, 0.40, alpha);
      const barZ = THREE.MathUtils.lerp(0.14, 0.26, alpha);
      joints.barbell.position.set(0, barY, barZ);
      break;
    }

    case "plank": {
      joints.mat.visible = true;
      joints.root.position.set(0, 0.22, -0.45);
      joints.root.rotation.set(Math.PI / 2, 0, 0);

      joints.leftShoulder.rotation.set(-1.35, 0, 0.15);
      joints.rightShoulder.rotation.set(-1.35, 0, -0.15);
      joints.leftElbow.rotation.set(-1.57, 0, 0);
      joints.rightElbow.rotation.set(-1.57, 0, 0);

      joints.spineLower.rotation.x = Math.sin(cycleTime * 2) * 0.015;
      break;
    }

    case "cable_crunch": {
      joints.cablePulley.visible = true;
      joints.mat.visible = true;
      // Kneeling facing cable
      joints.pelvis.position.set(0, 0.54, 0.15);
      joints.leftKnee.rotation.x = 1.57;
      joints.rightKnee.rotation.x = 1.57;

      // Spinal curl forward
      joints.spineLower.rotation.x = THREE.MathUtils.lerp(0.05, 0.72, alpha);
      joints.spineUpper.rotation.x = THREE.MathUtils.lerp(0.05, 0.45, alpha);

      joints.leftShoulder.rotation.set(-1.8, 0, 0.25);
      joints.rightShoulder.rotation.set(-1.8, 0, -0.25);
      joints.leftElbow.rotation.set(-2.1, 0, 0);
      joints.rightElbow.rotation.set(-2.1, 0, 0);
      break;
    }

    case "face_pull": {
      joints.cablePulley.visible = true;
      joints.spineLower.rotation.x = -0.08;

      const shoulderFlex = THREE.MathUtils.lerp(-1.5, -0.75, alpha);
      const shoulderAbduct = THREE.MathUtils.lerp(0.15, 1.35, alpha);
      const elbowFlex = THREE.MathUtils.lerp(-0.15, -2.0, alpha);

      joints.leftShoulder.rotation.set(shoulderFlex, 0, shoulderAbduct);
      joints.rightShoulder.rotation.set(shoulderFlex, 0, -shoulderAbduct);
      joints.leftElbow.rotation.set(elbowFlex, 0, 0);
      joints.rightElbow.rotation.set(elbowFlex, 0, 0);
      break;
    }

    case "cardio": {
      // Rhythmic jogging stride
      const stride = Math.sin(normalizedTime * Math.PI * 4);
      joints.pelvis.position.y = 0.96 + Math.abs(stride) * 0.04;
      joints.leftHip.rotation.x = stride * 0.55;
      joints.rightHip.rotation.x = -stride * 0.55;
      joints.leftKnee.rotation.x = Math.max(0.1, -stride * 0.8 + 0.35);
      joints.rightKnee.rotation.x = Math.max(0.1, stride * 0.8 + 0.35);

      joints.leftShoulder.rotation.x = -stride * 0.45;
      joints.rightShoulder.rotation.x = stride * 0.45;
      joints.leftElbow.rotation.x = -1.4;
      joints.rightElbow.rotation.x = -1.4;
      break;
    }

    case "stretch": {
      joints.mat.visible = true;
      // Quadruped Cat-Cow on mat
      joints.root.position.set(0, 0.52, -0.5);
      joints.root.rotation.set(Math.PI / 2, 0, 0);
      joints.leftHip.rotation.x = -1.57;
      joints.rightHip.rotation.x = -1.57;
      joints.leftKnee.rotation.x = 1.57;
      joints.rightKnee.rotation.x = 1.57;
      joints.leftShoulder.rotation.set(-1.57, 0, 0);
      joints.rightShoulder.rotation.set(-1.57, 0, 0);

      // Alternating flexion (Cat) and extension (Cow)
      const curve = Math.sin(normalizedTime * Math.PI * 2) * 0.35;
      joints.spineLower.rotation.x = curve;
      joints.spineUpper.rotation.x = curve;
      break;
    }

    default: {
      // Neutral upright anatomical stance (never fall back to an unrelated exercise animation)
      break;
    }
  }
}
