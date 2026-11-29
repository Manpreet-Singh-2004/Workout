import mongoose, { Schema } from "mongoose";
// Actual workout performed. Independent from template so edits/skips are preserved.
const SetLog = new Schema({
  setNumber: Number, weightKg: { type: Number, default: 0 }, reps: { type: Number, default: 0 },
  type: { type: String, enum: ["warmup","working","drop","failure","backoff"], default: "working" },
  isCompleted: { type: Boolean, default: true }, rpe: Number, restSeconds: Number,
}, { _id: false });
const ExerciseLog = new Schema({
  exerciseId: { type: Schema.Types.ObjectId, ref: "Exercise", required: true },
  nameSnapshot: String, order: { type: Number, default: 0 }, sets: [SetLog], notes: String,
}, { _id: false });
const S = new Schema({
  userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
  programId: { type: Schema.Types.ObjectId, ref: "Program" }, templateId: { type: Schema.Types.ObjectId, ref: "WorkoutTemplate" },
  title: { type: String, required: true },
  startedAt: { type: Date, default: Date.now }, completedAt: Date, durationMin: Number,
  status: { type: String, enum: ["in_progress","completed","abandoned"], default: "completed" },
  notes: String, exercises: [ExerciseLog],
}, { timestamps: true });
export { SetLog, ExerciseLog };
export default mongoose.models.WorkoutSession || mongoose.model("WorkoutSession", S);
