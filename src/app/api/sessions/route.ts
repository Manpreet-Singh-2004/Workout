import { NextResponse } from "next/server"; import { connectDB } from "@/lib/mongodb"; import WorkoutSession from "@/models/WorkoutSession"; import PersonalRecord from "@/models/PersonalRecord"; import Program from "@/models/Program"; import WorkoutTemplate from "@/models/WorkoutTemplate"; import { getCurrentUserId } from "@/lib/auth"; import { epley1RM, completedOnly } from "@/lib/utils"; import { sessionSchema } from "@/lib/validations";
export async function GET() { const uid = await getCurrentUserId(); if(!uid) return NextResponse.json({error:"Unauthorized"},{status:401}); await connectDB(); return NextResponse.json({ sessions: await WorkoutSession.find({ userId: uid }).sort({ startedAt: -1 }).limit(100) }); }
export async function POST(req: Request) { const uid = await getCurrentUserId(); if(!uid) return NextResponse.json({error:"Unauthorized"},{status:401});
  try { await connectDB(); const b = sessionSchema.parse(await req.json());
    // Ownership: a session can only attach to the caller's own program/template
    if (b.programId && !(await Program.findOne({ _id: b.programId, userId: uid }))) return NextResponse.json({ error: "Program not found or not yours" }, { status: 400 });
    if (b.templateId && !(await WorkoutTemplate.findOne({ _id: b.templateId, userId: uid }))) return NextResponse.json({ error: "Template not found or not yours" }, { status: 400 });
    const started = b.startedAt || new Date(); const completed = b.completedAt || (b.status==="completed" ? new Date() : undefined);
    const durationMin = b.durationMin ?? (completed ? Math.max(0, Math.round((completed.getTime()-started.getTime())/60000)) : undefined);
    // L6 (server-side guard): for a completed session, persist ONLY sets the user
    // actually ticked off, and drop exercises with zero completed sets entirely —
    // unticked planned sets must never become "0 kg" history, analytics or PRs.
    const exercises = b.status === "completed" ? completedOnly(b.exercises || []) : (b.exercises || []);
    const s = await WorkoutSession.create({ ...b, exercises, startedAt: started, completedAt: completed, durationMin, userId: uid });
    // F4/Q4: PRs only on a NEW best — compare first, insert only when beaten. All PR types.
    // Only completed, non-warmup sets with real weight can set a PR.
    const prs:any[] = [];
    for (const ex of exercises) {
      const working = (ex.sets||[]).filter((x:any)=>x.isCompleted !== false && x.type!=="warmup" && x.weightKg>0);
      if (!working.length) continue;
      const bestWeight = Math.max(...working.map((x:any)=>x.weightKg));
      const bestEst = Math.max(...working.map((x:any)=>epley1RM(x.weightKg, x.reps)));
      const bestVolume = working.reduce((a:number,x:any)=>a+x.weightKg*x.reps,0);
      const existing:any[] = await PersonalRecord.find({ userId: uid, exerciseId: ex.exerciseId }).lean();
      const prev = (t:string) => Math.max(0, ...existing.filter(p=>p.type===t).map(p=>p.value||0));
      if (bestWeight > prev("max_weight")) { const set = working.find((x:any)=>x.weightKg===bestWeight)!; prs.push({ userId: uid, exerciseId: ex.exerciseId, type: "max_weight", value: bestWeight, weightKg: bestWeight, reps: set.reps, estimated1RM: epley1RM(set.weightKg,set.reps) }); }
      if (bestEst > prev("estimated_1rm")) { const set = working.reduce((a:any,x:any)=> epley1RM(x.weightKg,x.reps)>epley1RM(a.weightKg,a.reps)?x:a, working[0]); prs.push({ userId: uid, exerciseId: ex.exerciseId, type: "estimated_1rm", value: bestEst, weightKg: set.weightKg, reps: set.reps, estimated1RM: bestEst }); }
      if (bestVolume > prev("max_volume")) prs.push({ userId: uid, exerciseId: ex.exerciseId, type: "max_volume", value: bestVolume, weightKg: bestWeight, reps: 0, estimated1RM: bestEst });
      for (const set of working) { const key = set.weightKg; const sameWeight = existing.filter(p=>p.type==="max_reps_at_weight" && p.weightKg===key); const prevReps = Math.max(0, ...sameWeight.map(p=>p.reps||0));
        if (set.reps > prevReps && !prs.some(p=>p.type==="max_reps_at_weight" && p.weightKg===key)) prs.push({ userId: uid, exerciseId: ex.exerciseId, type: "max_reps_at_weight", value: set.reps, weightKg: key, reps: set.reps, estimated1RM: epley1RM(key,set.reps) }); }
    }
    if (prs.length) await PersonalRecord.insertMany(prs);
    // L12: return the ACTUAL number (and list) of PR documents just created, so the
    // finish message can never disagree with what Progress will list.
    return NextResponse.json({ session: s, newPRs: prs.length, newPRList: prs.map(p => ({ exerciseId: p.exerciseId, type: p.type, value: p.value, weightKg: p.weightKg, reps: p.reps })) }, { status: 201 });
  } catch(e:any){ return NextResponse.json({ error: e.message }, { status: 400 }); } }
