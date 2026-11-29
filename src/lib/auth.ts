import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { cookies } from "next/headers";
const SECRET = process.env.JWT_SECRET || "dev-secret-change-me";
export async function hashPassword(p: string) { return bcrypt.hash(p, 10); }
export async function comparePassword(p: string, h: string) { return bcrypt.compare(p, h); }
export function signToken(userId: string) { return jwt.sign({ userId }, SECRET, { expiresIn: "7d" }); }
export async function setAuthCookie(userId: string) {
  const store = await cookies();
  store.set("token", signToken(userId), { httpOnly: true, sameSite: "lax", path: "/", maxAge: 60*60*24*7 });
}
export async function clearAuthCookie() { const s = await cookies(); s.delete("token"); }
export async function getCurrentUserId(): Promise<string | null> {
  const s = await cookies(); const t = s.get("token")?.value; if (!t) return null;
  try { const d = jwt.verify(t, SECRET) as any; return d.userId; } catch { return null; }
}
