// Mapping logic for importing the Free Exercise DB dataset
// (https://github.com/yuhonas/free-exercise-db, Unlicense / public domain)
// into ForgeTrack's seed shape. Kept as a pure module so the import script
// (scripts/import-free-exercise-db.mjs) and the test suite both exercise
// the exact code that produced src/lib/seed-data-imported.ts.

export interface ImportedExercise {
  name: string;
  targetMuscleGroup: string;
  majorTargetGroup: string;
  primaryMuscles: string[];
  secondaryMuscles: string[];
  equipment: string;
  difficulty: "beginner" | "intermediate" | "advanced";
  category: string;
  isCompound: boolean;
  instructions: string;
  imageUrl?: string;
}

export interface RawFreeExercise {
  name: string;
  level?: string | null;
  mechanic?: string | null;
  equipment?: string | null;
  primaryMuscles?: string[];
  secondaryMuscles?: string[];
  instructions?: string[];
  category?: string;
  images?: string[];
}

export const IMAGE_BASE_URL =
  "https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/exercises/";

// Source muscle -> { major (ForgeTrack child group), parent (target group) }.
// Name-based refinements for chest/shoulders live in mapMajorTarget().
const MUSCLE_BASE: Record<string, { major: string; parent: string }> = {
  lats: { major: "Lats", parent: "Back" },
  traps: { major: "Traps", parent: "Back" },
  "middle back": { major: "Rhomboids", parent: "Back" },
  "lower back": { major: "Lower Back", parent: "Back" },
  neck: { major: "Traps", parent: "Back" },
  chest: { major: "Middle Chest", parent: "Chest" },
  biceps: { major: "Biceps", parent: "Biceps" },
  triceps: { major: "Triceps", parent: "Triceps" },
  shoulders: { major: "Shoulders", parent: "Shoulders" },
  quadriceps: { major: "Quads", parent: "Legs" },
  hamstrings: { major: "Hamstrings", parent: "Legs" },
  glutes: { major: "Glutes", parent: "Legs" },
  calves: { major: "Calves", parent: "Legs" },
  // Decision: adductors get their own child group under Legs (added to
  // MUSCLE_GROUPS) rather than being folded into Glutes, so inner-thigh
  // work stays filterable. Abductors fold into Glutes.
  adductors: { major: "Adductors", parent: "Legs" },
  abductors: { major: "Glutes", parent: "Legs" },
  abdominals: { major: "Abs", parent: "Core" },
  forearms: { major: "Forearms", parent: "Forearms" },
};

// Major group -> its parent (target) group. Parent-level majors map to
// themselves (Biceps, Triceps, Shoulders, Forearms are top-level groups).
export const MAJOR_PARENT: Record<string, string> = {
  Lats: "Back", Traps: "Back", Rhomboids: "Back", "Lower Back": "Back",
  "Upper Chest": "Chest", "Middle Chest": "Chest", "Lower Chest": "Chest",
  Shoulders: "Shoulders", "Front Delts": "Shoulders",
  "Side Delts": "Shoulders", "Rear Delts": "Shoulders",
  Biceps: "Biceps", Triceps: "Triceps", Forearms: "Forearms",
  Quads: "Legs", Hamstrings: "Legs", Glutes: "Legs", Calves: "Legs",
  Adductors: "Legs",
  Abs: "Core",
};

export function mapMajorTarget(sourceMuscle: string, exerciseName: string): { major: string; parent: string } {
  const base = MUSCLE_BASE[sourceMuscle];
  if (!base) throw new Error(`Unknown source muscle: ${sourceMuscle}`);
  const n = exerciseName.toLowerCase();
  if (sourceMuscle === "chest") {
    if (n.includes("incline")) return { major: "Upper Chest", parent: "Chest" };
    if (n.includes("decline")) return { major: "Lower Chest", parent: "Chest" };
    return base;
  }
  if (sourceMuscle === "shoulders") {
    if (n.includes("lateral")) return { major: "Side Delts", parent: "Shoulders" };
    if (n.includes("rear")) return { major: "Rear Delts", parent: "Shoulders" };
    if (n.includes("overhead") || n.includes("press")) return { major: "Front Delts", parent: "Shoulders" };
    return base;
  }
  return base;
}

// Base major for a muscle appearing anywhere in a primary/secondary list
// (no name-based refinement except for the lead primary, handled by caller).
export function mapMuscleName(sourceMuscle: string): string {
  const base = MUSCLE_BASE[sourceMuscle];
  if (!base) throw new Error(`Unknown source muscle: ${sourceMuscle}`);
  return base.major;
}

function mapMuscleList(source: string[] | undefined, leadMajor?: string): string[] {
  const out: string[] = [];
  (source || []).forEach((m, i) => {
    const mapped = i === 0 && leadMajor ? leadMajor : mapMuscleName(m);
    if (!out.includes(mapped)) out.push(mapped);
  });
  return out;
}

const EQUIPMENT_MAP: Record<string, string> = {
  barbell: "Barbell",
  dumbbell: "Dumbbell",
  cable: "Cable Machine",
  machine: "Machine",
  "body only": "Bodyweight",
  "e-z curl bar": "EZ Curl Bar",
  kettlebells: "Kettlebell",
  bands: "Resistance Bands",
  "medicine ball": "Medicine Ball",
  "exercise ball": "Exercise Ball",
  "foam roll": "Foam Roll",
  other: "Other",
};

export function mapEquipment(equipment: string | null | undefined): string {
  if (!equipment) return "Other";
  return EQUIPMENT_MAP[equipment] ?? "Other";
}

export function mapLevel(level: string | null | undefined): ImportedExercise["difficulty"] {
  if (level === "intermediate") return "intermediate";
  if (level === "expert") return "advanced";
  return "beginner";
}

export function transformExercise(raw: RawFreeExercise): ImportedExercise {
  const primary = raw.primaryMuscles || [];
  if (!primary.length) throw new Error(`Exercise has no primaryMuscles: ${raw.name}`);
  const { major, parent } = mapMajorTarget(primary[0], raw.name);
  const out: ImportedExercise = {
    name: raw.name,
    targetMuscleGroup: parent,
    majorTargetGroup: major,
    primaryMuscles: mapMuscleList(primary, major),
    secondaryMuscles: mapMuscleList(raw.secondaryMuscles),
    equipment: mapEquipment(raw.equipment),
    difficulty: mapLevel(raw.level),
    category: raw.category || "strength",
    isCompound: raw.mechanic === "compound",
    instructions: (raw.instructions || []).join(" "),
    // videoUrl intentionally left unset — video/GIF media is handled
    // separately later (Manpreet's decision, 2026-11-28).
    // movementPattern intentionally left unset — the dataset's `force`
    // field is too coarse to fabricate patterns from.
  };
  if (raw.images && raw.images.length) out.imageUrl = IMAGE_BASE_URL + raw.images[0];
  return out;
}

// Transform a whole dataset, skipping names that collide with the curated
// hand-written seed entries (those win and are never overwritten).
export function transformDataset(rawList: RawFreeExercise[], existingNames: Set<string>): { imported: ImportedExercise[]; skippedCollisions: string[] } {
  const imported: ImportedExercise[] = [];
  const skippedCollisions: string[] = [];
  const seen = new Set<string>();
  for (const raw of rawList) {
    if (existingNames.has(raw.name)) { skippedCollisions.push(raw.name); continue; }
    if (seen.has(raw.name)) continue;
    seen.add(raw.name);
    imported.push(transformExercise(raw));
  }
  return { imported, skippedCollisions };
}
