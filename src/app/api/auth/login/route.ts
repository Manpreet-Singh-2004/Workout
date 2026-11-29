import { NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import User from "@/models/User";
import { comparePassword, setAuthCookie } from "@/lib/auth";
import { loginSchema } from "@/lib/validations";
export async function POST(req: Request) {
  try {
    const body = loginSchema.parse(await req.json());
    await connectDB();
    const user = await User.findOne({ email: body.email }).select("+password");
    if (!user || !(await comparePassword(body.password, user.password))) return NextResponse.json({ error: "Invalid email or password" }, { status: 401 });
    await setAuthCookie(user._id.toString());
    return NextResponse.json({ id: user._id, name: user.name, email: user.email });
  } catch (e:any) { return NextResponse.json({ error: e.message }, { status: 400 }); }
}
