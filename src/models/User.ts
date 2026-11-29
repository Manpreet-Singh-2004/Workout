import mongoose, { Schema } from "mongoose";
const UserSchema = new Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  password: { type: String, required: true, select: false }, // bcrypt hash only
  dateOfBirth: Date,
  heightCm: Number,
  currentWeightKg: Number,
  gender: { type: String, enum: ["male","female","other","prefer_not_to_say"] },
  fitnessGoal: { type: String, enum: ["muscle_gain","fat_loss","strength","maintenance"], default: "muscle_gain" },
  experienceLevel: { type: String, enum: ["beginner","intermediate","advanced"], default: "beginner" },
  preferredUnit: { type: String, enum: ["kg","lbs"], default: "kg" },
  workoutDays: [{ type: Number }], // 0=Sun ... 6=Sat
  favoriteExerciseIds: [{ type: Schema.Types.ObjectId, ref: "Exercise" }], // S1: starred exercises
  typicalDurationMin: { type: Number, default: 60 },
  availableEquipment: [{ type: String }],
}, { timestamps: true });
export default mongoose.models.User || mongoose.model("User", UserSchema);
