import { NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import User from "@/models/User";
import { hashPassword, setAuthCookie } from "@/lib/auth";
import { registerSchema } from "@/lib/validations";
export async function POST(req: Request) {
  try {
    const body = registerSchema.parse(await req.json());
    await connectDB();
    if (await User.findOne({ email: body.email })) return NextResponse.json({ error: "Email already registered" }, { status: 409 });
    const user = await User.create({ ...body, password: await hashPassword(body.password) });
    await setAuthCookie(user._id.toString());
    return NextResponse.json({ id: user._id, name: user.name, email: user.email }, { status: 201 });
  } catch (e:any) { return NextResponse.json({ error: e.message }, { status: 400 }); }
}
