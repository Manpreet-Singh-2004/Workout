import mongoose, { Schema } from "mongoose";
const S = new Schema({
  name: { type: String, required: true, trim: true },
  category: { type: String, default: "strength" },
  movementPattern: String, // Vertical Pull, Horizontal Push, Squat, Hinge...
  // User-requested fields:
  targetMuscleGroup: { type: String, required: true }, // e.g. Back
  majorTargetGroup: { type: String, required: true },  // e.g. Lats (for Lat Pulldown)
  primaryMuscles: [{ type: String }],   // ["Lats"]
  secondaryMuscles: [{ type: String }], // ["Biceps","Rear Delts"]
  equipment: String, // Cable Machine, Barbell, Dumbbell...
  difficulty: { type: String, enum: ["beginner","intermediate","advanced"], default: "beginner" },
  instructions: String,
  howTo: String, // free-text how-to, alternative to video
  videoUrl: String,
  imageUrl: String,
  isCompound: { type: Boolean, default: false },
  isCustom: { type: Boolean, default: false },
  createdBy: { type: Schema.Types.ObjectId, ref: "User", default: null },
}, { timestamps: true });
S.index({ name: "text", targetMuscleGroup: 1, majorTargetGroup: 1 });
export default mongoose.models.Exercise || mongoose.model("Exercise", S);
