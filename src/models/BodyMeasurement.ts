import mongoose, { Schema } from "mongoose";
// History, never just overwrite currentWeight — every weigh-in is a record.
const S = new Schema({
  userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
  date: { type: Date, default: Date.now },
  weightKg: { type: Number, required: true }, bodyFatPct: Number,
  // Body composition (e.g. from a TANITA bioimpedance slip): masses stored in
  // kg like weightKg; all optional so older weigh-in records still work.
  fatMassKg: Number, fatFreeMassKg: Number, totalBodyWaterKg: Number,
  bmi: Number, bmrKcal: Number, impedanceOhms: Number, bodyType: String,
  waistCm: Number, chestCm: Number, armCm: Number, thighCm: Number, hipCm: Number,
  notes: String, photoUrl: String,
}, { timestamps: true });
export default mongoose.models.BodyMeasurement || mongoose.model("BodyMeasurement", S);
