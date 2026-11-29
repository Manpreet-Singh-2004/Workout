import mongoose, { Schema } from "mongoose";
// Program = Split. e.g. PPL, Bro Split, Upper/Lower, Custom
const S = new Schema({
  userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
  name: { type: String, required: true }, // "Push Pull Legs"
  type: { type: String, enum: ["PPL","BRO_SPLIT","UPPER_LOWER","FULL_BODY","CUSTOM"], default: "CUSTOM" },
  description: String,
  durationWeeks: Number,
  daysPerWeek: Number,
  isActive: { type: Boolean, default: false },
}, { timestamps: true });
export default mongoose.models.Program || mongoose.model("Program", S);
