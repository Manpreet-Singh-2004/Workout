import { IMPORTED_EXERCISES } from "./seed-data-imported";
export const MUSCLE_GROUPS = [
  { name: "Back", slug: "back", parentSlug: null }, { name: "Lats", slug: "lats", parentSlug: "back" },
  { name: "Traps", slug: "traps", parentSlug: "back" }, { name: "Rhomboids", slug: "rhomboids", parentSlug: "back" }, { name: "Lower Back", slug: "lower-back", parentSlug: "back" },
  { name: "Chest", slug: "chest", parentSlug: null }, { name: "Upper Chest", slug: "upper-chest", parentSlug: "chest" },
  { name: "Middle Chest", slug: "middle-chest", parentSlug: "chest" }, { name: "Lower Chest", slug: "lower-chest", parentSlug: "chest" },
  { name: "Shoulders", slug: "shoulders", parentSlug: null }, { name: "Rear Delts", slug: "rear-delts", parentSlug: "shoulders" },
  { name: "Biceps", slug: "biceps", parentSlug: null }, { name: "Triceps", slug: "triceps", parentSlug: null },
  { name: "Legs", slug: "legs", parentSlug: null }, { name: "Quads", slug: "quads", parentSlug: "legs" },
  { name: "Hamstrings", slug: "hamstrings", parentSlug: "legs" }, { name: "Glutes", slug: "glutes", parentSlug: "legs" }, { name: "Calves", slug: "calves", parentSlug: "legs" },
  // Added for the Free Exercise DB import (see exercise-import.ts):
  { name: "Front Delts", slug: "front-delts", parentSlug: "shoulders" }, { name: "Side Delts", slug: "side-delts", parentSlug: "shoulders" },
  { name: "Adductors", slug: "adductors", parentSlug: "legs" },
  { name: "Core", slug: "core", parentSlug: null }, { name: "Abs", slug: "abs", parentSlug: "core" },
  { name: "Forearms", slug: "forearms", parentSlug: null },
];
export const HANDWRITTEN_EXERCISES = [
  { name: "Lat Pulldown", targetMuscleGroup: "Back", majorTargetGroup: "Lats", primaryMuscles: ["Lats"], secondaryMuscles: ["Biceps","Rear Delts"], equipment: "Cable Machine", movementPattern: "Vertical Pull", isCompound: true, instructions: "Grip wide, chest up, pull bar to upper chest, control the eccentric.", videoUrl: "https://www.youtube.com/results?search_query=lat+pulldown+form" },
  { name: "Bench Press", targetMuscleGroup: "Chest", majorTargetGroup: "Middle Chest", primaryMuscles: ["Chest"], secondaryMuscles: ["Triceps","Front Delts"], equipment: "Barbell", movementPattern: "Horizontal Push", isCompound: true, instructions: "Retract shoulder blades, bar to mid-chest, press up." },
  { name: "Incline Dumbbell Press", targetMuscleGroup: "Chest", majorTargetGroup: "Upper Chest", primaryMuscles: ["Upper Chest"], secondaryMuscles: ["Triceps","Front Delts"], equipment: "Dumbbell", movementPattern: "Incline Push", isCompound: true, instructions: "Bench 30-45°, press dumbbells up and slightly together." },
  { name: "Barbell Row", targetMuscleGroup: "Back", majorTargetGroup: "Rhomboids", primaryMuscles: ["Rhomboids","Lats"], secondaryMuscles: ["Biceps"], equipment: "Barbell", movementPattern: "Horizontal Pull", isCompound: true, instructions: "Hinge 45°, row to lower ribs, squeeze back." },
  { name: "Overhead Press", targetMuscleGroup: "Shoulders", majorTargetGroup: "Front Delts", primaryMuscles: ["Shoulders"], secondaryMuscles: ["Triceps"], equipment: "Barbell", movementPattern: "Vertical Push", isCompound: true, instructions: "Brace core, press overhead, head through at top." },
  { name: "Lateral Raise", targetMuscleGroup: "Shoulders", majorTargetGroup: "Side Delts", primaryMuscles: ["Side Delts"], secondaryMuscles: [], equipment: "Dumbbell", movementPattern: "Isolation", instructions: "Slight bend, raise to shoulder height, lead with elbows." },
  { name: "Squat", targetMuscleGroup: "Legs", majorTargetGroup: "Quads", primaryMuscles: ["Quads","Glutes"], secondaryMuscles: ["Hamstrings"], equipment: "Barbell", movementPattern: "Squat", isCompound: true, instructions: "Feet shoulder width, brace, squat to parallel or below, drive up." },
  { name: "Romanian Deadlift", targetMuscleGroup: "Legs", majorTargetGroup: "Hamstrings", primaryMuscles: ["Hamstrings","Glutes"], secondaryMuscles: ["Lower Back"], equipment: "Barbell", movementPattern: "Hinge", isCompound: true, instructions: "Soft knees, hinge hips back, bar close to legs." },
  { name: "Deadlift", targetMuscleGroup: "Back", majorTargetGroup: "Lower Back", primaryMuscles: ["Lower Back","Glutes","Hamstrings"], secondaryMuscles: ["Traps"], equipment: "Barbell", movementPattern: "Hinge", isCompound: true, instructions: "Flat back, push floor away, lock out with glutes." },
  { name: "Bicep Curl", targetMuscleGroup: "Biceps", majorTargetGroup: "Biceps", primaryMuscles: ["Biceps"], secondaryMuscles: [], equipment: "Dumbbell", movementPattern: "Isolation", instructions: "Elbows pinned, full ROM, control down." },
  { name: "Triceps Pushdown", targetMuscleGroup: "Triceps", majorTargetGroup: "Triceps", primaryMuscles: ["Triceps"], secondaryMuscles: [], equipment: "Cable Machine", movementPattern: "Isolation", instructions: "Elbows pinned, extend fully, squeeze at bottom." },
  { name: "Leg Press", targetMuscleGroup: "Legs", majorTargetGroup: "Quads", primaryMuscles: ["Quads"], secondaryMuscles: ["Glutes"], equipment: "Machine", movementPattern: "Squat", isCompound: true, instructions: "Feet shoulder width, lower with control, press without locking knees hard." },
  { name: "Pull-Up", targetMuscleGroup: "Back", majorTargetGroup: "Lats", primaryMuscles: ["Lats"], secondaryMuscles: ["Biceps"], equipment: "Bodyweight", movementPattern: "Vertical Pull", isCompound: true, instructions: "Dead hang, pull chin over bar, full control down." },
  { name: "Cable Fly", targetMuscleGroup: "Chest", majorTargetGroup: "Middle Chest", primaryMuscles: ["Chest"], secondaryMuscles: [], equipment: "Cable Machine", movementPattern: "Isolation", instructions: "Slight bend, hug motion, squeeze chest." },
  { name: "Seated Cable Row", targetMuscleGroup: "Back", majorTargetGroup: "Rhomboids", primaryMuscles: ["Rhomboids","Lats"], secondaryMuscles: ["Biceps"], equipment: "Cable Machine", movementPattern: "Horizontal Pull", isCompound: true, instructions: "Chest tall, row to stomach, squeeze shoulder blades." },
  { name: "Calf Raise", targetMuscleGroup: "Legs", majorTargetGroup: "Calves", primaryMuscles: ["Calves"], secondaryMuscles: [], equipment: "Machine", movementPattern: "Isolation", instructions: "Full stretch at bottom, pause at top." },
];
// The seed route upserts EXERCISES by name. Hand-written entries come first
// and win: the import script excluded dataset entries whose names collide
// with them, so the merged list has no duplicate names.
export const EXERCISES = [...HANDWRITTEN_EXERCISES, ...IMPORTED_EXERCISES];
