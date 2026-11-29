"use client";
import Link from "next/link"; import { useEffect, useState } from "react"; import { usePathname } from "next/navigation"; import { Dumbbell, Menu, X } from "lucide-react";
import { WORKOUT_DRAFT_KEY } from "@/lib/utils";
const LINKS = [["/dashboard","Dashboard"],["/exercises","Exercises"],["/programs","Programs"],["/workouts","Workouts"],["/templates","Templates"],["/progress","Progress"],["/settings","Settings"]] as const;
export default function Nav(){ const [user,setUser]=useState<any>(undefined); const [open,setOpen]=useState(false);
  useEffect(()=>{ fetch("/api/auth/me").then(r=>r.json()).then(d=>setUser(d.user||null)).catch(()=>setUser(null)); },[]);
  // App shell: <main id="app-scroll"> is the scroll container now and the
  // window itself never scrolls, so Next's window scroll-to-top on route
  // changes would leave the previous page's scroll position in place.
  // Reset the real scroll container on every pathname change instead.
  const pathname = usePathname();
  useEffect(()=>{ document.getElementById("app-scroll")?.scrollTo(0, 0); },[pathname]);
  async function logout(){ // C1: signing out clears any in-progress workout draft on this device, so the next person who signs in here never inherits it
    try { for(let i=localStorage.length-1;i>=0;i--){ const k=localStorage.key(i); if(k && k.startsWith(WORKOUT_DRAFT_KEY)) localStorage.removeItem(k); } } catch {}
    await fetch("/api/auth/logout",{method:"POST"}); location.href="/"; }
  const authBits = user===undefined ? <span className="text-zinc-500">…</span> : user ? <><span className="text-zinc-400">{user.name}</span><button onClick={logout} className="rounded bg-zinc-800 px-3 py-1.5">Logout</button></> : <><Link href="/login" onClick={()=>setOpen(false)} className="rounded bg-zinc-800 px-3 py-1.5">Login</Link><Link href="/register" onClick={()=>setOpen(false)} className="rounded bg-orange-600 px-3 py-1.5 text-white">Sign up</Link></>;
  // M1: on phones the full link row overflowed the header and half the app was
  // unreachable (no hamburger). Now: one slim header row with a menu button on
  // small screens; the links open in a full-width panel under the header and
  // close on tap. Desktop keeps the inline row.
  // Re-test #7: the header is deliberately NOT sticky any more. It is a plain
  // flex child of the 100dvh app shell (layout.tsx) and <main> below it is
  // the only scroll container, so page content can never slide under it —
  // the old sticky header sat inside the document scrollport and covered
  // whatever scrolled beneath it, which no scroll-padding could fix.
  return <header className="flex-none border-b border-zinc-800 bg-zinc-950">
    <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-3">
      <Link href="/" className="flex shrink-0 items-center gap-2 font-bold text-lg"><Dumbbell className="text-orange-500"/> ForgeTrack</Link>
      <nav className="ml-auto hidden items-center gap-3 whitespace-nowrap text-sm text-zinc-200 md:flex">
        {LINKS.map(([href,label])=><Link key={href} href={href}>{label}</Link>)}
        {authBits}
      </nav>
      <button type="button" onClick={()=>setOpen(!open)} aria-expanded={open} aria-label={open?"Close menu":"Open menu"} className="ml-auto flex min-h-11 min-w-11 items-center justify-center rounded bg-zinc-800 text-zinc-100 md:hidden">{open?<X/>:<Menu/>}</button>
    </div>
    {open&&<nav className="border-t border-zinc-800 px-4 py-2 md:hidden"><div className="mx-auto flex max-w-6xl flex-col text-sm text-zinc-200">
      {LINKS.map(([href,label])=><Link key={href} href={href} onClick={()=>setOpen(false)} className="border-b border-zinc-800/60 py-3 last:border-0">{label}</Link>)}
      <div className="flex items-center gap-3 py-3">{authBits}</div>
    </div></nav>}
  </header>; }
