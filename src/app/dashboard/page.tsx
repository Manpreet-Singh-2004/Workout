"use client"; import { useCallback, useEffect, useState } from "react"; import Link from "next/link"; import { fmtWeight, fmtDurationMin, localDateKey, localMonthKey, missedPlannedDates, type Unit } from "@/lib/utils";
const DAY_NAMES=["Sun","Mon","Tue","Wed","Thu","Fri","Sat"];
export default function Dashboard(){ const [me,setMe]=useState<any>(undefined); const [a,setA]=useState<any>(null); const [sessions,setSessions]=useState<any[]>([]); const [programs,setPrograms]=useState<any[]>([]);
  const load = useCallback(()=>{ fetch("/api/auth/me").then(r=>r.json()).then(d=>setMe(d.user||null)).catch(()=>setMe(null)); fetch("/api/analytics").then(r=>r.json()).then(setA); fetch("/api/sessions").then(r=>r.json()).then(d=>setSessions(d.sessions||[])); fetch("/api/programs").then(r=>r.json()).then(d=>setPrograms(d.programs||[])); },[]);
  useEffect(()=>{ load(); },[load]);
  // (d) simple staleness fix: re-fetch when the tab regains focus (e.g. after saving in Settings)
  useEffect(()=>{ const onFocus=()=>load(); window.addEventListener("focus", onFocus); document.addEventListener("visibilitychange", onFocus); return ()=>{ window.removeEventListener("focus", onFocus); document.removeEventListener("visibilitychange", onFocus); }; },[load]);
  // (b) while auth is unresolved show a loading state, NOT "login required"
  if(me===undefined) return <div className="rounded-2xl border border-zinc-800 bg-zinc-900 p-6 text-zinc-300">Loading your dashboard…</div>;
  if(!me) return <div className="rounded-2xl border border-zinc-800 bg-zinc-900 p-6">Please <Link className="text-orange-400 underline" href="/login">login</Link> to see your dashboard.</div>;
  const unit:Unit = me.preferredUnit||"kg";
  const now=new Date(); const y=now.getFullYear(), m=now.getMonth(); const daysInMonth=new Date(y,m+1,0).getDate(); const firstDow=(new Date(y,m,1).getDay()+6)%7;
  // L10: bucket session days by LOCAL date (browser timezone = the user's), never UTC.
  const dateSet=new Set(sessions.map((s:any)=>localDateKey(new Date(s.startedAt))));
  const byMonth: Record<string, number> = {}; for(const s of sessions){ const k=localMonthKey(new Date(s.startedAt)); byMonth[k]=(byMonth[k]||0)+1; }
  // L13a: heatmap data — every known group, zero-count ones included
  const heatGroups: string[] = a?.allGroups?.length ? a.allGroups : [...new Set([...Object.keys(a?.weeklyPrimary||{}), ...Object.keys(a?.weeklySecondary||{})])];
  const heatMax = Math.max(1, ...heatGroups.map(g=> (a?.weeklyPrimary?.[g]||0) + (a?.weeklySecondary?.[g]||0)));
  // L13b: missed planned workouts, computed locally via the shared helper:
  // counting starts at the LATER of (today - 28 days) and the program's
  // creation date — days before the program existed cannot be missed.
  const active = programs.find((p:any)=>p.isActive) || (a?.missed?.programName ? programs.find((p:any)=>p.name===a.missed.programName) : null);
  const missedDates: string[] = active?.schedule?.length ? missedPlannedDates(active.schedule, active.createdAt, dateSet) : [];
  // How many planned days have actually elapsed in the counting window? When
  // zero have, "0 missed" must not claim "every scheduled day had a workout".
  let plannedElapsed = 0;
  if(active?.schedule?.length){ const t0=new Date(); t0.setHours(0,0,0,0); const since0=new Date(t0); since0.setDate(since0.getDate()-28);
    const created0=active.createdAt? new Date(active.createdAt): since0; created0.setHours(0,0,0,0); const from0= created0>since0? created0: since0;
    for(let d=new Date(from0); d<t0; d.setDate(d.getDate()+1)){ if(active.schedule.includes(d.getDay())) plannedElapsed++; } }
  const trackingSince = active?.createdAt ? new Date(active.createdAt).toLocaleDateString() : null;
  return <div className="space-y-6"><h1 className="text-3xl font-bold">Hey, {me.name} 👋</h1>
  <Link href="/workouts/start" className="block rounded-2xl bg-orange-600 px-5 py-4 text-center text-lg font-bold text-white">▶ Start Workout</Link>
  <div className="grid gap-4 sm:grid-cols-4">{[{k:"Current weight",v:me.currentWeightKg?fmtWeight(me.currentWeightKg,unit):"—"},{k:"Goal",v:me.fitnessGoal?String(me.fitnessGoal).replaceAll("_"," "):"—",cap:true},{k:"Workouts (total)",v:a?.totalWorkouts??"—"},{k:"This week",v:a?`${a.thisWeekCount} · ${a.weeklyStreak} wk streak`:"—"}].map(({k,v,cap})=>/* R5c: no blanket `capitalize` — it turned "81.5 kg" into "81.5 Kg" */<div key={k} className="rounded-2xl border border-zinc-800 bg-zinc-900 p-4"><p className="text-xs text-zinc-400">{k}</p><p className={`mt-1 text-xl font-bold ${cap?"capitalize":""}`}>{v}</p></div>)}</div>
  <div className="rounded-2xl border border-zinc-800 bg-zinc-900 p-5"><h2 className="font-bold">Muscle-group sets — this week (from {a?new Date(a.weekStart).toLocaleDateString():""})</h2>
  <p className="text-xs text-zinc-400 mt-1">Primary sets count in full. Secondary-muscle sets are counted separately, never merged in.</p>
  <div className="mt-3 space-y-2">{a&&Object.entries(a.weeklyPrimary||{}).map(([g,n]:any)=><div key={g} className="flex items-center gap-3 text-sm"><span className="w-24">{g}</span><div className="h-3 flex-1 rounded bg-zinc-800"><div className="h-3 rounded bg-orange-500" style={{width: Math.min(100,(n as number)*8)+"%"}}/></div><span>{n} primary sets</span></div>)}
  {a&&Object.entries(a.weeklySecondary||{}).map(([g,n]:any)=><p key={g} className="text-xs text-zinc-300">{g}: {n} secondary sets</p>)}
  {a&&(!Object.keys(a.weeklyPrimary||{}).length)&&<p className="text-zinc-400 text-sm">No workouts this week yet.</p>}
  {a?.neglectedGroups?.length>0&&<p className="mt-2 text-sm text-amber-400">Not trained this week: {a.neglectedGroups.join(", ")}</p>}</div></div>
  <div className="rounded-2xl border border-zinc-800 bg-zinc-900 p-5"><h2 className="font-bold">Muscle-group heatmap — this week</h2>
  <p className="text-xs text-zinc-400 mt-1">Total sets (primary + secondary) per group. Stronger orange = more sets. Groups with zero sets are shown too.</p>
  <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">{heatGroups.map(g=>{ const total=(a?.weeklyPrimary?.[g]||0)+(a?.weeklySecondary?.[g]||0); const intensity= total===0? 0 : 0.25+0.75*(total/heatMax);
    return <div key={g} className="rounded-xl p-3 text-sm" style={{ backgroundColor: total===0? "#27272a" : `rgba(249,115,22,${intensity})`, color: total===0? "#d4d4d8" : "#fff7ed" }}><p className="font-semibold">{g}</p><p className="text-xs">{total} sets{a?.weeklyPrimary?.[g]?` (${a.weeklyPrimary[g]} primary)`:""}</p></div>; })}
  {!heatGroups.length&&<p className="text-sm text-zinc-400">Seed the exercise library to see muscle groups here.</p>}</div></div>
  {active&&<div className="rounded-2xl border border-zinc-800 bg-zinc-900 p-5"><h2 className="font-bold">Adherence — {active.name}</h2>
  <p className="mt-1 text-sm text-zinc-300">Planned days: {(active.schedule||[]).map((d:number)=>DAY_NAMES[d]).join(", ")||"—"} · <b className={missedDates.length?"text-amber-400":"text-emerald-400"}>{missedDates.length} missed</b> in the last 4 weeks{trackingSince?` · tracking since ${trackingSince} (this program's creation date — earlier days are never counted)`:""}</p>
  {missedDates.length>0?<p className="mt-1 text-xs text-zinc-400">Recent missed: {missedDates.slice(-6).map(ds=>new Date(ds+"T12:00:00").toLocaleDateString(undefined,{weekday:"short",month:"short",day:"numeric"})).join(" · ")}</p>:plannedElapsed>0?<p className="mt-1 text-xs text-zinc-400">No missed planned days — every scheduled day had a workout. 🎉</p>:<p className="mt-1 text-xs text-zinc-400">No planned days have passed yet since this program was created{trackingSince?` on ${trackingSince}`:""} — nothing could be missed yet. Planned days only start counting once they are in the past.</p>}</div>}
  <div className="grid gap-4 sm:grid-cols-2"><div className="rounded-2xl border border-zinc-800 bg-zinc-900 p-5"><h2 className="font-bold mb-3">Calendar — {now.toLocaleString(undefined,{month:"long",year:"numeric"})}</h2>
    <div className="grid grid-cols-7 gap-1 text-center text-xs">{["M","T","W","T","F","S","S"].map((d,i)=><span key={i} className="text-zinc-400">{d}</span>)}{Array.from({length:firstDow}).map((_,i)=><span key={"b"+i}/>)}
    {Array.from({length:daysInMonth}).map((_,i)=>{ const ds=`${y}-${String(m+1).padStart(2,"0")}-${String(i+1).padStart(2,"0")}`; const hit=dateSet.has(ds); return <span key={i} className={`rounded py-1.5 ${hit?"bg-orange-600 font-bold text-white":"bg-zinc-800/50 text-zinc-300"}`}>{i+1}</span>; })}</div>
    <p className="mt-2 text-xs text-zinc-400">Orange = workout day (your local date). Monthly totals: {Object.entries(byMonth).slice(-3).map(([k,v]:any)=>`${k}: ${v}`).join(" · ")||"—"}</p></div>
  <div className="rounded-2xl border border-zinc-800 bg-zinc-900 p-5"><h2 className="font-bold">Recent workouts</h2>{sessions.slice(0,5).map((s:any)=><div key={s._id} className="flex flex-col gap-0.5 border-b border-zinc-800 py-2 text-sm sm:flex-row sm:items-baseline sm:justify-between sm:gap-3"><span className="min-w-0 break-words">{s.title}</span><span className="shrink-0 whitespace-nowrap text-zinc-400">{new Date(s.startedAt).toLocaleDateString()} · {s.exercises?.length||0} exercises{s.durationMin!=null?` · ${fmtDurationMin(s.durationMin)}`:""}</span></div>)}{!sessions.length&&<p className="text-sm text-zinc-400 mt-2">None yet — <Link href="/workouts" className="text-orange-400">start one</Link></p>}</div></div>
  </div>; }
