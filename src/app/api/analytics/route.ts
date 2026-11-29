import { NextResponse } from "next/server"; import { connectDB } from "@/lib/mongodb"; import WorkoutSession from "@/models/WorkoutSession"; import Exercise from "@/models/Exercise"; import PersonalRecord from "@/models/PersonalRecord"; import Program from "@/models/Program"; import { getCurrentUserId } from "@/lib/auth"; import { localDateKey, localMonthKey } from "@/lib/utils";
function startOfWeek(d: Date) { const x = new Date(d); const day = (x.getDay()+6)%7; x.setHours(0,0,0,0); x.setDate(x.getDate()-day); return x; }
export async function GET(req: Request) { const uid = await getCurrentUserId(); if(!uid) return NextResponse.json({error:"Unauthorized"},{status:401}); await connectDB();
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
  // F11 + L10: calendar + consistency. NOTE: day bucketing here is in the SERVER's
  // timezone; the Dashboard re-derives day keys client-side from the raw session
  // list in the user's own timezone, which is authoritative for highlighting.
  const workoutDates = sessions.map(s => localDateKey(new Date(s.startedAt)));
  const byMonth: Record<string, number> = {}; for (const s of sessions) { const k = localMonthKey(new Date(s.startedAt)); byMonth[k]=(byMonth[k]||0)+1; }
  let weeklyStreak = 0; { let cursor = weekStart; const weeks = new Set(sessions.map(s=>startOfWeek(new Date(s.startedAt)).getTime()));
    while (weeks.has(cursor.getTime())) { weeklyStreak++; cursor = new Date(cursor.getTime() - 7*86400000); } }
  const thisWeekCount = sessions.filter(s=>new Date(s.startedAt)>=weekStart).length;
  // PRs: best per exercise+type, WITH exercise name (F10).
  // L12: max_reps_at_weight is per-weight, so its dedupe key must include weightKg —
  // otherwise several real PR rows collapse into one and the count stops reconciling.
  const prs:any[] = await PersonalRecord.find({ userId: uid }).sort({ achievedAt: -1 }).lean();
  const best: Record<string, any> = {}; for (const p of prs) { const k = p.exerciseId.toString()+":"+p.type+(p.type==="max_reps_at_weight" ? ":"+p.weightKg : ""); if(!best[k]) best[k]={ ...p, exerciseName: map.get(p.exerciseId.toString())?.name || "Unknown exercise" }; }
  const prCount = await PersonalRecord.countDocuments({ userId: uid });
  // L13b: missed planned workouts — active program's schedule weekdays with no
  // completed session, over the last 4 weeks (or since the program was created).
  const activeProgram:any = await Program.findOne({ userId: uid, isActive: true }).lean();
  let missed: { count: number; dates: string[]; programName?: string } = { count: 0, dates: [] };
  if (activeProgram?.schedule?.length) {
    const sessionDays = new Set(sessions.map(s => localDateKey(new Date(s.startedAt))));
    const today = new Date(); today.setHours(0,0,0,0);
    const since = new Date(today); since.setDate(since.getDate() - 28);
    const created = activeProgram.createdAt ? new Date(activeProgram.createdAt) : since; created.setHours(0,0,0,0);
    const from = created > since ? created : since;
    const dates: string[] = [];
    for (let d = new Date(from); d < today; d.setDate(d.getDate()+1)) {
      if (activeProgram.schedule.includes(d.getDay()) && !sessionDays.has(localDateKey(d))) dates.push(localDateKey(d));
    }
    missed = { count: dates.length, dates: dates.slice(-8), programName: activeProgram.name };
  }
  return NextResponse.json({ totalWorkouts: sessions.length, totalVolume, weeklyPrimary, weeklySecondary, allTimePrimary, neglectedGroups, allGroups,
    weekStart: weekStart.toISOString(), thisWeekCount, weeklyStreak, byMonth, workoutDates, personalRecords: Object.values(best), prCount, missed }); }
