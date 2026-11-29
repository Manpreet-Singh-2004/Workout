"use client"; import { useEffect, useState } from "react"; import Link from "next/link"; import { fmtWeight, type Unit } from "@/lib/utils";
export default function Dashboard(){ const [me,setMe]=useState<any>(null); const [a,setA]=useState<any>(null); const [sessions,setSessions]=useState<any[]>([]);
  useEffect(()=>{ fetch("/api/auth/me").then(r=>r.json()).then(d=>setMe(d.user)); fetch("/api/analytics").then(r=>r.json()).then(setA); fetch("/api/sessions").then(r=>r.json()).then(d=>setSessions(d.sessions||[])); },[]);
  if(!me) return <div className="rounded-2xl border border-zinc-800 bg-zinc-900 p-6">Please <Link className="text-orange-400 underline" href="/login">login</Link> to see your dashboard.</div>;
  const unit:Unit = me.preferredUnit||"kg";
  const now=new Date(); const y=now.getFullYear(), m=now.getMonth(); const daysInMonth=new Date(y,m+1,0).getDate(); const firstDow=(new Date(y,m,1).getDay()+6)%7;
  const dateSet=new Set(a?.workoutDates||[]);
  return <div className="space-y-6"><h1 className="text-3xl font-bold">Hey, {me.name} 👋</h1>
  <div className="grid gap-4 sm:grid-cols-4">{[["Current weight", me.currentWeightKg?fmtWeight(me.currentWeightKg,unit):"—"],["Goal", me.fitnessGoal],["Workouts (total)", a?.totalWorkouts??"—"],["This week", a?`${a.thisWeekCount} · ${a.weeklyStreak} wk streak`:"—"]].map(([k,v])=><div key={k as string} className="rounded-2xl border border-zinc-800 bg-zinc-900 p-4"><p className="text-xs text-zinc-500">{k}</p><p className="mt-1 text-xl font-bold capitalize">{v}</p></div>)}</div>
  <div className="rounded-2xl border border-zinc-800 bg-zinc-900 p-5"><h2 className="font-bold">Muscle-group sets — this week (from {a?new Date(a.weekStart).toLocaleDateString():""})</h2>
  <p className="text-xs text-zinc-500 mt-1">Primary sets count in full. Secondary-muscle sets are counted separately, never merged in.</p>
  <div className="mt-3 space-y-2">{a&&Object.entries(a.weeklyPrimary||{}).map(([g,n]:any)=><div key={g} className="flex items-center gap-3 text-sm"><span className="w-24">{g}</span><div className="h-3 flex-1 rounded bg-zinc-800"><div className="h-3 rounded bg-orange-500" style={{width: Math.min(100,(n as number)*8)+"%"}}/></div><span>{n} primary sets</span></div>)}
  {a&&Object.entries(a.weeklySecondary||{}).map(([g,n]:any)=><p key={g} className="text-xs text-zinc-400">{g}: {n} secondary sets</p>)}
  {a&&(!Object.keys(a.weeklyPrimary||{}).length)&&<p className="text-zinc-500 text-sm">No workouts this week yet.</p>}
  {a?.neglectedGroups?.length>0&&<p className="mt-2 text-sm text-amber-400">Not trained this week: {a.neglectedGroups.join(", ")}</p>}</div></div>
  <div className="grid gap-4 sm:grid-cols-2"><div className="rounded-2xl border border-zinc-800 bg-zinc-900 p-5"><h2 className="font-bold mb-3">Calendar — {now.toLocaleString(undefined,{month:"long",year:"numeric"})}</h2>
    <div className="grid grid-cols-7 gap-1 text-center text-xs">{["M","T","W","T","F","S","S"].map((d,i)=><span key={i} className="text-zinc-500">{d}</span>)}{Array.from({length:firstDow}).map((_,i)=><span key={"b"+i}/>)}
    {Array.from({length:daysInMonth}).map((_,i)=>{ const ds=`${y}-${String(m+1).padStart(2,"0")}-${String(i+1).padStart(2,"0")}`; const hit=dateSet.has(ds); return <span key={i} className={`rounded py-1.5 ${hit?"bg-orange-600 font-bold text-white":"bg-zinc-800/50 text-zinc-400"}`}>{i+1}</span>; })}</div>
    <p className="mt-2 text-xs text-zinc-500">Orange = workout day. Monthly totals: {a&&Object.entries(a.byMonth||{}).slice(-3).map(([k,v]:any)=>`${k}: ${v}`).join(" · ")}</p></div>
  <div className="rounded-2xl border border-zinc-800 bg-zinc-900 p-5"><h2 className="font-bold">Recent workouts</h2>{sessions.slice(0,5).map((s:any)=><div key={s._id} className="border-b border-zinc-800 py-2 text-sm flex justify-between"><span>{s.title}</span><span className="text-zinc-500">{new Date(s.startedAt).toLocaleDateString()} · {s.exercises?.length||0} exercises{s.durationMin!=null?` · ${s.durationMin}m`:""}</span></div>)}{!sessions.length&&<p className="text-sm text-zinc-500 mt-2">None yet — <Link href="/workouts" className="text-orange-400">start one</Link></p>}</div></div>
  </div>; }
