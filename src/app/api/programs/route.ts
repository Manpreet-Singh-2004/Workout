import { NextResponse } from "next/server"; import { connectDB } from "@/lib/mongodb"; import Program from "@/models/Program"; import { getCurrentUserId } from "@/lib/auth"; import { programSchema } from "@/lib/validations";
export async function GET() { const uid = await getCurrentUserId(); if(!uid) return NextResponse.json({error:"Unauthorized"},{status:401}); await connectDB(); return NextResponse.json({ programs: await Program.find({ userId: uid }).sort({ createdAt: -1 }) }); }
export async function POST(req: Request) { const uid = await getCurrentUserId(); if(!uid) return NextResponse.json({error:"Unauthorized"},{status:401});
  try { await connectDB(); const b = programSchema.parse(await req.json()); if (b.isActive) await Program.updateMany({ userId: uid }, { isActive: false });
    const p = await Program.create({ ...b, userId: uid }); return NextResponse.json({ program: p }, { status: 201 }); } catch(e:any){ return NextResponse.json({ error: e.message }, { status: 400 }); } }
