import { NextResponse } from "next/server"; import { connectDB } from "@/lib/mongodb"; import User from "@/models/User"; import { getCurrentUserId } from "@/lib/auth"; import { profileSchema } from "@/lib/validations";
export async function GET() { const id = await getCurrentUserId(); if (!id) return NextResponse.json({ user: null });
  await connectDB(); const user = await User.findById(id).lean(); return NextResponse.json({ user }); }
export async function PATCH(req: Request) { const id = await getCurrentUserId(); if (!id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  try { await connectDB(); const body = profileSchema.parse(await req.json());
    const user = await User.findByIdAndUpdate(id, body, { new: true }); return NextResponse.json({ user }); } catch(e:any){ return NextResponse.json({ error: e.message }, { status: 400 }); } }
