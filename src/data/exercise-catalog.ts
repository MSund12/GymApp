export const muscleGroupLabels = {
  chest: 'Chest',
  back: 'Back',
  shoulders: 'Shoulders',
  arms: 'Arms',
  forearms: 'Forearms',
  core: 'Core',
  legs: 'Legs',
} as const;

export type MuscleGroup = keyof typeof muscleGroupLabels;

export const muscles = {
  chest: { label: 'Chest', group: 'chest' },
  'upper-chest': { label: 'Upper chest', group: 'chest' },
  'lower-chest': { label: 'Mid/lower chest', group: 'chest' },
  lats: { label: 'Lats', group: 'back' },
  'upper-back': { label: 'Upper back', group: 'back' },
  'lower-back': { label: 'Lower back', group: 'back' },
  traps: { label: 'Upper traps', group: 'back' },
  shoulders: { label: 'Shoulders', group: 'shoulders' },
  'front-delts': { label: 'Front delts', group: 'shoulders' },
  'side-delts': { label: 'Side delts', group: 'shoulders' },
  'rear-delts': { label: 'Rear delts', group: 'shoulders' },
  biceps: { label: 'Biceps', group: 'arms' },
  triceps: { label: 'Triceps', group: 'arms' },
  forearms: { label: 'Forearms', group: 'forearms' },
  abs: { label: 'Abs', group: 'core' },
  obliques: { label: 'Obliques', group: 'core' },
  'hip-flexors': { label: 'Hip flexors', group: 'legs' },
  quads: { label: 'Quads', group: 'legs' },
  hamstrings: { label: 'Hamstrings', group: 'legs' },
  glutes: { label: 'Glutes', group: 'legs' },
  abductors: { label: 'Abductors', group: 'legs' },
  adductors: { label: 'Adductors', group: 'legs' },
  calves: { label: 'Calves', group: 'legs' },
} as const satisfies Record<string, { label: string; group: MuscleGroup }>;

export type Muscle = keyof typeof muscles;

export const equipmentLabels = {
  barbell: 'Barbell',
  dumbbells: 'Dumbbells',
  'ez-bar': 'EZ bar',
  cable: 'Cable',
  machine: 'Machine',
  'smith-machine': 'Smith machine',
  bodyweight: 'Bodyweight',
  'ab-wheel': 'Ab wheel',
  'back-extension-bench': 'Back extension bench',
  'decline-bench': 'Decline bench',
  'dip-bars': 'Dip bars',
  'pull-up-bar': 'Pull-up bar',
  'optional-weight': 'Optional weight',
  'weighted-sled': 'Weighted sled',
} as const;

export type Equipment = keyof typeof equipmentLabels;

export const attachmentLabels = {
  rope: 'Rope',
  'straight-bar': 'Straight Bar',
  'bent-bar': 'Bent Bar',
  'd-handle': 'D-Handle',
  'dual-d-handles': 'Dual D-Handles',
  'lat-pulldown-bar': 'Lat Pulldown Bar',
  'neutral-grip-bar': 'Neutral-Grip Bar',
  'close-neutral-grip-handle': 'Close Neutral-Grip Handle',
  'wide-grip-straight-bar': 'Wide-Grip Straight Bar',
} as const;

export type Attachment = keyof typeof attachmentLabels;

export const exerciseLoadModeLabels = {
  bodyweight: 'Bodyweight',
  'added-weight': 'Added weight',
  assisted: 'Assisted',
} as const;

export type ExerciseLoadMode = keyof typeof exerciseLoadModeLabels;

export type ExerciseVariant = {
  readonly id: string;
  readonly label: string;
  // Overrides the exercise's attachment and muscle targets when specified.
  readonly attachment?: Attachment;
  readonly primaryMuscles?: readonly [Muscle, ...Muscle[]];
  readonly secondPrimaryMuscle?: Muscle;
  readonly secondaryMuscles?: readonly Muscle[];
};

export type ExerciseSelection = {
  readonly exerciseId: Exercise['id'];
  readonly variantId?: ExerciseVariant['id'];
  readonly loadMode?: ExerciseLoadMode;
};

export function exerciseSelectionKey({ exerciseId, variantId, loadMode }: ExerciseSelection) {
  const mode = loadMode ?? exercisesById.get(exerciseId)?.loadModes?.[0];
  return `${exerciseId}${variantId ? `/${variantId}` : ''}${mode ? `:${mode}` : ''}`;
}

export type Exercise = {
  readonly id: string;
  readonly name: string;
  readonly aliases?: readonly string[];
  // Overrides the catalog groups inferred from primary muscle targets.
  readonly group?: MuscleGroup;
  readonly equipmentDetail?: string;
  readonly attachment?: Attachment;
  readonly variants?: readonly [ExerciseVariant, ...ExerciseVariant[]];
  // Muscle contribution weights are 1 per primary, 0.5 for the second primary,
  // and 0.25 per secondary. The same weights apply to variant overrides.
  readonly primaryMuscles: readonly [Muscle, ...Muscle[]];
  readonly secondPrimaryMuscle?: Muscle;
  readonly secondaryMuscles: readonly Muscle[];
} & (
  | { readonly equipment: 'bodyweight'; readonly loadModes?: never }
  | {
      readonly equipment: Exclude<Equipment, 'bodyweight'>;
      readonly loadModes?: readonly [ExerciseLoadMode, ...ExerciseLoadMode[]];
    }
);

export function exerciseMuscleTargets(exercise: Exercise, variant?: ExerciseVariant) {
  return {
    primary: variant?.primaryMuscles ?? exercise.primaryMuscles,
    secondPrimary: variant?.secondPrimaryMuscle ?? exercise.secondPrimaryMuscle,
    secondary: variant?.secondaryMuscles ?? exercise.secondaryMuscles,
  };
}

// Keep exercise and variant IDs stable when editing display names.
export const exerciseCatalog: readonly Exercise[] = [
  {
    id: '45-degree-leg-press',
    name: '45-Degree Leg Press',
    equipment: 'machine',
    primaryMuscles: ['quads'],
    secondaryMuscles: ['glutes'],
  },
  {
    id: 'ab-rollout',
    name: 'Ab Rollout',
    equipment: 'ab-wheel',
    loadModes: ['bodyweight'],
    primaryMuscles: ['abs'],
    secondaryMuscles: ['obliques'],
  },
  {
    id: 'back-extension-glutes',
    name: 'Back Extension (Glutes)',
    aliases: ['Glute-Focused Hyperextension'],
    equipment: 'back-extension-bench',
    loadModes: ['bodyweight', 'added-weight'],
    primaryMuscles: ['glutes'],
    secondaryMuscles: ['hamstrings'],
  },
  {
    id: 'back-extension-lower-back',
    name: 'Back Extension (Lower Back)',
    aliases: ['Hyperextension', 'Erector-Focused Back Extension'],
    equipment: 'back-extension-bench',
    loadModes: ['bodyweight', 'added-weight'],
    primaryMuscles: ['lower-back'],
    secondaryMuscles: [],
  },
  {
    id: 'barbell-back-squat',
    name: 'Barbell Back Squat',
    equipment: 'barbell',
    primaryMuscles: ['quads'],
    secondPrimaryMuscle: 'glutes',
    secondaryMuscles: ['adductors'],
  },
  {
    id: 'barbell-bench-press',
    name: 'Barbell Bench Press',
    aliases: ['Bench Press', 'Flat Bench Press'],
    equipment: 'barbell',
    primaryMuscles: ['lower-chest'],
    secondaryMuscles: ['triceps'],
  },
  {
    id: 'barbell-curl',
    name: 'Barbell Curl (Narrow Grip)',
    aliases: ['Barbell Bicep Curl', 'Close-Grip Barbell Curl'],
    equipment: 'barbell',
    primaryMuscles: ['biceps'],
    secondaryMuscles: [],
  },
  {
    id: 'barbell-curl-wide-grip',
    name: 'Barbell Curl (Wide Grip)',
    aliases: ['Barbell Bicep Curl'],
    equipment: 'barbell',
    primaryMuscles: ['biceps'],
    secondaryMuscles: [],
  },
  {
    id: 'barbell-deadlift',
    name: 'Barbell Deadlift',
    aliases: ['Deadlift', 'Conventional Deadlift'],
    group: 'back',
    equipment: 'barbell',
    primaryMuscles: ['lower-back'],
    secondPrimaryMuscle: 'glutes',
    secondaryMuscles: ['hamstrings', 'quads'],
  },
  {
    id: 'barbell-front-squat',
    name: 'Barbell Front Squat',
    equipment: 'barbell',
    primaryMuscles: ['quads'],
    secondaryMuscles: ['glutes'],
  },
  {
    id: 'barbell-lunges',
    name: 'Barbell Lunges',
    equipment: 'barbell',
    primaryMuscles: ['quads'],
    secondPrimaryMuscle: 'glutes',
    secondaryMuscles: [],
  },
  {
    id: 'barbell-preacher-curl',
    name: 'Barbell Preacher Curl (Narrow Grip)',
    aliases: ['Straight Bar Preacher Curl', 'Close-Grip Preacher Curl'],
    equipment: 'barbell',
    equipmentDetail: 'Preacher bench',
    primaryMuscles: ['biceps'],
    secondaryMuscles: [],
  },
  {
    id: 'barbell-preacher-curl-wide-grip',
    name: 'Barbell Preacher Curl (Wide Grip)',
    aliases: ['Straight Bar Preacher Curl'],
    equipment: 'barbell',
    equipmentDetail: 'Preacher bench',
    primaryMuscles: ['biceps'],
    secondaryMuscles: [],
  },
  {
    id: 'barbell-reverse-curl',
    name: 'Barbell Reverse Curl',
    aliases: ['Reverse Curls'],
    equipment: 'barbell',
    primaryMuscles: ['forearms'],
    secondaryMuscles: ['biceps'],
  },
  {
    id: 'barbell-row',
    name: 'Barbell Row',
    equipment: 'barbell',
    primaryMuscles: ['lats'],
    secondPrimaryMuscle: 'upper-back',
    secondaryMuscles: ['lower-back', 'biceps'],
  },
  {
    id: 'barbell-skull-crusher',
    name: 'Barbell Skull Crusher',
    aliases: ['Skullcrusher (Barbell)'],
    equipment: 'barbell',
    primaryMuscles: ['triceps'],
    secondaryMuscles: [],
  },
  {
    id: 'barbell-wrist-curls',
    name: 'Barbell Wrist Curls',
    equipment: 'barbell',
    primaryMuscles: ['forearms'],
    secondaryMuscles: [],
  },
  {
    id: 'bent-bar-triceps-pushdown',
    name: 'Bent Bar Triceps Pushdown',
    equipment: 'cable',
    attachment: 'bent-bar',
    primaryMuscles: ['triceps'],
    secondaryMuscles: [],
  },
  {
    id: 'bulgarian-split-squat',
    name: 'Bulgarian Split Squat',
    equipment: 'dumbbells',
    primaryMuscles: ['quads'],
    secondPrimaryMuscle: 'glutes',
    secondaryMuscles: [],
  },
  {
    id: 'cable-chest-press',
    name: 'Cable Chest Press',
    equipment: 'cable',
    attachment: 'dual-d-handles',
    primaryMuscles: ['lower-chest'],
    secondaryMuscles: ['triceps'],
  },
  {
    id: 'cable-crunch',
    name: 'Cable Crunch',
    equipment: 'cable',
    attachment: 'rope',
    primaryMuscles: ['abs'],
    secondaryMuscles: [],
  },
  {
    id: 'cable-fly',
    name: 'Cable Fly',
    aliases: ['Cable Flies', 'Neutral Cable Fly', 'Cable Fly (High to Low)', 'Cable Fly (Low to High)'],
    equipment: 'cable',
    attachment: 'dual-d-handles',
    variants: [
      { id: 'neutral', label: 'Neutral' },
      { id: 'high-to-low', label: 'High to Low' },
      {
        id: 'low-to-high',
        label: 'Low to High',
        primaryMuscles: ['upper-chest'],
        secondaryMuscles: ['front-delts'],
      },
    ],
    primaryMuscles: ['lower-chest'],
    secondaryMuscles: [],
  },
  {
    id: 'cable-front-raise',
    name: 'Cable Front Raise',
    aliases: ['Cable Front Raises'],
    equipment: 'cable',
    variants: [
      {
        id: 'd-handle',
        label: attachmentLabels['d-handle'],
        attachment: 'd-handle',
      },
      {
        id: 'straight-bar',
        label: attachmentLabels['straight-bar'],
        attachment: 'straight-bar',
      },
    ],
    primaryMuscles: ['front-delts'],
    secondaryMuscles: [],
  },
  {
    id: 'cable-lat-pullover',
    name: 'Cable Lat Pullover',
    equipment: 'cable',
    variants: [
      {
        id: 'straight-bar',
        label: attachmentLabels['straight-bar'],
        attachment: 'straight-bar',
      },
      {
        id: 'rope',
        label: attachmentLabels.rope,
        attachment: 'rope',
      },
    ],
    primaryMuscles: ['lats'],
    secondaryMuscles: [],
  },
  {
    id: 'cable-lateral-raise',
    name: 'Cable Lateral Raise',
    aliases: ['Cable Lateral Raises'],
    equipment: 'cable',
    attachment: 'd-handle',
    primaryMuscles: ['side-delts'],
    secondaryMuscles: [],
  },
  {
    id: 'cable-triceps-kickback',
    name: 'Cable Triceps Kickback',
    aliases: ['Tricep Kickback'],
    equipment: 'cable',
    attachment: 'd-handle',
    primaryMuscles: ['triceps'],
    secondaryMuscles: [],
  },
  {
    id: 'cable-wrist-curls',
    name: 'Cable Wrist Curls',
    equipment: 'cable',
    variants: [
      {
        id: 'straight-bar',
        label: attachmentLabels['straight-bar'],
        attachment: 'straight-bar',
      },
      {
        id: 'd-handle',
        label: attachmentLabels['d-handle'],
        attachment: 'd-handle',
      },
    ],
    primaryMuscles: ['forearms'],
    secondaryMuscles: [],
  },
  {
    id: 'chest-supported-t-bar-row',
    name: 'Chest-Supported T-Bar Row',
    equipment: 'machine',
    primaryMuscles: ['upper-back'],
    secondPrimaryMuscle: 'lats',
    secondaryMuscles: ['biceps'],
  },
  {
    id: 'chin-up',
    name: 'Chin-Up',
    aliases: ['Chin Ups', 'Chinup'],
    equipment: 'bodyweight',
    equipmentDetail: 'Pull-up bar',
    primaryMuscles: ['lats'],
    secondPrimaryMuscle: 'biceps',
    secondaryMuscles: ['upper-back'],
  },
  {
    id: 'bodyweight-crunch',
    name: 'Crunch',
    aliases: ['Ab Crunch', 'Bodyweight Crunch', 'Weighted Crunch'],
    equipment: 'optional-weight',
    loadModes: ['bodyweight', 'added-weight'],
    primaryMuscles: ['abs'],
    secondaryMuscles: [],
  },
  {
    id: 'decline-sit-up',
    name: 'Decline Sit-Up',
    aliases: ['Decline Situps'],
    equipment: 'decline-bench',
    loadModes: ['bodyweight'],
    primaryMuscles: ['abs'],
    secondaryMuscles: ['hip-flexors'],
  },
  {
    id: 'dips',
    name: 'Dips',
    aliases: ['Weighted Dips', 'Assisted Dips'],
    equipment: 'dip-bars',
    equipmentDetail: 'Dip bars or assisted dip machine',
    loadModes: ['bodyweight', 'added-weight', 'assisted'],
    primaryMuscles: ['lower-chest'],
    secondaryMuscles: ['triceps', 'front-delts'],
  },
  {
    id: 'dumbbell-bench-press',
    name: 'Dumbbell Bench Press',
    aliases: ['Dumbbell Press', 'Flat Dumbbell Press'],
    equipment: 'dumbbells',
    primaryMuscles: ['lower-chest'],
    secondaryMuscles: ['triceps'],
  },
  {
    id: 'dumbbell-chest-fly',
    name: 'Dumbbell Chest Fly',
    aliases: ['Chest Fly', 'Dumbbell Fly'],
    equipment: 'dumbbells',
    primaryMuscles: ['lower-chest'],
    secondaryMuscles: [],
  },
  {
    id: 'dumbbell-curl',
    name: 'Dumbbell Curl (Narrow Grip)',
    aliases: ['Dumbbell Bicep Curl', 'Close-Grip Dumbbell Curl'],
    equipment: 'dumbbells',
    primaryMuscles: ['biceps'],
    secondaryMuscles: [],
  },
  {
    id: 'dumbbell-curl-wide-grip',
    name: 'Dumbbell Curl (Wide Grip)',
    aliases: ['Dumbbell Bicep Curl'],
    equipment: 'dumbbells',
    primaryMuscles: ['biceps'],
    secondaryMuscles: [],
  },
  {
    id: 'dumbbell-front-raise',
    name: 'Dumbbell Front Raise',
    aliases: ['Front Raises'],
    equipment: 'dumbbells',
    primaryMuscles: ['front-delts'],
    secondaryMuscles: [],
  },
  {
    id: 'dumbbell-lateral-raise',
    name: 'Dumbbell Lateral Raise',
    aliases: ['Lateral Raises', 'Side Raise'],
    equipment: 'dumbbells',
    primaryMuscles: ['side-delts'],
    secondaryMuscles: [],
  },
  {
    id: 'dumbbell-lunges',
    name: 'Dumbbell Lunges',
    equipment: 'dumbbells',
    primaryMuscles: ['quads'],
    secondPrimaryMuscle: 'glutes',
    secondaryMuscles: [],
  },
  {
    id: 'dumbbell-reverse-curl',
    name: 'Dumbbell Reverse Curl',
    aliases: ['Reverse Dumbbell Curls'],
    equipment: 'dumbbells',
    primaryMuscles: ['forearms'],
    secondaryMuscles: ['biceps'],
  },
  {
    id: 'dumbbell-romanian-deadlift',
    name: 'Dumbbell Romanian Deadlift',
    equipment: 'dumbbells',
    primaryMuscles: ['hamstrings'],
    secondPrimaryMuscle: 'glutes',
    secondaryMuscles: ['lower-back'],
  },
  {
    id: 'dumbbell-shrug',
    name: 'Dumbbell Shrug',
    aliases: ['Shrugs'],
    equipment: 'dumbbells',
    primaryMuscles: ['traps'],
    secondaryMuscles: [],
  },
  {
    id: 'dumbbell-skull-crusher',
    name: 'Dumbbell Skull Crusher',
    aliases: ['Skullcrusher (Dumbbell)'],
    equipment: 'dumbbells',
    primaryMuscles: ['triceps'],
    secondaryMuscles: [],
  },
  {
    id: 'dumbbell-wrist-curls',
    name: 'Dumbbell Wrist Curls',
    equipment: 'dumbbells',
    primaryMuscles: ['forearms'],
    secondaryMuscles: [],
  },
  {
    id: 'face-pull',
    name: 'Rear Delt Face Pull',
    aliases: ['Face Pull', 'Cable Rope Face Pull'],
    equipment: 'cable',
    attachment: 'rope',
    primaryMuscles: ['rear-delts'],
    secondPrimaryMuscle: 'upper-back',
    secondaryMuscles: [],
  },
  {
    id: 'floor-leg-raises',
    name: 'Floor Leg Raises',
    group: 'core',
    equipment: 'bodyweight',
    primaryMuscles: ['hip-flexors'],
    secondaryMuscles: ['abs'],
  },
  {
    id: 'free-standing-t-bar-row',
    name: 'Free-Standing T-Bar Row',
    aliases: ['Standing T-Bar Row'],
    equipment: 'machine',
    primaryMuscles: ['upper-back'],
    secondPrimaryMuscle: 'lats',
    secondaryMuscles: ['biceps', 'lower-back'],
  },
  {
    id: 'good-mornings',
    name: 'Good Mornings',
    equipment: 'barbell',
    primaryMuscles: ['hamstrings'],
    secondPrimaryMuscle: 'glutes',
    secondaryMuscles: ['lower-back'],
  },
  {
    id: 'hack-squat',
    name: 'Hack Squat',
    equipment: 'machine',
    primaryMuscles: ['quads'],
    secondaryMuscles: ['glutes'],
  },
  {
    id: 'hammer-curl',
    name: 'Hammer Curl',
    equipment: 'dumbbells',
    primaryMuscles: ['biceps'],
    secondPrimaryMuscle: 'forearms',
    secondaryMuscles: [],
  },
  {
    id: 'hanging-knee-raises',
    name: 'Hanging Knee Raises',
    group: 'core',
    equipment: 'pull-up-bar',
    loadModes: ['bodyweight'],
    primaryMuscles: ['hip-flexors'],
    secondaryMuscles: ['abs'],
  },
  {
    id: 'hanging-leg-raises',
    name: 'Hanging Leg Raises',
    group: 'core',
    equipment: 'pull-up-bar',
    loadModes: ['bodyweight'],
    primaryMuscles: ['hip-flexors'],
    secondaryMuscles: ['abs'],
  },
  {
    id: 'horizontal-leg-press',
    name: 'Horizontal Leg Press',
    equipment: 'machine',
    primaryMuscles: ['quads'],
    secondaryMuscles: ['glutes'],
  },
  {
    id: 'incline-barbell-bench-press',
    name: 'Incline Barbell Bench Press',
    aliases: ['Incline Bench Press'],
    equipment: 'barbell',
    primaryMuscles: ['upper-chest'],
    secondaryMuscles: ['front-delts'],
  },
  {
    id: 'incline-dumbbell-bench-press',
    name: 'Incline Dumbbell Bench Press',
    aliases: ['Incline Dumbbell Press'],
    equipment: 'dumbbells',
    primaryMuscles: ['upper-chest'],
    secondaryMuscles: ['front-delts'],
  },
  {
    id: 'incline-dumbbell-chest-fly',
    name: 'Incline Dumbbell Chest Fly',
    aliases: ['Incline Chest Fly', 'Incline Dumbbell Fly'],
    equipment: 'dumbbells',
    primaryMuscles: ['upper-chest'],
    secondaryMuscles: ['front-delts'],
  },
  {
    id: 'iso-lateral-low-row',
    name: 'Iso-Lateral Low Row',
    equipment: 'machine',
    primaryMuscles: ['lats'],
    secondaryMuscles: ['biceps'],
  },
  {
    id: 'lat-pulldown',
    name: 'Lat Pulldown',
    aliases: ['Wide Grip Lat Pulldown', 'Neutral Grip Lat Pulldown'],
    equipment: 'cable',
    variants: [
      {
        id: 'wide-grip',
        label: 'Wide Grip',
        attachment: 'lat-pulldown-bar',
      },
      {
        id: 'neutral-grip',
        label: 'Neutral Grip',
        attachment: 'neutral-grip-bar',
      },
    ],
    primaryMuscles: ['lats'],
    secondaryMuscles: ['biceps'],
  },
  {
    id: 'leg-extension',
    name: 'Leg Extension',
    equipment: 'machine',
    primaryMuscles: ['quads'],
    secondaryMuscles: [],
  },
  {
    id: 'leg-press-calf-raise',
    name: 'Leg Press Calf Raise',
    equipment: 'machine',
    primaryMuscles: ['calves'],
    secondaryMuscles: [],
  },
  {
    id: 'low-bar-back-squat',
    name: 'Low-Bar Back Squat',
    aliases: ['Low Bar Squat'],
    equipment: 'barbell',
    primaryMuscles: ['quads'],
    secondPrimaryMuscle: 'glutes',
    secondaryMuscles: ['adductors'],
  },
  {
    id: 'lying-leg-curl',
    name: 'Lying Leg Curl',
    equipment: 'machine',
    primaryMuscles: ['hamstrings'],
    secondaryMuscles: [],
  },
  {
    id: 'machine-chest-fly',
    name: 'Machine Chest Fly',
    aliases: ['Chest Fly', 'Machine Fly'],
    equipment: 'machine',
    primaryMuscles: ['lower-chest'],
    secondaryMuscles: [],
  },
  {
    id: 'machine-crunch',
    name: 'Machine Crunch',
    aliases: ['Machine Ab Crunch'],
    equipment: 'machine',
    primaryMuscles: ['abs'],
    secondaryMuscles: [],
  },
  {
    id: 'machine-hip-abduction',
    name: 'Machine Hip Abduction',
    equipment: 'machine',
    primaryMuscles: ['abductors'],
    secondaryMuscles: [],
  },
  {
    id: 'machine-hip-adduction',
    name: 'Machine Hip Adduction',
    equipment: 'machine',
    primaryMuscles: ['adductors'],
    secondaryMuscles: [],
  },
  {
    id: 'overhead-cable-triceps-extension',
    name: 'Overhead Rope Triceps Extension',
    aliases: ['Overhead Tricep Extension', 'Overhead Triceps Extension'],
    equipment: 'cable',
    attachment: 'rope',
    primaryMuscles: ['triceps'],
    secondaryMuscles: [],
  },
  {
    id: 'overhead-straight-bar-triceps-extension',
    name: 'Overhead Straight Bar Triceps Extension',
    equipment: 'cable',
    attachment: 'straight-bar',
    primaryMuscles: ['triceps'],
    secondaryMuscles: [],
  },
  {
    id: 'pec-deck',
    name: 'Pec Deck',
    equipment: 'machine',
    primaryMuscles: ['lower-chest'],
    secondaryMuscles: [],
  },
  {
    id: 'pistol-squats',
    name: 'Pistol Squats',
    equipment: 'bodyweight',
    primaryMuscles: ['quads'],
    secondaryMuscles: ['glutes'],
  },
  {
    id: 'preacher-hammer-curl',
    name: 'Preacher Hammer Curl',
    equipment: 'dumbbells',
    equipmentDetail: 'Preacher bench',
    primaryMuscles: ['biceps'],
    secondPrimaryMuscle: 'forearms',
    secondaryMuscles: [],
  },
  {
    id: 'wide-grip-pull-up',
    name: 'Pull-Up',
    aliases: ['Pull Ups', 'Pullup', 'Wide-Grip Pull-Up', 'Weighted Pull-Up', 'Assisted Pull-Up'],
    equipment: 'pull-up-bar',
    equipmentDetail: 'Pull-up bar or assisted pull-up machine',
    loadModes: ['bodyweight', 'added-weight', 'assisted'],
    primaryMuscles: ['lats'],
    secondaryMuscles: ['upper-back', 'biceps'],
  },
  {
    id: 'reverse-cable-crossovers',
    name: 'Reverse Cable Crossovers',
    equipment: 'cable',
    attachment: 'dual-d-handles',
    primaryMuscles: ['rear-delts'],
    secondaryMuscles: ['upper-back'],
  },
  {
    id: 'reverse-dumbbell-fly',
    name: 'Reverse Dumbbell Fly',
    equipment: 'dumbbells',
    primaryMuscles: ['rear-delts'],
    secondaryMuscles: ['upper-back'],
  },
  {
    id: 'reverse-nordic',
    name: 'Reverse Nordic',
    equipment: 'bodyweight',
    primaryMuscles: ['quads'],
    secondaryMuscles: [],
  },
  {
    id: 'reverse-pec-deck',
    name: 'Reverse Pec Deck',
    aliases: ['Reverse Fly/Reverse Pec Deck', 'Reverse Fly', 'Machine Rear Delt Fly'],
    equipment: 'machine',
    primaryMuscles: ['rear-delts'],
    secondaryMuscles: ['upper-back'],
  },
  {
    id: 'romanian-deadlift',
    name: 'Romanian Deadlift',
    equipment: 'barbell',
    primaryMuscles: ['hamstrings'],
    secondPrimaryMuscle: 'glutes',
    secondaryMuscles: ['lower-back'],
  },
  {
    id: 'rope-triceps-pushdown',
    name: 'Rope Triceps Pushdown',
    aliases: ['Rope Tricep Pushdown', 'Rope Pressdown'],
    equipment: 'cable',
    attachment: 'rope',
    primaryMuscles: ['triceps'],
    secondaryMuscles: [],
  },
  {
    id: 'russian-twist',
    name: 'Russian Twist',
    equipment: 'optional-weight',
    loadModes: ['bodyweight', 'added-weight'],
    primaryMuscles: ['obliques'],
    secondaryMuscles: ['abs'],
  },
  {
    id: 'seated-barbell-overhead-press',
    name: 'Seated Barbell Overhead Press',
    equipment: 'barbell',
    primaryMuscles: ['front-delts'],
    secondaryMuscles: ['side-delts'],
  },
  {
    id: 'seated-cable-row',
    name: 'Seated Cable Row (Neutral Grip)',
    aliases: ['Close-Grip Seated Cable Row'],
    equipment: 'cable',
    attachment: 'close-neutral-grip-handle',
    primaryMuscles: ['lats'],
    secondaryMuscles: ['biceps'],
  },
  {
    id: 'seated-cable-row-wide-grip',
    name: 'Seated Cable Row (Wide Grip)',
    aliases: ['Wide-Grip Cable Row'],
    equipment: 'cable',
    attachment: 'wide-grip-straight-bar',
    primaryMuscles: ['upper-back'],
    secondPrimaryMuscle: 'rear-delts',
    secondaryMuscles: ['biceps'],
  },
  {
    id: 'dumbbell-overhead-press',
    name: 'Seated Dumbbell Overhead Press',
    aliases: ['Dumbbell Overhead Press'],
    equipment: 'dumbbells',
    primaryMuscles: ['front-delts'],
    secondaryMuscles: ['side-delts'],
  },
  {
    id: 'seated-leg-curl',
    name: 'Seated Leg Curl',
    equipment: 'machine',
    primaryMuscles: ['hamstrings'],
    secondaryMuscles: [],
  },
  {
    id: 'side-plank',
    name: 'Side Plank',
    equipment: 'bodyweight',
    primaryMuscles: ['obliques'],
    secondaryMuscles: ['abs'],
  },
  {
    id: 'single-arm-supported-dumbbell-row',
    name: 'Single-Arm Supported Dumbbell Row',
    aliases: ['Single Arm Dumbbell Row', 'One-Arm Dumbbell Row'],
    equipment: 'dumbbells',
    primaryMuscles: ['lats'],
    secondaryMuscles: ['biceps'],
  },
  {
    id: 'sissy-squats',
    name: 'Sissy Squats',
    equipment: 'bodyweight',
    primaryMuscles: ['quads'],
    secondaryMuscles: [],
  },
  {
    id: 'sit-up',
    name: 'Sit-Up',
    aliases: ['Situps'],
    equipment: 'bodyweight',
    primaryMuscles: ['abs'],
    secondaryMuscles: ['hip-flexors'],
  },
  {
    id: 'sled-push',
    name: 'Sled Push',
    aliases: ['Prowler Push'],
    equipment: 'weighted-sled',
    primaryMuscles: ['quads'],
    secondaryMuscles: ['glutes'],
  },
  {
    id: 'smith-machine-bench-press',
    name: 'Smith Machine Bench Press',
    aliases: ['Bench Press'],
    equipment: 'smith-machine',
    primaryMuscles: ['lower-chest'],
    secondaryMuscles: ['triceps'],
  },
  {
    id: 'smith-machine-calf-raise',
    name: 'Smith Machine Calf Raise',
    equipment: 'smith-machine',
    primaryMuscles: ['calves'],
    secondaryMuscles: [],
  },
  {
    id: 'smith-machine-incline-bench-press',
    name: 'Smith Machine Incline Bench Press',
    aliases: ['Incline Bench Press'],
    equipment: 'smith-machine',
    primaryMuscles: ['upper-chest'],
    secondaryMuscles: ['front-delts'],
  },
  {
    id: 'smith-machine-squat',
    name: 'Smith Machine Squat',
    equipment: 'smith-machine',
    primaryMuscles: ['quads'],
    secondaryMuscles: ['glutes'],
  },
  {
    id: 'standing-barbell-overhead-press',
    name: 'Standing Barbell Overhead Press',
    aliases: ['Military Press', 'OHP'],
    equipment: 'barbell',
    primaryMuscles: ['front-delts'],
    secondaryMuscles: ['side-delts'],
  },
  {
    id: 'standing-dumbbell-calf-raise',
    name: 'Standing Dumbbell Calf Raise',
    equipment: 'dumbbells',
    primaryMuscles: ['calves'],
    secondaryMuscles: [],
  },
  {
    id: 'standing-machine-calf-raise',
    name: 'Standing Machine Calf Raise',
    aliases: ['Standing Calf Raise'],
    equipment: 'machine',
    primaryMuscles: ['calves'],
    secondaryMuscles: [],
  },
  {
    id: 'bar-triceps-pushdown',
    name: 'Straight Bar Triceps Pushdown',
    aliases: ['Tricep Pushdown', 'Cable Pressdown'],
    equipment: 'cable',
    attachment: 'straight-bar',
    primaryMuscles: ['triceps'],
    secondaryMuscles: [],
  },
  {
    id: 'upper-back-face-pull',
    name: 'Upper Back Face Pull',
    equipment: 'cable',
    attachment: 'rope',
    primaryMuscles: ['upper-back'],
    secondPrimaryMuscle: 'rear-delts',
    secondaryMuscles: [],
  },
];

const exercisesById = new Map(exerciseCatalog.map((exercise) => [exercise.id, exercise]));

export function workoutExerciseSelection(exerciseId?: string, variantId?: string, loadMode?: string): ExerciseSelection | undefined {
  const exercise = exerciseId && exercisesById.get(exerciseId);
  if (!exercise) return;
  const variant = exercise.variants?.find((option) => option.id === variantId);
  if ((exercise.variants || variantId) && !variant) return;
  const mode = exercise.loadModes?.find((option) => option === loadMode);
  if ((exercise.loadModes || loadMode) && !mode) return;
  return { exerciseId: exercise.id, variantId: variant?.id, loadMode: mode };
}

export function isExerciseLoadMode(value: unknown): value is ExerciseLoadMode {
  return value === 'bodyweight' || value === 'added-weight' || value === 'assisted';
}
