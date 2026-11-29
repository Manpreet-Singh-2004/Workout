import { NextResponse } from "next/server"; import { connectDB } from "@/lib/mongodb"; import WorkoutSession from "@/models/WorkoutSession"; import PersonalRecord from "@/models/PersonalRecord"; import { getCurrentUserId } from "@/lib/auth"; import { epley1RM } from "@/lib/utils";
export async function GET() { const uid = await getCurrentUserId(); if(!uid) return NextResponse.json({error:"Unauthorized"},{status:401}); await connectDB(); return NextResponse.json({ sessions: await WorkoutSession.find({ userId: uid }).sort({ startedAt: -1 }).limit(100) }); }
export async function POST(req: Request) { const uid = await getCurrentUserId(); if(!uid) return NextResponse.json({error:"Unauthorized"},{status:401}); await connectDB(); const b = await req.json();
  const s = await WorkoutSession.create({ ...b, userId: uid });
  // Auto-detect PRs: max weight + estimated 1RM per exercise
  const prs:any[] = [];
  for (const ex of (b.exercises||[])) { for (const set of (ex.sets||[])) { if(set.type==="warmup"||!set.weightKg) continue; const est = epley1RM(set.weightKg, set.reps);
    prs.push({ userId: uid, exerciseId: ex.exerciseId, type: "estimated_1rm", value: est, weightKg: set.weightKg, reps: set.reps, estimated1RM: est }); } }
  if (prs.length) await PersonalRecord.insertMany(prs);
  return NextResponse.json({ session: s }, { status: 201 }); }
