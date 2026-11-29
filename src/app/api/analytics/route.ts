import { NextResponse } from "next/server"; import { connectDB } from "@/lib/mongodb"; import WorkoutSession from "@/models/WorkoutSession"; import Exercise from "@/models/Exercise"; import PersonalRecord from "@/models/PersonalRecord"; import { getCurrentUserId } from "@/lib/auth";
function startOfWeek(d: Date) { const x = new Date(d); const day = (x.getDay()+6)%7; x.setHours(0,0,0,0); x.setDate(x.getDate()-day); return x; }
export async function GET() { const uid = await getCurrentUserId(); if(!uid) return NextResponse.json({error:"Unauthorized"},{status:401}); await connectDB();
  const sessions:any[] = await WorkoutSession.find({ userId: uid, status: "completed" }).sort({ startedAt: 1 }).lean();
  const exercises:any[] = await Exercise.find({}).lean(); const map = new Map(exercises.map((e:any)=>[e._id.toString(), e]));
  const weekStart = startOfWeek(new Date());
  // F7: per-week, primary and secondary counted SEPARATELY (secondary never merged into primary totals)
  const weeklyPrimary: Record<string, number> = {}; const weeklySecondary: Record<string, number> = {};
  const allTimePrimary: Record<string, number> = {}; let totalVolume = 0;
  for (const s of sessions) { const inWeek = new Date(s.startedAt) >= weekStart;
    for (const ex of s.exercises||[]) { const meta:any = map.get(ex.exerciseId?.toString()); if (!meta) continue;
      for (const set of ex.sets||[]) { if(set.type==="warmup" || !set.isCompleted) continue; totalVolume += (set.weightKg||0)*(set.reps||0);
        if (inWeek) { weeklyPrimary[meta.targetMuscleGroup]=(weeklyPrimary[meta.targetMuscleGroup]||0)+1;
          for (const m of (meta.secondaryMuscles||[])) weeklySecondary[m]=(weeklySecondary[m]||0)+1; }
        allTimePrimary[meta.targetMuscleGroup]=(allTimePrimary[meta.targetMuscleGroup]||0)+1; } } }
  const allGroups = [...new Set(exercises.map((e:any)=>e.targetMuscleGroup))];
  const neglectedGroups = allGroups.filter(g => !(weeklyPrimary[g] > 0));
  // F11: calendar + consistency
  const workoutDates = sessions.map(s => new Date(s.startedAt).toISOString().slice(0,10));
  const byMonth: Record<string, number> = {}; for (const s of sessions) { const k = new Date(s.startedAt).toISOString().slice(0,7); byMonth[k]=(byMonth[k]||0)+1; }
  let weeklyStreak = 0; { let cursor = weekStart; const weeks = new Set(sessions.map(s=>startOfWeek(new Date(s.startedAt)).getTime()));
    while (weeks.has(cursor.getTime())) { weeklyStreak++; cursor = new Date(cursor.getTime() - 7*86400000); } }
  const thisWeekCount = sessions.filter(s=>new Date(s.startedAt)>=weekStart).length;
  // PRs: best per exercise+type, WITH exercise name (F10)
  const prs:any[] = await PersonalRecord.find({ userId: uid }).sort({ achievedAt: -1 }).lean();
  const best: Record<string, any> = {}; for (const p of prs) { const k=p.exerciseId.toString()+":"+p.type; if(!best[k]) best[k]={ ...p, exerciseName: map.get(p.exerciseId.toString())?.name || "Unknown exercise" }; }
  return NextResponse.json({ totalWorkouts: sessions.length, totalVolume, weeklyPrimary, weeklySecondary, allTimePrimary, neglectedGroups,
    weekStart: weekStart.toISOString(), thisWeekCount, weeklyStreak, byMonth, workoutDates, personalRecords: Object.values(best) }); }
