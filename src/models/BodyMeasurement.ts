import mongoose, { Schema } from "mongoose";
// History, never just overwrite currentWeight — every weigh-in is a record.
const S = new Schema({
  userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
  date: { type: Date, default: Date.now },
  weightKg: { type: Number, required: true }, bodyFatPct: Number,
  waistCm: Number, chestCm: Number, armCm: Number, thighCm: Number, hipCm: Number,
  notes: String, photoUrl: String,
}, { timestamps: true });
export default mongoose.models.BodyMeasurement || mongoose.model("BodyMeasurement", S);
