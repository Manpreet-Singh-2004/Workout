"use client";
import Link from "next/link"; import { useEffect, useState } from "react"; import { Dumbbell } from "lucide-react";
export default function Nav(){ const [user,setUser]=useState<any>(null);
  useEffect(()=>{ fetch("/api/auth/me").then(r=>r.json()).then(d=>setUser(d.user)); },[]);
  async function logout(){ await fetch("/api/auth/logout",{method:"POST"}); location.href="/"; }
  return <header className="sticky top-0 z-40 border-b border-zinc-800 bg-zinc-950/90 backdrop-blur"><div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
    <Link href="/" className="flex items-center gap-2 font-bold text-lg"><Dumbbell className="text-orange-500"/> ForgeTrack</Link>
    <nav className="flex items-center gap-3 text-sm text-zinc-300 overflow-x-auto">
      <Link href="/dashboard">Dashboard</Link><Link href="/exercises">Exercises</Link><Link href="/programs">Programs</Link><Link href="/workouts">Workouts</Link><Link href="/templates">Templates</Link><Link href="/progress">Progress</Link><Link href="/settings">Settings</Link>
      {user ? <><span className="hidden sm:inline text-zinc-500">{user.name}</span><button onClick={logout} className="rounded bg-zinc-800 px-3 py-1.5">Logout</button></> : <><Link href="/login" className="rounded bg-zinc-800 px-3 py-1.5">Login</Link><Link href="/register" className="rounded bg-orange-600 px-3 py-1.5 text-white">Sign up</Link></>}
    </nav></div></header>; }
