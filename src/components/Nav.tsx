"use client";
import Link from "next/link"; import { useEffect, useState } from "react"; import { Dumbbell } from "lucide-react";
export default function Nav(){ const [user,setUser]=useState<any>(undefined);
  useEffect(()=>{ fetch("/api/auth/me").then(r=>r.json()).then(d=>setUser(d.user||null)).catch(()=>setUser(null)); },[]);
  async function logout(){ await fetch("/api/auth/logout",{method:"POST"}); location.href="/"; }
  // (e) responsive: header wraps, nav scrolls horizontally within itself with
  // no-wrap links, so nothing is ever cut off at ~500px.
  return <header className="sticky top-0 z-40 border-b border-zinc-800 bg-zinc-950/90 backdrop-blur"><div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-3 gap-y-2 px-4 py-3">
    <Link href="/" className="flex shrink-0 items-center gap-2 font-bold text-lg"><Dumbbell className="text-orange-500"/> ForgeTrack</Link>
    <nav className="flex min-w-0 flex-1 items-center gap-3 overflow-x-auto whitespace-nowrap text-sm text-zinc-200 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:justify-end">
      <Link href="/dashboard">Dashboard</Link><Link href="/exercises">Exercises</Link><Link href="/programs">Programs</Link><Link href="/workouts">Workouts</Link><Link href="/templates">Templates</Link><Link href="/progress">Progress</Link><Link href="/settings">Settings</Link>
      {user===undefined ? <span className="text-zinc-500">…</span> : user ? <><span className="hidden text-zinc-400 md:inline">{user.name}</span><button onClick={logout} className="rounded bg-zinc-800 px-3 py-1.5">Logout</button></> : <><Link href="/login" className="rounded bg-zinc-800 px-3 py-1.5">Login</Link><Link href="/register" className="rounded bg-orange-600 px-3 py-1.5 text-white">Sign up</Link></>}
    </nav></div></header>; }
