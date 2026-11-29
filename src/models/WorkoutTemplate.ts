import mongoose, { Schema } from "mongoose";
// Planned workout day inside a Program. What you *plan* to do.
const TemplateExercise = new Schema({
  exerciseId: { type: Schema.Types.ObjectId, ref: "Exercise", required: true },
  nameSnapshot: String, order: { type: Number, default: 0 },
  targetSets: { type: Number, default: 3 }, targetRepMin: { type: Number, default: 8 }, targetRepMax: { type: Number, default: 12 },
  restSeconds: { type: Number, default: 90 }, targetRPE: Number, supersetGroup: String,
}, { _id: false });
const S = new Schema({
  userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
  programId: { type: Schema.Types.ObjectId, ref: "Program", required: true, index: true },
  name: { type: String, required: true }, // Push A
  dayNumber: { type: Number, default: 1 }, weekday: Number,
  exercises: [TemplateExercise],
}, { timestamps: true });
export default mongoose.models.WorkoutTemplate || mongoose.model("WorkoutTemplate", S);
