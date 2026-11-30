export type ExerciseDifficulty = "beginner" | "intermediate" | "advanced";

export type RigMuscleKey =
  | "chest"
  | "back"
  | "shoulders"
  | "biceps"
  | "triceps"
  | "quads"
  | "hamstrings"
  | "glutes"
  | "core"
  | "calves";

export interface Exercise3DMetadata {
  id: string;
  name: string;
  category: "strength" | "core" | "cardio" | "mobility" | "warmup" | "conditioning";
  difficulty: ExerciseDifficulty;
  primaryMuscles: string[];
  secondaryMuscles: string[];
  equipment: string[];
  animationKey: string;
  equipment3D?: "barbell" | "dumbbells" | "cable" | "bench" | "pullup_bar" | "mat" | "none";
  benchAngle?: number;
  posture: "standing" | "seated" | "lying" | "hanging" | "plank" | "kneeling";
  availableAngles: ("three_quarter" | "front" | "side" | "rear")[];
  instructions: string[];
  breathing: {
    inhale: string;
    exhale: string;
    tip?: string;
  };
  commonMistakes: {
    mistake: string;
    fix: string;
  }[];
  trainerSafetyNotes: string[];
  startingPosture: string;
  endingPosture: string;
  defaultTempo?: string;
}

const MUSCLE_ALIASES: Array<[RegExp, RigMuscleKey]> = [
  [/chest|pec/i, "chest"],
  [/\blat\b|lats|latissimus|back|rhomboid|trap|erector/i, "back"],
  [/shoulder|delt|rotator/i, "shoulders"],
  [/bicep|brachialis/i, "biceps"],
  [/tricep/i, "triceps"],
  [/quad/i, "quads"],
  [/hamstring/i, "hamstrings"],
  [/glute|hip/i, "glutes"],
  [/core|abdom|oblique/i, "core"],
  [/calf|calves/i, "calves"],
];

/** Normalizes any anatomical muscle label (e.g., "Quadriceps", "Gluteus Maximus") to a rig highlight key. */
export function mapMuscleToRigKey(label: string): RigMuscleKey | null {
  for (const [pattern, key] of MUSCLE_ALIASES) {
    if (pattern.test(label)) return key;
  }
  return null;
}

/** Returns deduplicated rig muscle highlight keys for an exercise's primary and secondary muscles. */
export function getRigMuscleKeys(primaryMuscles: string[], secondaryMuscles: string[]): RigMuscleKey[] {
  const keys = new Set<RigMuscleKey>();
  for (const label of [...primaryMuscles, ...secondaryMuscles]) {
    const k = mapMuscleToRigKey(label);
    if (k) keys.add(k);
  }
  return Array.from(keys);
}

export const EXERCISE_LIBRARY: Record<string, Exercise3DMetadata> = {
  ex_bench_press: {
    id: "ex_bench_press",
    name: "Barbell bench press",
    category: "strength",
    difficulty: "intermediate",
    primaryMuscles: ["Chest (Pectoralis Major)"],
    secondaryMuscles: ["Triceps", "Anterior Deltoids"],
    equipment: ["barbell", "bench"],
    animationKey: "bench_press",
    equipment3D: "barbell",
    posture: "lying",
    availableAngles: ["three_quarter", "front", "side", "rear"],
    instructions: [
      "Lie flat on the bench with your eyes directly under the bar.",
      "Grip the barbell slightly wider than shoulder-width and plant your feet firmly on the floor.",
      "Unrack the bar and stabilize it directly over your upper chest with elbows locked.",
      "Lower the bar smoothly until it gently touches your mid-chest, keeping elbows at roughly a 45-degree angle.",
      "Press the bar back up explosively to the starting position without bouncing off the chest.",
    ],
    breathing: {
      inhale: "Inhale deeply into your belly and brace as you lower the barbell.",
      exhale: "Exhale through the sticking point as you press the barbell up.",
      tip: "Keep intra-abdominal pressure braced throughout each repetition.",
    },
    commonMistakes: [
      { mistake: "Flaring elbows out to 90 degrees", fix: "Tuck elbows to about 45–70 degrees to protect the shoulder joint." },
      { mistake: "Bouncing the bar off the ribcage", fix: "Pause for a split second on the chest and press with muscle control." },
      { mistake: "Lifting feet off the floor", fix: "Drive your heels into the ground to provide full-body stability." },
    ],
    trainerSafetyNotes: [
      "Always set safety pins if lifting alone without a spotter.",
      "Retract and depress your scapulae before unracking.",
    ],
    startingPosture: "Arms extended overhead holding bar, shoulder blades pinned, feet planted.",
    endingPosture: "Bar resting at mid-chest with forearms vertical under the bar.",
  },

  ex_db_bench: {
    id: "ex_db_bench",
    name: "Dumbbell bench press",
    category: "strength",
    difficulty: "beginner",
    primaryMuscles: ["Chest (Pectoralis Major)"],
    secondaryMuscles: ["Triceps", "Anterior Deltoids"],
    equipment: ["dumbbells", "bench"],
    animationKey: "db_bench",
    equipment3D: "dumbbells",
    posture: "lying",
    availableAngles: ["three_quarter", "front", "side", "rear"],
    instructions: [
      "Lie flat on the bench holding a dumbbell in each hand above your chest.",
      "Plant both feet firmly on the floor and retract your shoulder blades.",
      "Lower the dumbbells under control until your elbows dip just below bench level.",
      "Press both dumbbells back up smoothly without banging them together at the top.",
    ],
    breathing: {
      inhale: "Inhale as you lower the dumbbells toward your chest.",
      exhale: "Exhale as you press the dumbbells back up.",
    },
    commonMistakes: [
      { mistake: "Flaring elbows straight out to 90 degrees", fix: "Angle elbows roughly 45 degrees toward your hips." },
      { mistake: "Letting wrists bend backward", fix: "Keep wrists stacked directly over your forearms." },
    ],
    trainerSafetyNotes: ["Use your knees to help kick heavy dumbbells into position when lying back."],
    startingPosture: "Supine on flat bench, arms extended over chest holding dumbbells.",
    endingPosture: "Dumbbells lowered beside outer chest, elbows bent at ~90 degrees.",
  },

  ex_incline_db: {
    id: "ex_incline_db",
    name: "Incline dumbbell press",
    category: "strength",
    difficulty: "intermediate",
    primaryMuscles: ["Upper Chest (Clavicular Head)"],
    secondaryMuscles: ["Anterior Deltoids", "Triceps"],
    equipment: ["dumbbells", "bench"],
    animationKey: "incline_press",
    equipment3D: "dumbbells",
    benchAngle: 45,
    posture: "seated",
    availableAngles: ["three_quarter", "front", "side", "rear"],
    instructions: [
      "Set an adjustable bench to an incline of 30 to 45 degrees.",
      "Sit back holding dumbbells at shoulder level with wrists neutral and elbows tucked.",
      "Press dumbbells upward and slightly together until arms are extended overhead.",
      "Lower under control until you feel a comfortable stretch across the upper chest.",
      "Drive back up smoothly without clanging the dumbbells together.",
    ],
    breathing: {
      inhale: "Inhale as you lower the dumbbells to shoulder height.",
      exhale: "Exhale as you press the dumbbells upward.",
    },
    commonMistakes: [
      { mistake: "Setting the incline too steep (above 45°)", fix: "Keep bench at 30–45° to focus on upper chest rather than front deltoids." },
      { mistake: "Banging dumbbells at the top", fix: "Stop just short of touching to keep constant tension on the chest." },
    ],
    trainerSafetyNotes: ["Kick dumbbells up from knees into starting position when using heavy weights."],
    startingPosture: "Arms pressed up above upper chest, shoulders retracted.",
    endingPosture: "Dumbbells lowered to chest height with forearms perpendicular to floor.",
  },

  ex_pushup: {
    id: "ex_pushup",
    name: "Push-up",
    category: "strength",
    difficulty: "beginner",
    primaryMuscles: ["Chest", "Triceps"],
    secondaryMuscles: ["Core (Abdominals)", "Anterior Deltoids"],
    equipment: [],
    animationKey: "pushup",
    equipment3D: "mat",
    posture: "plank",
    availableAngles: ["three_quarter", "front", "side", "rear"],
    instructions: [
      "Set your hands slightly wider than shoulder-width on the floor.",
      "Form a rigid straight line from head to heels, squeezing your glutes and core.",
      "Lower your chest until it is 2–3 inches off the ground, keeping elbows at ~45 degrees.",
      "Push the floor away to return to the top position, spreading your shoulder blades.",
    ],
    breathing: {
      inhale: "Inhale on the way down.",
      exhale: "Exhale as you press up.",
    },
    commonMistakes: [
      { mistake: "Sagging hips or arched lower back", fix: "Engage your abdominal wall and glutes as in a hollow plank." },
      { mistake: "Looking up and hyperextending neck", fix: "Keep your gaze 6 inches ahead on the floor for a neutral spine." },
    ],
    trainerSafetyNotes: ["Drop knees to floor if full range of motion cannot be maintained."],
    startingPosture: "High plank with straight arms, neutral spine, tight core.",
    endingPosture: "Chest hovered just above floor, elbows bent to 90 degrees.",
  },

  ex_ohp: {
    id: "ex_ohp",
    name: "Overhead press",
    category: "strength",
    difficulty: "intermediate",
    primaryMuscles: ["Anterior & Lateral Deltoids"],
    secondaryMuscles: ["Triceps", "Core"],
    equipment: ["barbell"],
    animationKey: "ohp",
    equipment3D: "barbell",
    posture: "standing",
    availableAngles: ["three_quarter", "front", "side", "rear"],
    instructions: [
      "Grip the barbell just outside your shoulders and rest it across your anterior delts.",
      "Squeeze your glutes, lock your knees, and brace your core.",
      "Tilt your chin slightly back and press the bar vertically in a straight path.",
      "Once the bar clears your forehead, move your head through and lock out overhead.",
      "Lower under control back to the front rack position.",
    ],
    breathing: {
      inhale: "Inhale deeply at the rack position before pressing.",
      exhale: "Exhale as the bar locks out overhead.",
    },
    commonMistakes: [
      { mistake: "Excessive lumbar hyperextension (arching back)", fix: "Squeeze glutes and pull ribs down toward hips." },
      { mistake: "Pressing the bar out in front rather than vertical", fix: "Keep bar path close to nose as it travels upward." },
    ],
    trainerSafetyNotes: ["Avoid bending knees to turn the lift into a push press unless prescribed."],
    startingPosture: "Bar resting on front shoulders, elbows forward, glutes braced.",
    endingPosture: "Bar locked out directly over crown of head, shoulders shrugged up.",
  },

  ex_db_ohp: {
    id: "ex_db_ohp",
    name: "Seated dumbbell press",
    category: "strength",
    difficulty: "beginner",
    primaryMuscles: ["Shoulders (Deltoids)"],
    secondaryMuscles: ["Triceps", "Core"],
    equipment: ["dumbbells", "bench"],
    animationKey: "db_ohp",
    equipment3D: "dumbbells",
    posture: "seated",
    availableAngles: ["three_quarter", "front", "side", "rear"],
    instructions: [
      "Sit upright on a bench with your back supported and feet flat on the floor.",
      "Hold dumbbells at ear height with palms facing forward and elbows slightly in front of your torso.",
      "Press the dumbbells overhead until your arms are extended without locking elbows harshly.",
      "Lower slowly back to ear height with full control.",
    ],
    breathing: {
      inhale: "Inhale as you lower the dumbbells to ear height.",
      exhale: "Exhale as you press overhead.",
    },
    commonMistakes: [
      { mistake: "Arching the lower back away from the pad", fix: "Brace your abs and press your mid-back gently into the backrest." },
      { mistake: "Flaring elbows completely flat to the sides", fix: "Keep elbows slightly forward (~20–30°) in the scapular plane." },
    ],
    trainerSafetyNotes: ["Stop the descent at ear height if you feel front-shoulder pinching."],
    startingPosture: "Seated upright holding dumbbells at ear level.",
    endingPosture: "Dumbbells pressed directly overhead with biceps near ears.",
  },

  ex_lateral_raise: {
    id: "ex_lateral_raise",
    name: "Lateral raise",
    category: "strength",
    difficulty: "beginner",
    primaryMuscles: ["Lateral Deltoids"],
    secondaryMuscles: ["Anterior Deltoids", "Trapezius"],
    equipment: ["dumbbells"],
    animationKey: "lateral_raise",
    equipment3D: "dumbbells",
    posture: "standing",
    availableAngles: ["three_quarter", "front", "side", "rear"],
    instructions: [
      "Stand with feet hip-width apart holding dumbbells at your sides with a slight forward torso tilt.",
      "Keep a subtle, fixed bend in your elbows (10–15 degrees).",
      "Raise the dumbbells outward in the scapular plane until your elbows reach shoulder height.",
      "Lead slightly with your elbows rather than wrists at the peak.",
      "Pause for a fraction of a second, then lower under slow control back to your sides.",
    ],
    breathing: {
      inhale: "Inhale as you lower the dumbbells.",
      exhale: "Exhale as you raise arms to the sides.",
    },
    commonMistakes: [
      { mistake: "Swinging the torso for momentum", fix: "Stand still and lower the weight; isolate the side delts." },
      { mistake: "Raising hands higher than elbows", fix: "Keep elbows level with or slightly higher than wrists." },
    ],
    trainerSafetyNotes: ["Move in the scapular plane (30 degrees forward of direct lateral) to avoid impingement."],
    startingPosture: "Dumbbells resting at outer thighs, slight forward lean.",
    endingPosture: "Arms raised to shoulder height forming a T-shape with soft elbows.",
  },

  ex_tricep_pushdown: {
    id: "ex_tricep_pushdown",
    name: "Triceps pushdown",
    category: "strength",
    difficulty: "beginner",
    primaryMuscles: ["Triceps Brachii (All 3 Heads)"],
    secondaryMuscles: ["Core"],
    equipment: ["cable"],
    animationKey: "tricep_pushdown",
    equipment3D: "cable",
    posture: "standing",
    availableAngles: ["three_quarter", "front", "side", "rear"],
    instructions: [
      "Attach a straight bar or rope to a high cable pulley.",
      "Stand with feet shoulder-width and a slight forward lean at the hips.",
      "Pin your elbows to your sides at 90 degrees.",
      "Push the cable handle down until your arms are fully locked out at the bottom.",
      "Allow the handle to return slowly to 90 degrees without letting elbows drift forward.",
    ],
    breathing: {
      inhale: "Inhale as the cable handle rises.",
      exhale: "Exhale as you press down and lock out triceps.",
    },
    commonMistakes: [
      { mistake: "Elbows flaring or moving forward and back", fix: "Keep elbows glued in place as a stationary pivot point." },
      { mistake: "Using shoulders and chest to push down", fix: "Maintain strict upright hinge and isolate triceps extension." },
    ],
    trainerSafetyNotes: ["Avoid snapping the elbow joint violently into hyperextension."],
    startingPosture: "Elbows bent at 90 degrees tucked to sides holding cable handle.",
    endingPosture: "Arms fully extended downward with triceps hard contracted.",
  },

  ex_deadlift: {
    id: "ex_deadlift",
    name: "Deadlift",
    category: "strength",
    difficulty: "advanced",
    primaryMuscles: ["Back", "Glutes", "Hamstrings"],
    secondaryMuscles: ["Quadriceps", "Core"],
    equipment: ["barbell"],
    animationKey: "deadlift",
    equipment3D: "barbell",
    posture: "standing",
    availableAngles: ["three_quarter", "front", "side", "rear"],
    instructions: [
      "Stand with feet hip-width apart, barbell cutting your feet in half over mid-foot.",
      "Hinge at your hips and grip the bar just outside your legs.",
      "Bring your shins to the bar without moving it; lift your chest to flatten your back.",
      "Take the slack out of the bar by pulling up with lats engaged.",
      "Drive the floor away with your legs, keeping the bar touching your shins and thighs.",
      "Stand tall and squeeze your glutes at lockout; do not lean backward.",
    ],
    breathing: {
      inhale: "Pull air into your diaphragm and brace hard before breaking the bar off the floor.",
      exhale: "Exhale through pursed lips once standing upright at lockout.",
    },
    commonMistakes: [
      { mistake: "Rounding lumbar spine", fix: "Set thoracic extension and pull lats tight like squeezing oranges in armpits." },
      { mistake: "Bar drifting away from body", fix: "Keep bar dragging up the shins and thighs in a strictly vertical line." },
    ],
    trainerSafetyNotes: ["Never hitch the bar on thighs. Drop hips to safe start if back rounds."],
    startingPosture: "Hinged over bar with flat back, hands gripping bar, shins touching bar.",
    endingPosture: "Standing tall, knees and hips locked out, shoulders back.",
  },

  ex_rdl: {
    id: "ex_rdl",
    name: "Romanian deadlift",
    category: "strength",
    difficulty: "intermediate",
    primaryMuscles: ["Hamstrings", "Gluteus Maximus"],
    secondaryMuscles: ["Spinal Erectors", "Lats"],
    equipment: ["barbell"],
    animationKey: "rdl",
    equipment3D: "barbell",
    posture: "standing",
    availableAngles: ["three_quarter", "front", "side", "rear"],
    instructions: [
      "Stand tall holding the barbell in front of your thighs with a slight knee bend.",
      "Push your hips straight back as if trying to touch the wall behind you.",
      "Slide the bar down your thighs, keeping it in continuous contact with your legs.",
      "Stop when you feel a deep stretch in your hamstrings (usually mid-shin level).",
      "Drive your hips forward and squeeze your glutes to return to standing.",
    ],
    breathing: {
      inhale: "Inhale and brace core as you push hips back.",
      exhale: "Exhale as you drive hips forward to lockout.",
    },
    commonMistakes: [
      { mistake: "Squatting down instead of hinging back", fix: "Keep your shin vertical; push hips rearward with minimal knee bend." },
      { mistake: "Letting bar drift away from legs", fix: "Keep lats engaged to drag the bar against your thighs." },
    ],
    trainerSafetyNotes: ["Maintain a flat back at all costs; do not reach for the floor with rounded spine."],
    startingPosture: "Standing upright with bar against upper thighs, shoulders back.",
    endingPosture: "Hips pushed back, bar at mid-shin, hamstrings under full stretch.",
  },

  ex_barbell_row: {
    id: "ex_barbell_row",
    name: "Barbell row",
    category: "strength",
    difficulty: "intermediate",
    primaryMuscles: ["Latissimus Dorsi", "Rhomboids", "Trapezius"],
    secondaryMuscles: ["Biceps", "Posterior Deltoids", "Spinal Erectors"],
    equipment: ["barbell"],
    animationKey: "barbell_row",
    equipment3D: "barbell",
    posture: "standing",
    availableAngles: ["three_quarter", "front", "side", "rear"],
    instructions: [
      "Hinge at your hips with knees slightly bent until your torso is at roughly 45 degrees.",
      "Grip the bar slightly wider than shoulder-width with a flat, braced back.",
      "Pull the bar smoothly up toward your lower ribcage, driving elbows toward the ceiling.",
      "Squeeze your shoulder blades firmly at the peak of the movement.",
      "Lower the barbell under control back to arm’s length without rounding your spine.",
    ],
    breathing: {
      inhale: "Inhale at the bottom before initiating pull.",
      exhale: "Exhale as you pull the barbell into your lower ribs.",
    },
    commonMistakes: [
      { mistake: "Standing too upright (turning into shrugs)", fix: "Maintain a stable 45° hip hinge throughout." },
      { mistake: "Using jerky body English to heave the weight", fix: "Reduce load and focus on elbow drive and lat contraction." },
    ],
    trainerSafetyNotes: ["Maintain neutral cervical and lumbar alignment throughout the set."],
    startingPosture: "Hinged at hips with arms hanging straight down holding bar.",
    endingPosture: "Bar touching lower abdomen/ribs, elbows pulled back, scapulae retracted.",
  },

  ex_db_row: {
    id: "ex_db_row",
    name: "One-arm dumbbell row",
    category: "strength",
    difficulty: "beginner",
    primaryMuscles: ["Latissimus Dorsi", "Rhomboids"],
    secondaryMuscles: ["Biceps", "Rear Delts"],
    equipment: ["dumbbells", "bench"],
    animationKey: "db_row",
    equipment3D: "dumbbells",
    posture: "standing",
    availableAngles: ["three_quarter", "front", "side", "rear"],
    instructions: [
      "Place one knee and hand on a flat bench for firm three-point support.",
      "Keep your back horizontal and flat with your other foot grounded on the floor.",
      "Hold the dumbbell with your free arm hanging straight down.",
      "Pull the dumbbell up toward your hip pocket, keeping elbow tucked close to your ribcage.",
      "Lower slowly until your arm is fully lengthened and you feel a lat stretch.",
    ],
    breathing: {
      inhale: "Inhale as you lower the dumbbell.",
      exhale: "Exhale as you pull the dumbbell up to your hip.",
    },
    commonMistakes: [
      { mistake: "Twisting torso at the top", fix: "Keep both shoulders square to the bench throughout." },
      { mistake: "Pulling dumbbell up toward shoulder rather than hip", fix: "Think of an arcing motion pulling toward your back hip." },
    ],
    trainerSafetyNotes: ["Keep your supporting core tight to prevent spinal rotation."],
    startingPosture: "Arm hanging down holding dumbbell, flat back parallel to bench.",
    endingPosture: "Dumbbell drawn to hip, elbow high and tight against ribs.",
  },

  ex_lat_pulldown: {
    id: "ex_lat_pulldown",
    name: "Lat pulldown",
    category: "strength",
    difficulty: "beginner",
    primaryMuscles: ["Latissimus Dorsi", "Upper Back"],
    secondaryMuscles: ["Biceps", "Posterior Deltoids"],
    equipment: ["cable"],
    animationKey: "lat_pulldown",
    equipment3D: "cable",
    posture: "seated",
    availableAngles: ["three_quarter", "front", "side", "rear"],
    instructions: [
      "Adjust thigh pad snugly and grip the wide bar with overhand grip wider than shoulders.",
      "Sit tall with a slight lean back (10–15 degrees) and chest lifted.",
      "Pull the bar down toward your upper chest by driving your elbows down and back.",
      "Squeeze your shoulder blades together at the bottom for a brief contraction.",
      "Slowly return the bar overhead to full arm extension with controlled eccentric tension.",
    ],
    breathing: {
      inhale: "Inhale as the bar floats back up overhead.",
      exhale: "Exhale as you pull the bar down to your collarbone.",
    },
    commonMistakes: [
      { mistake: "Swinging torso backward for momentum", fix: "Keep torso locked with minimal movement throughout the pull." },
      { mistake: "Pulling behind the neck", fix: "Always pull to front of chest to safeguard cervical spine and rotator cuffs." },
    ],
    trainerSafetyNotes: ["Control the weight stack; avoid letting plates slam together."],
    startingPosture: "Seated upright with arms extended reaching up to bar.",
    endingPosture: "Bar pulled to upper chest, lats contracted, elbows driven back.",
  },

  ex_pullup: {
    id: "ex_pullup",
    name: "Pull-up",
    category: "strength",
    difficulty: "advanced",
    primaryMuscles: ["Latissimus Dorsi", "Upper Back"],
    secondaryMuscles: ["Biceps", "Core"],
    equipment: ["pull-up bar"],
    animationKey: "pullup",
    equipment3D: "pullup_bar",
    posture: "hanging",
    availableAngles: ["three_quarter", "front", "side", "rear"],
    instructions: [
      "Grip the overhead pull-up bar with an overhand grip slightly wider than shoulders.",
      "Hang in a full dead hang with arms straight and shoulders relaxed up.",
      "Engage your lats by pulling your shoulder blades down and back (active hang).",
      "Drive your elbows down toward your ribs to pull your chest up to the bar.",
      "Clear your chin above the bar, pause briefly, and lower back to full dead hang.",
    ],
    breathing: {
      inhale: "Inhale as you lower yourself to the bottom dead hang.",
      exhale: "Exhale forcefully as you pull your chest up to the bar.",
    },
    commonMistakes: [
      { mistake: "Kicking legs or kipping for momentum", fix: "Cross ankles, squeeze glutes, and perform a strict, controlled pull." },
      { mistake: "Half-reps without full arm extension", fix: "Lower all the way down until elbows are fully straight." },
    ],
    trainerSafetyNotes: ["Use resistance band assistance if unable to complete 3 clean strict repetitions."],
    startingPosture: "Full dead hang from bar with arms straight and body hollow.",
    endingPosture: "Chin elevated above bar, chest touching or near bar, elbows driven down.",
  },

  ex_face_pull: {
    id: "ex_face_pull",
    name: "Face pull",
    category: "strength",
    difficulty: "beginner",
    primaryMuscles: ["Posterior Deltoids", "Rhomboids", "Rotator Cuff"],
    secondaryMuscles: ["Trapezius", "Biceps"],
    equipment: ["cable"],
    animationKey: "face_pull",
    equipment3D: "cable",
    posture: "standing",
    availableAngles: ["three_quarter", "front", "side", "rear"],
    instructions: [
      "Set cable pulley to eye level with a rope attachment.",
      "Grip the rope with thumbs pointing backward or overhand.",
      "Step back to create tension and stand with an athletic staggered stance.",
      "Pull the center of the rope directly toward the bridge of your nose.",
      "As you pull, pull the rope ends apart and rotate your hands back into high external rotation.",
      "Pause for 1 second, then return forward under control.",
    ],
    breathing: {
      inhale: "Inhale as your arms extend forward.",
      exhale: "Exhale as you pull to your face and externally rotate.",
    },
    commonMistakes: [
      { mistake: "Dropping elbows low", fix: "Keep elbows high and flare outward at ear height." },
      { mistake: "Leaning back to cheat weight", fix: "Use lighter weight and isolate rear delts and mid-traps." },
    ],
    trainerSafetyNotes: ["Crucial postural exercise for shoulder health and counteracting pressing volume."],
    startingPosture: "Arms extended forward holding rope, cable under tension.",
    endingPosture: "Rope pulled to nose level, elbows high and back, thumbs pointing behind ears.",
  },

  ex_bicep_curl: {
    id: "ex_bicep_curl",
    name: "Dumbbell curl",
    category: "strength",
    difficulty: "beginner",
    primaryMuscles: ["Biceps Brachii"],
    secondaryMuscles: ["Brachialis"],
    equipment: ["dumbbells"],
    animationKey: "bicep_curl",
    equipment3D: "dumbbells",
    posture: "standing",
    availableAngles: ["three_quarter", "front", "side", "rear"],
    instructions: [
      "Stand tall holding dumbbells at arm’s length with palms facing forward or neutral.",
      "Keep your elbows pinned snugly to your sides.",
      "Curl the dumbbells up toward your shoulders, rotating palms upward (supination).",
      "Squeeze your biceps hard at the peak contraction.",
      "Lower the dumbbells slowly through full range of motion until arms are straight.",
    ],
    breathing: {
      inhale: "Inhale as you lower the dumbbells to full extension.",
      exhale: "Exhale as you curl the dumbbells upward.",
    },
    commonMistakes: [
      { mistake: "Swinging elbows forward or rocking back", fix: "Glue elbows to your ribcage; only forearms should move." },
      { mistake: "Cutting range of motion short at bottom", fix: "Fully straighten arms between reps for complete muscle stretch." },
    ],
    trainerSafetyNotes: ["Control the negative phase (2–3 seconds down) to maximize hypertrophy."],
    startingPosture: "Arms hanging straight down holding dumbbells, elbows tucked.",
    endingPosture: "Dumbbells curled to upper chest, biceps fully contracted.",
  },

  ex_back_squat: {
    id: "ex_back_squat",
    name: "Back squat",
    category: "strength",
    difficulty: "intermediate",
    primaryMuscles: ["Quadriceps", "Gluteus Maximus"],
    secondaryMuscles: ["Hamstrings", "Core", "Erectors", "Calves"],
    equipment: ["barbell", "rack"],
    animationKey: "squat",
    equipment3D: "barbell",
    posture: "standing",
    availableAngles: ["three_quarter", "front", "side", "rear"],
    instructions: [
      "Rest the bar securely on your upper traps or rear delts with hands gripping firmly.",
      "Stand with feet shoulder-width apart, toes angled outward 15–30 degrees.",
      "Initiate the movement by hinging at the hips and bending your knees simultaneously.",
      "Descend until your hip crease drops below the top of your knees (parallel).",
      "Drive through your mid-foot and heels to return to standing, fully extending hips.",
    ],
    breathing: {
      inhale: "Take a big diaphragmatic breath at the top and brace your core 360 degrees.",
      exhale: "Exhale as you pass the sticking point on the ascent.",
    },
    commonMistakes: [
      { mistake: "Knees caving inward (valgus collapse)", fix: "Push your knees outward in line with your middle toes." },
      { mistake: "Heels lifting off the ground", fix: "Ensure mid-foot balance; sit between your hips rather than forward onto toes." },
      { mistake: "Rounding lumbar spine at bottom", fix: "Maintain active upper-back tightness and upright chest." },
    ],
    trainerSafetyNotes: ["Set rack safety pins just below parallel depth before loading weights."],
    startingPosture: "Tall standing stance with bar racked across traps, ribs pinned down.",
    endingPosture: "Deep squat with thighs parallel or below, knees tracking over toes.",
  },

  ex_goblet_squat: {
    id: "ex_goblet_squat",
    name: "Goblet squat",
    category: "strength",
    difficulty: "beginner",
    primaryMuscles: ["Quadriceps", "Glutes"],
    secondaryMuscles: ["Core", "Upper Back", "Calves"],
    equipment: ["dumbbells"],
    animationKey: "goblet_squat",
    equipment3D: "dumbbells",
    posture: "standing",
    availableAngles: ["three_quarter", "front", "side", "rear"],
    instructions: [
      "Hold a dumbbell vertically against your upper chest with both hands under the bell.",
      "Set your stance slightly wider than shoulder-width with toes angled outward.",
      "Lower your hips down between your ankles, keeping your torso upright.",
      "Let your elbows track inside your knees at the bottom of the squat.",
      "Drive through the floor to stand tall and squeeze your glutes at the top.",
    ],
    breathing: {
      inhale: "Inhale and brace core as you sink into the squat.",
      exhale: "Exhale as you push back up to standing.",
    },
    commonMistakes: [
      { mistake: "Holding dumbbell away from chest", fix: "Keep the weight hugging your sternum to avoid lumbar strain." },
      { mistake: "Collapsing forward", fix: "Keep your chest high and elbows pointed down." },
    ],
    trainerSafetyNotes: ["Great squat variation for mastering upright mechanics and hip mobility."],
    startingPosture: "Standing upright holding dumbbell close to chest.",
    endingPosture: "Deep squat with elbows grazing inner knees, spine straight.",
  },

  ex_leg_press: {
    id: "ex_leg_press",
    name: "Leg press",
    category: "strength",
    difficulty: "beginner",
    primaryMuscles: ["Quadriceps", "Glutes"],
    secondaryMuscles: ["Hamstrings", "Calves"],
    equipment: ["machine"],
    animationKey: "leg_press",
    equipment3D: "bench",
    posture: "seated",
    availableAngles: ["three_quarter", "side"],
    instructions: [
      "Sit back firmly into the machine seat with your tailbone pinned to the backrest.",
      "Place feet shoulder-width on the sled platform.",
      "Release safety handles and lower the platform smoothly until knees reach 90 degrees.",
      "Press the sled back up with your quads and glutes, stopping just shy of knee hyperextension.",
    ],
    breathing: {
      inhale: "Inhale as the sled lowers toward you.",
      exhale: "Exhale forcefully as you press the sled away.",
    },
    commonMistakes: [
      { mistake: "Locking out knees aggressively at the top", fix: "Maintain a soft knee bend to protect knee ligaments." },
      { mistake: "Rounding lower back off the pad", fix: "Do not let the sled descend so deep that your pelvis curls up." },
    ],
    trainerSafetyNotes: ["Keep safety catches in reach at all times."],
    startingPosture: "Legs extended with soft knees, back flat against pad.",
    endingPosture: "Knees bent at 90 degrees with sled lowered under control.",
  },

  ex_lunge: {
    id: "ex_lunge",
    name: "Walking lunge",
    category: "strength",
    difficulty: "intermediate",
    primaryMuscles: ["Quadriceps", "Gluteus Maximus"],
    secondaryMuscles: ["Hamstrings", "Calves", "Core"],
    equipment: ["dumbbells"],
    animationKey: "lunge",
    equipment3D: "dumbbells",
    posture: "standing",
    availableAngles: ["three_quarter", "front", "side", "rear"],
    instructions: [
      "Stand tall holding a dumbbell in each hand at your sides.",
      "Take a controlled step forward, planting your lead heel first.",
      "Lower your body until both knees are bent at approximately 90 degrees.",
      "Ensure your front knee stays behind your toes and back knee hovers an inch above floor.",
      "Push through the front heel to rise and step forward with the opposite leg.",
    ],
    breathing: {
      inhale: "Inhale as you descend into the lunge.",
      exhale: "Exhale as you push through the front foot to rise.",
    },
    commonMistakes: [
      { mistake: "Short stride causing knee to shoot forward", fix: "Step far enough so front shin remains relatively vertical." },
      { mistake: "Torso leaning excessively forward", fix: "Maintain upright posture with core engaged." },
    ],
    trainerSafetyNotes: ["Perform static lunges first if balance or ankle mobility is limited."],
    startingPosture: "Standing upright with dumbbells at sides.",
    endingPosture: "Front knee at 90 degrees, rear knee hovering just above floor.",
  },

  ex_leg_curl: {
    id: "ex_leg_curl",
    name: "Leg curl",
    category: "strength",
    difficulty: "beginner",
    primaryMuscles: ["Hamstrings"],
    secondaryMuscles: ["Calves"],
    equipment: ["machine"],
    animationKey: "leg_curl",
    equipment3D: "bench",
    posture: "lying",
    availableAngles: ["three_quarter", "side"],
    instructions: [
      "Lie face down on the leg curl bench with the roller pad resting just above your heels.",
      "Grip the front handles and press your hips flat into the pad.",
      "Curl your heels smoothly toward your glutes by contracting your hamstrings.",
      "Pause briefly at peak contraction, then lower the weight slowly back to straight legs.",
    ],
    breathing: {
      inhale: "Inhale as you lower the pad back down.",
      exhale: "Exhale as you curl your heels toward your glutes.",
    },
    commonMistakes: [
      { mistake: "Lifting hips off the bench during the curl", fix: "Keep your pelvis pressed into the pad and reduce weight if needed." },
      { mistake: "Dropping the weight quickly on the return", fix: "Control the eccentric lowering for 2–3 seconds." },
    ],
    trainerSafetyNotes: ["Align your knee joint with the machine’s pivot point before starting."],
    startingPosture: "Prone on bench with legs extended and hips flat.",
    endingPosture: "Knees flexed with heels drawn near glutes.",
  },

  ex_calf_raise: {
    id: "ex_calf_raise",
    name: "Standing calf raise",
    category: "strength",
    difficulty: "beginner",
    primaryMuscles: ["Calves"],
    secondaryMuscles: [],
    equipment: ["machine"],
    animationKey: "calf_raise",
    equipment3D: "none",
    posture: "standing",
    availableAngles: ["three_quarter", "side", "rear"],
    instructions: [
      "Stand tall with the balls of your feet planted and heels free to lower.",
      "Lower your heels until you feel a comfortable stretch in your calves.",
      "Press through the balls of your feet to rise as high onto your toes as possible.",
      "Pause at the top for 1 second, then lower slowly under control.",
    ],
    breathing: {
      inhale: "Inhale as you lower your heels.",
      exhale: "Exhale as you press up onto your toes.",
    },
    commonMistakes: [
      { mistake: "Bouncing at the bottom using Achilles momentum", fix: "Pause briefly at the bottom stretch before pressing up." },
      { mistake: "Bending knees during the raise", fix: "Keep knees straight (not locked) to target the gastrocnemius." },
    ],
    trainerSafetyNotes: ["Keep your core braced so your torso moves straight up and down."],
    startingPosture: "Standing upright with heels lowered.",
    endingPosture: "Balanced high on balls of feet with calves fully contracted.",
  },

  ex_plank: {
    id: "ex_plank",
    name: "Plank",
    category: "core",
    difficulty: "beginner",
    primaryMuscles: ["Rectus Abdominis", "Transverse Abdominis"],
    secondaryMuscles: ["Obliques", "Glutes", "Shoulders"],
    equipment: [],
    animationKey: "plank",
    equipment3D: "mat",
    posture: "plank",
    availableAngles: ["three_quarter", "front", "side", "rear"],
    instructions: [
      "Place your forearms on the floor with elbows directly under your shoulders.",
      "Step your feet back so your body forms a straight, solid plank from head to heels.",
      "Engage your abdominal muscles, squeeze your glutes, and push the floor away.",
      "Keep your neck neutral by gazing between your hands.",
      "Hold the position firmly without letting your hips sag or hike.",
    ],
    breathing: {
      inhale: "Inhale slowly through your nose for 3–4 seconds.",
      exhale: "Exhale fully through your mouth while maintaining abdominal contraction.",
    },
    commonMistakes: [
      { mistake: "Hips sagging toward floor", fix: "Squeeze glutes and tuck pelvis into posterior pelvic tilt." },
      { mistake: "Holding breath", fix: "Practice rhythmic, shallow diaphragmatic breathing throughout the hold." },
    ],
    trainerSafetyNotes: ["Stop the set as soon as lower back feels strained or posture degrades."],
    startingPosture: "Forearms grounded, elbows under shoulders, body suspended in straight line.",
    endingPosture: "Rigid plank hold maintained with continuous core tension.",
  },

  ex_hanging_knee_raise: {
    id: "ex_hanging_knee_raise",
    name: "Hanging knee raise",
    category: "core",
    difficulty: "intermediate",
    primaryMuscles: ["Core (Rectus Abdominis)"],
    secondaryMuscles: ["Obliques", "Shoulders"],
    equipment: ["pull-up bar"],
    animationKey: "knee_raise",
    equipment3D: "pullup_bar",
    posture: "hanging",
    availableAngles: ["three_quarter", "front", "side"],
    instructions: [
      "Hang from the pull-up bar with hands shoulder-width apart and shoulders engaged.",
      "Brace your abs and tilt your pelvis slightly forward to stop any swinging.",
      "Raise your knees smoothly toward your chest by curling your pelvis upward.",
      "Pause briefly at the top, then lower your legs under control without swinging.",
    ],
    breathing: {
      inhale: "Inhale as you lower your legs back down.",
      exhale: "Exhale as you curl your knees toward your chest.",
    },
    commonMistakes: [
      { mistake: "Swinging legs to generate momentum", fix: "Pause at the bottom of every rep until your body is completely still." },
      { mistake: "Only flexing at the hips without curling the pelvis", fix: "Think of curling your tailbone toward your ribs." },
    ],
    trainerSafetyNotes: ["Use wrist straps if grip fatigues before your core."],
    startingPosture: "Controlled dead hang from bar with legs straight.",
    endingPosture: "Knees tucked toward chest with pelvis curled upward.",
  },

  ex_cable_crunch: {
    id: "ex_cable_crunch",
    name: "Cable crunch",
    category: "core",
    difficulty: "intermediate",
    primaryMuscles: ["Rectus Abdominis"],
    secondaryMuscles: ["Obliques"],
    equipment: ["cable"],
    animationKey: "cable_crunch",
    equipment3D: "cable",
    posture: "kneeling",
    availableAngles: ["three_quarter", "front", "side"],
    instructions: [
      "Kneel in front of a high cable stack holding the rope attachment beside your head.",
      "Lock your hips stationary over your knees.",
      "Flex at your spine to curl your ribcage down toward your pelvis.",
      "Contract your abdominals intensely at the bottom of the crunch.",
      "Slowly return to the upright kneeling posture with controlled spinal extension.",
    ],
    breathing: {
      inhale: "Inhale as you return to the starting position.",
      exhale: "Exhale completely as you curl and crunch downward.",
    },
    commonMistakes: [
      { mistake: "Moving at the hips rather than the spine", fix: "Keep hips still; the movement must come from curling the spine." },
      { mistake: "Pulling with the arms", fix: "Hands stay fixed beside your ears; your abs pull the weight." },
    ],
    trainerSafetyNotes: ["Do not jerk the weight stack; focus on full spinal flexion."],
    startingPosture: "Kneeling upright with rope anchored by ears, spine neutral.",
    endingPosture: "Elbows tucked toward knees, spine fully curled in deep ab contraction.",
  },

  ex_treadmill: {
    id: "ex_treadmill",
    name: "Treadmill walk or jog",
    category: "cardio",
    difficulty: "beginner",
    primaryMuscles: ["Quadriceps", "Calves"],
    secondaryMuscles: ["Hamstrings", "Glutes", "Core"],
    equipment: ["treadmill"],
    animationKey: "cardio",
    equipment3D: "mat",
    posture: "standing",
    availableAngles: ["three_quarter", "side", "front"],
    instructions: [
      "Stand tall on the belt with your gaze forward and shoulders relaxed.",
      "Bend elbows to ~90 degrees and swing arms naturally from your shoulders.",
      "Land softly under your center of mass with a quick, rhythmic stride.",
      "Keep a steady pace where you can speak in short sentences.",
    ],
    breathing: {
      inhale: "Inhale rhythmically over 2–3 strides.",
      exhale: "Exhale smoothly over 2–3 strides.",
    },
    commonMistakes: [
      { mistake: "Overstriding with heels slamming far ahead of hips", fix: "Shorten your stride and aim for midfoot contact beneath your hips." },
      { mistake: "Holding onto the side rails continuously", fix: "Slow the belt speed so you can walk or jog hands-free." },
    ],
    trainerSafetyNotes: ["Clip the safety key to your waistband before starting the belt."],
    startingPosture: "Upright athletic running stance with elbows bent at 90 degrees.",
    endingPosture: "Rhythmic alternating stride cycle with tall posture.",
  },

  ex_rower: {
    id: "ex_rower",
    name: "Rowing machine",
    category: "cardio",
    difficulty: "beginner",
    primaryMuscles: ["Back", "Quadriceps"],
    secondaryMuscles: ["Hamstrings", "Glutes", "Biceps", "Core"],
    equipment: ["rower"],
    animationKey: "unsupported",
    equipment3D: "none",
    posture: "seated",
    availableAngles: ["three_quarter", "side"],
    instructions: [
      "Strap your feet in securely and sit tall on the seat with arms extended forward.",
      "Drive first with your legs by pushing through your heels.",
      "Once legs are nearly straight, hinge slightly back and pull the handle to your lower ribs.",
      "Reverse the sequence on the recovery: extend arms, hinge forward, then bend knees.",
    ],
    breathing: {
      inhale: "Inhale during the controlled forward recovery.",
      exhale: "Exhale as you drive with your legs and finish the pull.",
    },
    commonMistakes: [
      { mistake: "Pulling with arms before the legs finish driving", fix: "Follow the sequence: legs, torso, arms — then arms, torso, legs." },
      { mistake: "Rounding the lower back at the catch", fix: "Keep your chest lifted and hinge from the hips." },
    ],
    trainerSafetyNotes: ["Maintain a flat spine throughout the catch and drive phases."],
    startingPosture: "Seated catch position with shins vertical and arms extended forward.",
    endingPosture: "Legs extended, torso slightly reclined, handle pulled to lower ribs.",
  },

  ex_cat_cow: {
    id: "ex_cat_cow",
    name: "Cat-cow",
    category: "mobility",
    difficulty: "beginner",
    primaryMuscles: ["Back", "Core"],
    secondaryMuscles: ["Shoulders"],
    equipment: [],
    animationKey: "stretch",
    equipment3D: "mat",
    posture: "kneeling",
    availableAngles: ["three_quarter", "side"],
    instructions: [
      "Start on hands and knees with wrists under shoulders and knees under hips.",
      "Inhale as you drop your belly toward the mat, lift your chest, and look slightly forward (Cow).",
      "Exhale as you press the floor away, tuck your tailbone, and round your spine upward (Cat).",
      "Flow smoothly between both positions in sync with your breath.",
    ],
    breathing: {
      inhale: "Inhale slowly as you arch into Cow pose.",
      exhale: "Exhale fully as you round your spine into Cat pose.",
    },
    commonMistakes: [
      { mistake: "Rushing through the spinal segments", fix: "Move slowly, articulating one vertebra at a time." },
      { mistake: "Bending elbows instead of moving the spine", fix: "Keep arms straight and let movement come from your spine and pelvis." },
    ],
    trainerSafetyNotes: ["Move within a pain-free spinal range of motion."],
    startingPosture: "Quadruped tabletop position on mat with neutral spine.",
    endingPosture: "Alternating full spinal flexion (Cat) and gentle extension (Cow).",
  },

  ex_arm_circles: {
    id: "ex_arm_circles",
    name: "Arm circles",
    category: "warmup",
    difficulty: "beginner",
    primaryMuscles: ["Shoulders"],
    secondaryMuscles: ["Upper Back"],
    equipment: [],
    animationKey: "arm_circles",
    equipment3D: "none",
    posture: "standing",
    availableAngles: ["three_quarter", "front", "side"],
    instructions: [
      "Stand tall with feet shoulder-width apart and core lightly engaged.",
      "Extend both arms straight out to your sides at shoulder height.",
      "Draw slow, controlled circles with your arms, starting small and gradually widening.",
      "Reverse direction halfway through the set while keeping shoulders down away from your ears.",
    ],
    breathing: {
      inhale: "Breathe steadily and deeply throughout the warm-up set.",
      exhale: "Keep your neck and upper traps relaxed as you exhale.",
    },
    commonMistakes: [
      { mistake: "Shrugging shoulders up toward ears", fix: "Keep shoulder blades depressed and relaxed." },
      { mistake: "Swinging arms too fast without control", fix: "Use deliberate, smooth circular sweeps to warm up the rotator cuff." },
    ],
    trainerSafetyNotes: ["Stop and reduce circle size if you feel any sharp shoulder clicking."],
    startingPosture: "Standing upright with arms extended horizontally at shoulder height.",
    endingPosture: "Smooth circular sweeps around the shoulder joint.",
  },

  ex_foam_roll: {
    id: "ex_foam_roll",
    name: "Foam rolling",
    category: "mobility",
    difficulty: "beginner",
    primaryMuscles: ["Back", "Quadriceps", "Hamstrings"],
    secondaryMuscles: ["Calves", "Glutes"],
    equipment: ["foam roller"],
    animationKey: "unsupported",
    equipment3D: "mat",
    posture: "lying",
    availableAngles: ["three_quarter", "side"],
    instructions: [
      "Position the foam roller beneath the target muscle group (upper back, quads, or calves).",
      "Support your body weight with your hands and feet so pressure stays comfortable.",
      "Roll slowly over each large muscle belly for 30 seconds.",
      "Pause briefly on tender spots while breathing deeply until tension eases.",
    ],
    breathing: {
      inhale: "Inhale deeply through your nose.",
      exhale: "Exhale slowly to help the muscle relax into the roller.",
    },
    commonMistakes: [
      { mistake: "Rolling directly over the lower spine or joints", fix: "Keep the roller on muscle bellies; avoid bony landmarks and the lumbar spine." },
      { mistake: "Rolling too quickly", fix: "Move slowly (~1 inch per second) for effective myofascial release." },
    ],
    trainerSafetyNotes: ["Never roll directly over the lumbar spine or back of the knee."],
    startingPosture: "Body supported over foam roller on mat.",
    endingPosture: "Controlled slow passes across target muscle tissue.",
  },

  ex_hip_flexor_stretch: {
    id: "ex_hip_flexor_stretch",
    name: "Hip flexor stretch",
    category: "mobility",
    difficulty: "beginner",
    primaryMuscles: ["Glutes", "Quadriceps"],
    secondaryMuscles: ["Core"],
    equipment: [],
    animationKey: "unsupported",
    equipment3D: "mat",
    posture: "kneeling",
    availableAngles: ["three_quarter", "side"],
    instructions: [
      "Kneel on one knee with your front foot planted flat ahead at 90 degrees.",
      "Tuck your pelvis under (posterior pelvic tilt) by squeezing your rear glute.",
      "Shift your hips gently forward until you feel a stretch at the front of your trailing hip.",
      "Hold upright without arching your lower back, breathing steadily.",
    ],
    breathing: {
      inhale: "Inhale tall through your ribcage.",
      exhale: "Exhale and gently deepen the hip tuck.",
    },
    commonMistakes: [
      { mistake: "Arching the lower back instead of tucking the pelvis", fix: "Keep ribs stacked over hips and squeeze the back glute." },
    ],
    trainerSafetyNotes: ["Place a folded mat or pad under the kneeling knee for comfort."],
    startingPosture: "Half-kneeling upright stance on mat.",
    endingPosture: "Pelvis tucked with gentle forward weight shift.",
  },

  ex_chest_stretch: {
    id: "ex_chest_stretch",
    name: "Doorway chest stretch",
    category: "mobility",
    difficulty: "beginner",
    primaryMuscles: ["Chest"],
    secondaryMuscles: ["Shoulders"],
    equipment: [],
    animationKey: "unsupported",
    equipment3D: "none",
    posture: "standing",
    availableAngles: ["three_quarter", "front", "side"],
    instructions: [
      "Place your forearm vertically against a doorway frame with elbow at shoulder height.",
      "Step gently forward with the same-side foot until you feel a mild stretch across your chest.",
      "Keep your shoulder blade down and your core lightly braced.",
      "Hold for 20–30 seconds per side while breathing calmly.",
    ],
    breathing: {
      inhale: "Inhale slowly into your chest.",
      exhale: "Exhale and relax your shoulder away from your ear.",
    },
    commonMistakes: [
      { mistake: "Pushing forward so hard the front of the shoulder hurts", fix: "Ease off until you feel a gentle stretch across the pecs, not the shoulder joint." },
    ],
    trainerSafetyNotes: ["Stop immediately if you feel tingling down the arm or pinching in the shoulder."],
    startingPosture: "Standing beside doorway with forearm braced at 90 degrees.",
    endingPosture: "Gentle forward step opening the chest.",
  },
};

/** Helper to get metadata for any exercise; unknown exercises explicitly fall back to a labelled static guide. */
export function getExerciseMetadata(id: string, name?: string): Exercise3DMetadata {
  if (EXERCISE_LIBRARY[id]) {
    return EXERCISE_LIBRARY[id];
  }
  const key = Object.keys(EXERCISE_LIBRARY).find(
    (k) => id === k || (name && EXERCISE_LIBRARY[k].name.toLowerCase() === name.toLowerCase())
  );
  if (key) {
    return { ...EXERCISE_LIBRARY[key], id, name: name ?? EXERCISE_LIBRARY[key].name };
  }
  return {
    id,
    name: name ?? "Exercise Demonstration",
    category: "strength",
    difficulty: "intermediate",
    primaryMuscles: ["Target Muscle Group"],
    secondaryMuscles: [],
    equipment: [],
    animationKey: "unsupported",
    equipment3D: "none",
    posture: "standing",
    availableAngles: ["three_quarter", "front", "side"],
    instructions: [
      "Establish proper posture with feet shoulder-width apart and core braced.",
      "Position equipment securely in the starting position with joints aligned.",
      "Execute the movement through full range of motion under deliberate control.",
      "Return smoothly to the starting posture without momentum.",
    ],
    breathing: {
      inhale: "Inhale on the lowering/eccentric phase.",
      exhale: "Exhale through the exertion/concentric phase.",
    },
    commonMistakes: [
      { mistake: "Rushing repetitions without controlling tempo", fix: "Take 2–3 seconds on the lowering portion of each rep." },
      { mistake: "Losing spinal alignment under fatigue", fix: "Maintain active core bracing throughout the entire set." },
    ],
    trainerSafetyNotes: ["Consult your Ember trainer to verify optimal loading and technique."],
    startingPosture: "Established starting posture with aligned joints and braced core.",
    endingPosture: "Completed peak range of motion under muscular control.",
  };
}
