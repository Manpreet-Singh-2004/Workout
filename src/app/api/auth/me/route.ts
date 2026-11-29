import { NextResponse } from "next/server"; import { connectDB } from "@/lib/mongodb"; import User from "@/models/User"; import { getCurrentUserId } from "@/lib/auth";
export async function GET() { const id = await getCurrentUserId(); if (!id) return NextResponse.json({ user: null });
  await connectDB(); const user = await User.findById(id).lean(); return NextResponse.json({ user }); }
export async function PATCH(req: Request) { const id = await getCurrentUserId(); if (!id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  await connectDB(); const body = await req.json(); delete body.password; delete body.email;
  const user = await User.findByIdAndUpdate(id, body, { new: true }); return NextResponse.json({ user }); }
