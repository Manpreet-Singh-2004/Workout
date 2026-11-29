import mongoose, { Schema } from "mongoose";
// Hierarchy: Back -> Lats / Traps / Rhomboids / Lower Back, Chest -> Upper/Middle/Lower Chest, etc.
const S = new Schema({ name: { type: String, required: true, unique: true }, slug: { type: String, required: true, unique: true },
  parent: { type: Schema.Types.ObjectId, ref: "MuscleGroup", default: null } }, { timestamps: true });
export default mongoose.models.MuscleGroup || mongoose.model("MuscleGroup", S);
