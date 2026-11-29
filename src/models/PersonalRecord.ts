import mongoose, { Schema } from "mongoose";
const S = new Schema({
  userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
  exerciseId: { type: Schema.Types.ObjectId, ref: "Exercise", required: true },
  type: { type: String, enum: ["max_weight","max_reps_at_weight","estimated_1rm","max_volume"], required: true },
  value: Number, weightKg: Number, reps: Number, estimated1RM: Number, achievedAt: { type: Date, default: Date.now },
}, { timestamps: true });
export default mongoose.models.PersonalRecord || mongoose.model("PersonalRecord", S);
