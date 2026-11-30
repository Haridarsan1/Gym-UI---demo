import { describe, expect, it } from "vitest";
import * as THREE from "three";
import { EXERCISES } from "@/demo/exercises";
import { getExerciseMetadata, getRigMuscleKeys, mapMuscleToRigKey } from "./exerciseLibrary";
import { getCyclePhase, animateExercise } from "./ExerciseAnimationController";
import { createAthleticRig } from "./ProceduralAthleticRig";

describe("Exercise Library & 3D Metadata", () => {
  it("covers all 32 seeded exercises in src/demo/exercises.ts with accurate metadata", () => {
    for (const ex of EXERCISES) {
      const meta = getExerciseMetadata(ex.id, ex.name);
      expect(meta.id).toBe(ex.id);
      expect(meta.name).toBe(ex.name);
      expect(meta.primaryMuscles.length).toBeGreaterThanOrEqual(1);
      expect(meta.instructions.length).toBeGreaterThanOrEqual(3);
    }
  });

  it("maps anatomical muscle names (including Quadriceps and Gluteus Maximus) to rig highlight keys", () => {
    expect(mapMuscleToRigKey("Quadriceps")).toBe("quads");
    expect(mapMuscleToRigKey("Gluteus Maximus")).toBe("glutes");
    expect(mapMuscleToRigKey("Chest (Pectoralis Major)")).toBe("chest");
    expect(mapMuscleToRigKey("Latissimus Dorsi")).toBe("back");
    expect(mapMuscleToRigKey("Anterior & Lateral Deltoids")).toBe("shoulders");
    expect(mapMuscleToRigKey("Biceps Brachii")).toBe("biceps");
    expect(mapMuscleToRigKey("Triceps Brachii (All 3 Heads)")).toBe("triceps");
    expect(mapMuscleToRigKey("Rectus Abdominis")).toBe("core");
    expect(mapMuscleToRigKey("Calves")).toBe("calves");

    const squatKeys = getRigMuscleKeys(["Quadriceps", "Gluteus Maximus"], ["Hamstrings", "Core"]);
    expect(squatKeys).toEqual(["quads", "glutes", "hamstrings", "core"]);
  });

  it("returns explicit 'unsupported' static guide fallback for unlisted exercises (never bicep_curl)", () => {
    const fallback = getExerciseMetadata("unknown_custom_lift", "Custom Lift");
    expect(fallback.name).toBe("Custom Lift");
    expect(fallback.animationKey).toBe("unsupported");
  });
});

describe("3D Kinematics & Animation Controller", () => {
  it("splits cycle into distinct instructional phases: setup, start_hold, movement, end_hold, return, reset", () => {
    expect(getCyclePhase(0.05).phase).toBe("setup");
    expect(getCyclePhase(0.20).phase).toBe("start_hold");
    expect(getCyclePhase(0.40).phase).toBe("movement");
    expect(getCyclePhase(0.60).phase).toBe("end_hold");
    expect(getCyclePhase(0.80).phase).toBe("return");
    expect(getCyclePhase(0.98).phase).toBe("reset");
  });

  it("initializes athletic rig and resetPose restores joints, equipment visibility, and emissive state", () => {
    const { joints, resetPose } = createAthleticRig();
    // Mutate state as db_row / goblet_squat / highlight would
    joints.leftKnee.position.set(0.15, 0.44, 0);
    const dbR = joints.dumbbells.getObjectByName("dumbbellR")!;
    dbR.visible = false;
    const chestMesh = joints.muscleMeshes.chest[0]!;
    (chestMesh.material as THREE.MeshStandardMaterial).emissiveIntensity = 0.55;

    resetPose();
    expect(joints.leftKnee.position.x).toBe(0);
    expect(joints.leftKnee.position.y).toBeCloseTo(-0.42);
    expect(dbR.visible).toBe(true);
    expect((chestMesh.material as THREE.MeshStandardMaterial).emissiveIntensity).toBe(0);
  });

  it("applies biomechanics for all supported animation keys without throwing errors", () => {
    const { joints, resetPose } = createAthleticRig();
    const keys = [
      "bench_press",
      "db_bench",
      "incline_press",
      "pushup",
      "squat",
      "goblet_squat",
      "leg_press",
      "leg_curl",
      "calf_raise",
      "lunge",
      "lat_pulldown",
      "pullup",
      "knee_raise",
      "barbell_row",
      "db_row",
      "ohp",
      "db_ohp",
      "lateral_raise",
      "arm_circles",
      "bicep_curl",
      "tricep_pushdown",
      "deadlift",
      "rdl",
      "plank",
      "cable_crunch",
      "face_pull",
      "cardio",
      "stretch",
    ];

    for (const key of keys) {
      resetPose();
      expect(() => animateExercise(joints, key, 1.6)).not.toThrow();
      expect(() => animateExercise(joints, key, 2.4)).not.toThrow();
    }
  });
});
