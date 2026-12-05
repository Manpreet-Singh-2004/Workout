"use client"; import { useEffect, useMemo, useState } from "react"; import Link from "next/link"; import { useRouter } from "next/navigation";
import { fmtWeight, fmtDurationMin, historySets, exercisesForGroup, groupsNeedingTraining, prevPerformanceFor, type Unit } from "@/lib/utils";
// Guided Start Workout flow, steps 2-4 (step 1 is the Dashboard button,
// step 5 is the existing live-workout page):
//   1. "Last time" — the most recent session, real sets only.
//   2. "What still needs training" — every muscle group, with the ones that
//      have no primary sets this week flagged. That definition is the
//      analytics endpoint's own (neglectedGroups); groupsNeedingTraining is
//      the same rule, used only if analytics has not loaded.
//   3. Pick a group -> its exercises (target OR major group, the exercises
//      API's own membership rule) with checkboxes and last performances.
// Confirming hands the picked ids to /workouts as ?pick=..., which builds
// the rows (3 sets each, prefilled from last time) and starts the clock.
export default function StartWorkout(){ const router = useRouter();
  const [me,setMe]=useState<any>(undefined);
  const [sessions,setSessions]=useState<any[]>([]);
  const [analytics,setAnalytics]=useState<any>(null);
  const [exercises,setExercises]=useState<any[]>([]);
  const [loaded,setLoaded]=useState(false);
  const [group,setGroup]=useState<string|null>(null);
  const [selected,setSelected]=useState<Set<string>>(new Set());
  const [filter,setFilter]=useState("");
  useEffect(()=>{ let alive=true;
    fetch("/api/auth/me").then(r=>r.json()).then(d=>{ if(alive) setMe(d.user||null); }).catch(()=>{ if(alive) setMe(null); });
    fetch("/api/sessions",{cache:"no-store"}).then(r=>r.json()).then(d=>{ if(alive) setSessions(d.sessions||[]); }).catch(()=>{});
    fetch("/api/analytics").then(r=>r.json()).then(d=>{ if(alive) setAnalytics(d); }).catch(()=>{});
    fetch("/api/exercises").then(r=>r.json()).then(d=>{ if(alive) setExercises(d.exercises||[]); }).catch(()=>{}).finally(()=>{ if(alive) setLoaded(true); });
    return ()=>{ alive=false; }; },[]);
  const unit:Unit = me?.preferredUnit||"kg";
  // /api/sessions returns newest first, so [0] is the last workout.
  const last = sessions[0] || null;
  const lastReal = useMemo(()=> last ? (last.exercises||[]).map((e:any)=>({ ...e, sets: historySets(e.sets) })).filter((e:any)=>e.sets.length) : [], [last]);
  const allGroups: string[] = analytics?.allGroups?.length ? analytics.allGroups : [...new Set(exercises.map((e:any)=>e.targetMuscleGroup).filter(Boolean))];
  const needing = useMemo(()=> new Set<string>(analytics?.neglectedGroups || groupsNeedingTraining(allGroups, analytics?.weeklyPrimary||{})), [analytics, allGroups]);
  // Needs-training groups first (in library order), then the rest.
  const orderedGroups = useMemo(()=> [...allGroups.filter(g=>needing.has(g)), ...allGroups.filter(g=>!needing.has(g))], [allGroups, needing]);
  const groupExercises = useMemo(()=> group ? exercisesForGroup(exercises, group) : [], [exercises, group]);
  const visibleExercises = useMemo(()=> filter.trim() ? groupExercises.filter((e:any)=>e.name.toLowerCase().includes(filter.trim().toLowerCase())) : groupExercises, [groupExercises, filter]);
  function pickGroup(g:string){ setGroup(g); setSelected(new Set()); setFilter(""); }
  function toggle(id:string){ setSelected(prev=>{ const next=new Set(prev); if(next.has(id)) next.delete(id); else next.add(id); return next; }); }
  function confirm(){ if(!group || !selected.size) return;
    router.push(`/workouts?pick=${[...selected].join(",")}&group=${encodeURIComponent(group)}`); }
  if(me===undefined) return <div className="rounded-2xl border border-zinc-800 bg-zinc-900 p-6 text-zinc-300">Loading…</div>;
  if(!me) return <div className="rounded-2xl border border-zinc-800 bg-zinc-900 p-6">Please <Link className="text-orange-400 underline" href="/login">login</Link> to start a workout.</div>;
  return <div className="space-y-6"><h1 className="text-3xl font-bold">Start a workout</h1>
  {!group ? <>
  <div className="rounded-2xl border border-zinc-800 bg-zinc-900 p-5"><h2 className="font-bold">Last time</h2>
  {last ? <><p className="mt-1 text-sm text-zinc-300">{last.title} · {new Date(last.startedAt).toLocaleDateString()}{last.durationMin!=null?` · ${fmtDurationMin(last.durationMin)}`:""}</p>
  <div className="mt-2 space-y-1">{lastReal.map((e:any,i:number)=><p key={i} className="text-sm text-zinc-300">{e.nameSnapshot}: {e.sets.map((s:any)=>`${fmtWeight(s.weightKg,unit)}×${s.reps}${s.rpe?` @ RPE ${s.rpe}`:""}`).join(" · ")}</p>)}
  {!lastReal.length&&<p className="text-sm text-zinc-400">No completed sets were saved in that session.</p>}</div></>
  : <p className="mt-1 text-sm text-zinc-400">{loaded ? "No workouts yet — pick any group below to start your first." : "Loading your history…"}</p>}</div>
  <div className="rounded-2xl border border-zinc-800 bg-zinc-900 p-5"><h2 className="font-bold">What do you want to train?</h2>
  <p className="mt-1 text-xs text-zinc-400">Groups with no primary sets this week are flagged first. Every group is selectable.</p>
  <div className="mt-3 space-y-2">{orderedGroups.map(g=>{ const need=needing.has(g); const sets=analytics?.weeklyPrimary?.[g]||0;
    return <button key={g} onClick={()=>pickGroup(g)} className="flex min-h-11 w-full items-center justify-between gap-3 rounded-xl bg-zinc-800 px-4 py-3 text-left">
    <span className="font-semibold">{g}</span>
    {need ? <span className="shrink-0 rounded bg-amber-600/20 px-2 py-0.5 text-xs font-semibold text-amber-400">Not trained this week</span>
         : <span className="shrink-0 text-xs text-zinc-400">{sets} primary sets this week</span>}</button>; })}
  {!orderedGroups.length&&<p className="text-sm text-zinc-400">{loaded ? "No muscle groups found — seed the exercise library first." : "Loading muscle groups…"}</p>}</div></div>
  </> : <>
  <div className="rounded-2xl border border-zinc-800 bg-zinc-900 p-5"><div className="flex flex-wrap items-center justify-between gap-2"><h2 className="font-bold">{group} exercises</h2>
  <button onClick={()=>{ setGroup(null); setSelected(new Set()); }} className="min-h-11 rounded bg-zinc-800 px-4 py-2 text-sm font-semibold text-zinc-200">← Choose a different group</button></div>
  <p className="mt-1 text-xs text-zinc-400">Tick the exercises you want. Weights are prefilled from your last session for each exercise where you have one; the rest start blank. You get 3 sets per exercise, and you can add or remove exercises on the next screen too.</p>
  <input className="mt-3 w-full rounded bg-zinc-800 p-3" placeholder="Filter exercises…" value={filter} onChange={e=>setFilter(e.target.value)}/>
  <div className="mt-2 flex gap-4 text-sm"><button className="min-h-11 text-orange-400" onClick={()=>setSelected(new Set(groupExercises.map((e:any)=>String(e._id))))}>Select all {group} exercises</button>
  <button className="min-h-11 text-zinc-300" onClick={()=>setSelected(new Set())}>Clear</button></div>
  <div className="mt-1 space-y-2">{visibleExercises.map((ex:any)=>{ const id=String(ex._id); const prev=prevPerformanceFor(sessions, id); const checked=selected.has(id);
    return <label key={id} className={`flex min-h-11 cursor-pointer items-start gap-3 rounded-xl px-3 py-3 ${checked?"bg-orange-600/15 ring-1 ring-orange-600/50":"bg-zinc-800/60"}`}>
    <input type="checkbox" className="mt-1 h-5 w-5 shrink-0 accent-orange-600" checked={checked} onChange={()=>toggle(id)}/>
    <span className="min-w-0"><span className="block font-semibold">{ex.name}</span>
    <span className="block text-xs text-zinc-400">{ex.majorTargetGroup}{ex.equipment?` · ${ex.equipment}`:""}</span>
    {prev ? <span className="block text-xs text-zinc-300">Last time: {(prev.sets||[]).filter((s:any)=>s.type!=="warmup").map((s:any)=>`${fmtWeight(s.weightKg,unit)}×${s.reps}`).join(" · ")}</span>
          : <span className="block text-xs text-zinc-500">No history yet — starts blank</span>}</span></label>; })}
  {!visibleExercises.length&&<p className="text-sm text-zinc-400">{loaded ? (filter ? "No exercises match that filter." : "No exercises in the library for this group yet.") : "Loading exercises…"}</p>}</div>
  <button onClick={confirm} disabled={!selected.size} className="mt-4 min-h-12 w-full rounded bg-orange-600 py-3 font-semibold text-white disabled:opacity-50">{selected.size ? `Start workout with ${selected.size} exercise${selected.size>1?"s":""}` : "Tick at least one exercise to start"}</button></div>
  </>}
  </div>; }
