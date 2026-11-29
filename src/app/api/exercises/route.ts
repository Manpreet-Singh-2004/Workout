import { NextResponse } from "next/server"; import { connectDB } from "@/lib/mongodb"; import Exercise from "@/models/Exercise"; import { getCurrentUserId } from "@/lib/auth"; import { exerciseSchema } from "@/lib/validations";
export async function GET(req: Request) { await connectDB(); const { searchParams } = new URL(req.url);
  const q:any = {}; const group = searchParams.get("group"); const search = searchParams.get("search");
  if (group) q.$or = [{ targetMuscleGroup: group }, { majorTargetGroup: group }];
  if (search) q.name = { $regex: search, $options: "i" };
  return NextResponse.json({ exercises: await Exercise.find(q).sort({ name: 1 }).lean() }); }
export async function POST(req: Request) { const uid = await getCurrentUserId(); if (!uid) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  try { await connectDB(); const body = exerciseSchema.parse(await req.json());
    const ex = await Exercise.create({ ...body, isCustom: true, createdBy: uid }); return NextResponse.json({ exercise: ex }, { status: 201 });
  } catch(e:any){ return NextResponse.json({ error: e.message }, { status: 400 }); } }
