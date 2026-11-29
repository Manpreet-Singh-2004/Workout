import { NextResponse } from "next/server"; import { connectDB } from "@/lib/mongodb"; import WorkoutSession from "@/models/WorkoutSession"; import Exercise from "@/models/Exercise"; import PersonalRecord from "@/models/PersonalRecord"; import { getCurrentUserId } from "@/lib/auth";
export async function GET() { const uid = await getCurrentUserId(); if(!uid) return NextResponse.json({error:"Unauthorized"},{status:401}); await connectDB();
  const sessions = await WorkoutSession.find({ userId: uid, status: "completed" }).lean();
  const exercises = await Exercise.find({}).lean(); const map = new Map(exercises.map((e:any)=>[e._id.toString(), e]));
  const muscleSets: Record<string, number> = {}; let totalVolume = 0;
  for (const s of sessions as any[]) for (const ex of s.exercises||[]) { const meta:any = map.get(ex.exerciseId?.toString()); const group = meta?.targetMuscleGroup || "Other";
    for (const set of ex.sets||[]) { if(set.type!=="warmup" && set.isCompleted){ muscleSets[group]=(muscleSets[group]||0)+1; totalVolume += (set.weightKg||0)*(set.reps||0); } } }
  const prs = await PersonalRecord.find({ userId: uid }).sort({ estimated1RM: -1 }).limit(50).lean();
  // Best PR per exercise
  const best: Record<string, any> = {}; for (const p of prs as any[]) { const k=p.exerciseId.toString(); if(!best[k]||p.estimated1RM>best[k].estimated1RM) best[k]=p; }
  return NextResponse.json({ totalWorkouts: sessions.length, totalVolume, muscleSets, personalRecords: Object.values(best) }); }
