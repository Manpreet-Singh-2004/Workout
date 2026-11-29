import { z } from "zod";
export const registerSchema = z.object({ name: z.string().min(2), email: z.string().email(), password: z.string().min(6),
  heightCm: z.number().positive().optional(), currentWeightKg: z.number().positive().optional(),
  fitnessGoal: z.enum(["muscle_gain","fat_loss","strength","maintenance"]).optional(),
  experienceLevel: z.enum(["beginner","intermediate","advanced"]).optional(),
  preferredUnit: z.enum(["kg","lbs"]).default("kg") });
export const loginSchema = z.object({ email: z.string().email(), password: z.string().min(1) });
export const profileSchema = z.object({ name: z.string().min(2).optional(), dateOfBirth: z.string().optional(), heightCm: z.number().positive().optional(),
  currentWeightKg: z.number().positive().optional(), gender: z.enum(["male","female","other","prefer_not_to_say"]).optional(),
  fitnessGoal: z.enum(["muscle_gain","fat_loss","strength","maintenance"]).optional(),
  experienceLevel: z.enum(["beginner","intermediate","advanced"]).optional(),
  preferredUnit: z.enum(["kg","lbs"]).optional(), workoutDays: z.array(z.number().int().min(0).max(6)).optional(),
  typicalDurationMin: z.number().int().positive().optional(), availableEquipment: z.array(z.string()).optional(),
  favoriteExerciseIds: z.array(z.string()).optional() });
export const exerciseSchema = z.object({ name: z.string().min(2), targetMuscleGroup: z.string().min(1), majorTargetGroup: z.string().min(1),
  primaryMuscles: z.array(z.string()).default([]), secondaryMuscles: z.array(z.string()).default([]),
  equipment: z.string().optional(), difficulty: z.enum(["beginner","intermediate","advanced"]).default("beginner"),
  instructions: z.string().optional(), howTo: z.string().optional(), videoUrl: z.string().url().optional().or(z.literal("")),
  imageUrl: z.string().optional(), isCompound: z.boolean().default(false), movementPattern: z.string().optional(), category: z.string().default("strength") });
export const setSchema = z.object({ setNumber: z.number().int().positive(), weightKg: z.number().min(0).max(1000), reps: z.number().int().min(0).max(1000),
  type: z.enum(["warmup","working","drop","failure","backoff"]).default("working"), isCompleted: z.boolean().default(true), rpe: z.number().min(1).max(10).optional(), restSeconds: z.number().int().min(0).optional() });
export const sessionSchema = z.object({ title: z.string().min(1), programId: z.string().optional(), templateId: z.string().optional(),
  startedAt: z.coerce.date().optional(), completedAt: z.coerce.date().optional(), durationMin: z.number().min(0).optional(),
  status: z.enum(["in_progress","completed","abandoned"]).default("completed"), notes: z.string().optional(),
  exercises: z.array(z.object({ exerciseId: z.string().min(1), nameSnapshot: z.string().optional(), order: z.number().optional(), notes: z.string().optional(), sets: z.array(setSchema) })).default([]) });
export const programSchema = z.object({ name: z.string().min(1), type: z.enum(["PPL","BRO_SPLIT","UPPER_LOWER","FULL_BODY","CUSTOM"]).default("CUSTOM"),
  description: z.string().optional(), durationWeeks: z.number().int().positive().optional(), daysPerWeek: z.number().int().min(1).max(7).optional(),
  isActive: z.boolean().optional(), schedule: z.array(z.number().int().min(0).max(6)).optional() });
export const templateSchema = z.object({ programId: z.string().min(1), name: z.string().min(1), dayNumber: z.number().int().positive().optional(), weekday: z.number().int().min(0).max(6).optional(),
  exercises: z.array(z.object({ exerciseId: z.string().min(1), nameSnapshot: z.string().optional(), order: z.number().optional(), targetSets: z.number().int().positive().default(3),
    targetRepMin: z.number().int().positive().default(8), targetRepMax: z.number().int().positive().default(12), restSeconds: z.number().int().min(0).default(90), targetRPE: z.number().min(1).max(10).optional(), supersetGroup: z.string().optional() })).default([]) });
export const measurementSchema = z.object({ date: z.coerce.date().optional(), weightKg: z.number().positive().max(1000), bodyFatPct: z.number().min(0).max(100).optional(),
  // bodyFatPercent is accepted as an alias for the stored bodyFatPct field.
  bodyFatPercent: z.number().min(0).max(100).optional(),
  fatMassKg: z.number().positive().max(1000).optional(), fatFreeMassKg: z.number().positive().max(1000).optional(),
  totalBodyWaterKg: z.number().positive().max(1000).optional(), bmi: z.number().positive().max(200).optional(),
  bmrKcal: z.number().positive().max(20000).optional(), impedanceOhms: z.number().positive().max(10000).optional(),
  bodyType: z.string().max(50).optional(),
  waistCm: z.number().positive().optional(), chestCm: z.number().positive().optional(), armCm: z.number().positive().optional(),
  thighCm: z.number().positive().optional(), hipCm: z.number().positive().optional(), notes: z.string().optional(), photoUrl: z.string().optional() });
