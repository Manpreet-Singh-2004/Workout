import { z } from "zod";
export const registerSchema = z.object({ name: z.string().min(2), email: z.string().email(), password: z.string().min(6),
  heightCm: z.number().optional(), currentWeightKg: z.number().optional(),
  fitnessGoal: z.enum(["muscle_gain","fat_loss","strength","maintenance"]).optional(),
  experienceLevel: z.enum(["beginner","intermediate","advanced"]).optional(),
  preferredUnit: z.enum(["kg","lbs"]).default("kg") });
export const loginSchema = z.object({ email: z.string().email(), password: z.string().min(1) });
export const exerciseSchema = z.object({ name: z.string().min(2), targetMuscleGroup: z.string().min(1), majorTargetGroup: z.string().min(1),
  primaryMuscles: z.array(z.string()).default([]), secondaryMuscles: z.array(z.string()).default([]),
  equipment: z.string().optional(), difficulty: z.enum(["beginner","intermediate","advanced"]).default("beginner"),
  instructions: z.string().optional(), howTo: z.string().optional(), videoUrl: z.string().url().optional().or(z.literal("")),
  imageUrl: z.string().optional(), isCompound: z.boolean().default(false), movementPattern: z.string().optional(), category: z.string().default("strength") });
export const setSchema = z.object({ setNumber: z.number(), weightKg: z.number().default(0), reps: z.number().default(0),
  type: z.enum(["warmup","working","drop","failure","backoff"]).default("working"), isCompleted: z.boolean().default(true), rpe: z.number().optional(), restSeconds: z.number().optional() });
