"use client"; import { useEffect, useMemo, useRef, useState } from "react"; import { useSearchParams } from "next/navigation"; import { Suspense } from "react";
import { kgToUnit, unitToKg, fmtWeight, fmtDurationMin, fmtElapsed, suggestNextWeight, historySets, plateCalc, warmupSets, PLATES_KG, PLATES_LBS, type Unit } from "@/lib/utils";
type SetRow={weight:number;reps:number;type:string;rpe:string;restSeconds:number;done:boolean};
type ExRow={exerciseId:string;nameSnapshot:string;targetRepMax:number;supersetGroup?:string;sets:SetRow[]};
type RestState={endsAt:number;totalSec:number;label:string}|null;
function Inner(){ const sp = useSearchParams();
  const [history,setHistory]=useState<any[]>([]); const [exercises,setExercises]=useState<any[]>([]); const [templates,setTemplates]=useState<any[]>([]); const [programs,setPrograms]=useState<any[]>([]);
  const [unit,setUnit]=useState<Unit>("kg"); const [unitLoaded,setUnitLoaded]=useState(false); const [title,setTitle]=useState("Workout"); const [rows,setRows]=useState<ExRow[]>([]);
  const [templateId,setTemplateId]=useState(""); const [programId,setProgramId]=useState("");
  const [startedAt,setStartedAt]=useState<string|null>(null); const [msg,setMsg]=useState(""); const [saving,setSaving]=useState(false);
  // (b) auth/loading state so we never flash a false "login required"
  const [authState,setAuthState]=useState<"loading"|"in"|"out">("loading");
  // L7: live elapsed timer (seconds since startedAt, ticking every second)
  const [elapsed,setElapsed]=useState(0);
  // L7: rest timer as a real countdown state with dismiss
  const [rest,setRest]=useState<RestState>(null); const [restLeft,setRestLeft]=useState(0);
  const appliedTemplateRef = useRef<string>("");
  const [histLoaded,setHistLoaded]=useState(false); // R3: history loading state
  const [pendingTemplate,setPendingTemplate]=useState(""); // N4: template picked before the unit finished loading
  function load(){ fetch("/api/sessions").then(r=>r.json()).then(d=>setHistory(d.sessions||[])).catch(()=>{}).finally(()=>setHistLoaded(true)); fetch("/api/exercises").then(r=>r.json()).then(d=>setExercises(d.exercises||[]));
    fetch("/api/templates").then(r=>r.json()).then(d=>setTemplates(d.templates||[])); fetch("/api/programs").then(r=>r.json()).then(d=>setPrograms(d.programs||[]));
    fetch("/api/auth/me").then(r=>r.json()).then(d=>{ if(d.user?.preferredUnit) setUnit(d.user.preferredUnit); setUnitLoaded(true); setAuthState(d.user?"in":"out"); }).catch(()=>{ setUnitLoaded(true); setAuthState("out"); }); }
  useEffect(load,[]);
  // Elapsed timer: tick every second while a workout is in progress
  useEffect(()=>{ if(!startedAt){ setElapsed(0); return; } const update=()=>setElapsed(Math.max(0,Math.floor((Date.now()-new Date(startedAt).getTime())/1000))); update(); const iv=setInterval(update,1000); return ()=>clearInterval(iv); },[startedAt]);
  // Rest countdown: tick every 250ms from endsAt so it lands on 0 cleanly
  useEffect(()=>{ if(!rest){ setRestLeft(0); return; } const update=()=>{ const left=Math.max(0,Math.ceil((rest.endsAt-Date.now())/1000)); setRestLeft(left); if(left<=0) setRest(null); }; update(); const iv=setInterval(update,250); return ()=>clearInterval(iv); },[rest]);
  useEffect(()=>{ const t=sp.get("template"); if(t && templates.length && unitLoaded && appliedTemplateRef.current!==t){ appliedTemplateRef.current=t; applyTemplate(t); } },[templates,unitLoaded]);
  // N4: a template picked from the dropdown before the preferred unit loaded is
  // applied only once the unit is known, so prefills are never converted twice.
  useEffect(()=>{ if(unitLoaded && pendingTemplate && templates.length){ const id=pendingTemplate; setPendingTemplate(""); applyTemplate(id); } },[unitLoaded,pendingTemplate,templates]);
  // R1: previous performance = the most recent session whose entry for this
  // exercise contains REAL sets (completed, weight > 0). Pre-L6-fix sessions
  // full of invented 0 kg sets are skipped, so they can no longer poison
  // "Last time", prefill or suggestions.
  function prevFor(exerciseId:string){ for(const s of history){ const ex=(s.exercises||[]).find((e:any)=>e.exerciseId===exerciseId); if(!ex) continue; const real=historySets(ex.sets); if(real.length) return { ...ex, sets: real }; } return null; }
  // L8: prefill uses the SUGGESTED weight when a suggestion applies, not the raw last weight.
  function prefillFor(exerciseId:string, targetRepMax:number){ const prev=prevFor(exerciseId); if(!prev) return null;
    const working=(prev.sets||[]).filter((s:any)=>s.type!=="warmup");
    if(!working.length) return null; const lastSet=working[working.length-1];
    const sugg=suggestNextWeight(working.map((s:any)=>({weightKg:s.weightKg,reps:s.reps})), targetRepMax);
    return { weightKg: sugg? sugg.weightKg : lastSet.weightKg, reps: lastSet?.reps||0, suggestion: sugg }; }
  function applyTemplate(id:string){ if(!unitLoaded){ setPendingTemplate(id); setTemplateId(id); return; } const t=templates.find((x:any)=>x._id===id); if(!t) return; setTemplateId(id); setProgramId(t.programId); setTitle(t.name);
    setRows((t.exercises||[]).map((e:any)=>{ const pf=prefillFor(e.exerciseId, e.targetRepMax||12);
      return { exerciseId:e.exerciseId, nameSnapshot:e.nameSnapshot, targetRepMax:e.targetRepMax||12, supersetGroup:e.supersetGroup||undefined,
        sets: Array.from({length:e.targetSets||3},()=>({ weight: pf? kgToUnit(pf.weightKg, unit):0, reps: pf?.reps||e.targetRepMin||8, type:"working", rpe:"", restSeconds:e.restSeconds||90, done:false })) }; })); }
  function addExercise(id:string){ const ex=exercises.find(e=>e._id===id); if(!ex) return; const pf=prefillFor(id, 12);
    setRows([...rows,{exerciseId:id,nameSnapshot:ex.name,targetRepMax:12,sets:[{weight:pf?kgToUnit(pf.weightKg,unit):0,reps:pf?.reps||10,type:"working",rpe:"",restSeconds:90,done:false}]}]); }
  // L7: ticking a set done starts the rest countdown for that set's restSeconds
  function toggleDone(ri:number, si:number){ setRows(prev=>{ const c=prev.map(r=>({...r,sets:r.sets.map(s=>({...s}))})); const s=c[ri].sets[si]; s.done=!s.done;
      if(s.done){ const sec=s.restSeconds||90; setRest({ endsAt: Date.now()+sec*1000, totalSec: sec, label: `${c[ri].nameSnapshot} — set ${si+1} done` }); } else setRest(null); return c; }); }
  function updateSet(ri:number, si:number, patch:Partial<SetRow>){ setRows(prev=>prev.map((r,i)=> i!==ri? r : ({...r, sets: r.sets.map((s,j)=> j!==si? s : ({...s, ...patch})) }))); }
  function start(){ setStartedAt(new Date().toISOString()); setMsg("Workout started — log sets and tick ✓ when a set is done; that starts your rest timer."); }
  async function finish(){ if(saving) return;
    // L6: ONLY ticked sets are saved. Exercises with zero ticked sets are dropped
    // entirely, and each kept set persists its real done state.
    const keptRows = rows.map(x=>({ ...x, sets: x.sets.filter(s=>s.done) })).filter(x=>x.sets.length>0);
    if(!keptRows.length){ setMsg("Tick at least one set as done (✓) before finishing — unticked sets are not saved."); return; }
    setSaving(true);
    const start = startedAt ? new Date(startedAt) : new Date(); const end = new Date(); const durationMin = Math.max(0, Math.round((end.getTime()-start.getTime())/60000));
    const body={ title, programId: programId||undefined, templateId: templateId||undefined, startedAt: start.toISOString(), completedAt: end.toISOString(), durationMin, status:"completed",
      exercises: keptRows.map((x,i)=>({ exerciseId:x.exerciseId, nameSnapshot:x.nameSnapshot, order:i, sets:x.sets.map((s,j)=>({ setNumber:j+1, weightKg: unitToKg(s.weight||0, unit), reps:s.reps||0, type:s.type, rpe:s.rpe?Number(s.rpe):undefined, restSeconds:s.restSeconds, isCompleted:true })) })) };
    try { const r=await fetch("/api/sessions",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)}); const d=await r.json();
      // L12: the PR count shown is the server's actual created count (d.newPRs).
      if(r.ok){ setMsg(`Workout saved (${fmtDurationMin(durationMin)})${d.newPRs?` — ${d.newPRs} new PR record${d.newPRs>1?"s":""} across all metrics!`:""}`); setRows([]); setStartedAt(null); setTemplateId(""); setRest(null); appliedTemplateRef.current=""; load(); }
      else setMsg(d.error||"Login required to save workouts."); } finally { setSaving(false); } }
  const suggestionFor = useMemo(()=> (row:ExRow)=>{ const prev=prevFor(row.exerciseId); if(!prev) return null; const working=(prev.sets||[]).filter((s:any)=>s.type!=="warmup"); if(!working.length) return null; return suggestNextWeight(working.map((s:any)=>({weightKg:s.weightKg,reps:s.reps})), row.targetRepMax); },[history]);
  // Calculators (plate loading + warm-up ramp), computed in the user's unit.
  const [calcTarget,setCalcTarget]=useState(""); const [calcBar,setCalcBar]=useState(""); const [calcWork,setCalcWork]=useState("");
  const barDefault = unit==="kg"? 20 : 45;
  const plates = plateCalc(Number(calcTarget)||0, Number(calcBar)||barDefault, unit==="kg"?PLATES_KG:PLATES_LBS);
  const warm = warmupSets(Number(calcWork)||0, unit==="kg"?2.5:5);
  return <div className="space-y-6"><h1 className="text-3xl font-bold">Workouts</h1>
  {authState==="loading"&&<p className="rounded-2xl border border-zinc-800 bg-zinc-900 p-4 text-sm text-zinc-300">Loading your workout…</p>}
  {authState==="out"&&<p className="rounded-2xl border border-zinc-800 bg-zinc-900 p-4 text-sm text-zinc-300">You are not logged in — you can plan a workout here, but saving requires login.</p>}
  <div className="rounded-2xl border border-zinc-800 bg-zinc-900 p-5 space-y-4"><h2 className="font-bold">Live workout</h2>
  <div className="grid gap-3 sm:grid-cols-2"><select className="rounded bg-zinc-800 p-3" value={templateId} onChange={e=>applyTemplate(e.target.value)}><option value="">Start from a template (recommended)…</option>{templates.map((t:any)=><option key={t._id} value={t._id}>{t.name} — {programs.find((p:any)=>p._id===t.programId)?.name||"Program"}</option>)}</select>
  <select className="rounded bg-zinc-800 p-3" defaultValue="" onChange={e=>addExercise(e.target.value)}><option value="" disabled>+ Add exercise (blank workout)</option>{exercises.map((e:any)=><option key={e._id} value={e._id}>{e.name} — {e.majorTargetGroup}</option>)}</select></div>
  {pendingTemplate&&<p className="text-xs text-amber-400">Loading your unit preference before applying the template, so prefilled weights convert correctly…</p>}
  <input className="w-full rounded bg-zinc-800 p-3" value={title} onChange={e=>setTitle(e.target.value)}/>
  <div className="flex flex-wrap items-center gap-3">{!startedAt ? <button onClick={start} className="rounded bg-emerald-600 px-5 py-2.5 font-semibold text-white">▶ Start workout</button> : <span className="text-sm text-emerald-400">In progress — elapsed <span className="font-mono font-bold text-emerald-300">{fmtElapsed(elapsed)}</span> <span className="text-zinc-400">(since {new Date(startedAt).toLocaleTimeString()})</span></span>}</div>
  {rest&&<div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-orange-600 px-4 py-3 text-white" role="timer" aria-live="polite"><span className="font-semibold">⏱ Rest: <span className="font-mono text-xl font-bold">{fmtElapsed(restLeft)}</span> <span className="text-sm text-orange-100">— {rest.label}. Next set when it hits 0.</span></span><span className="flex gap-2"><button onClick={()=>setRest(r=>r?{...r,endsAt:r.endsAt+30000,totalSec:r.totalSec+30}:r)} className="rounded bg-black/30 px-3 py-1.5 text-sm font-semibold">+30s</button><button onClick={()=>setRest(null)} className="rounded bg-black/30 px-3 py-1.5 text-sm font-semibold">Skip rest ✕</button></span></div>}
  {rows.map((row,ri)=>{ const prev=prevFor(row.exerciseId); const sugg=suggestionFor(row);
    return <div key={ri} className={`rounded-xl bg-zinc-800/60 p-3 ${row.supersetGroup?"border-l-4 border-sky-500":""}`}><div className="flex flex-wrap items-baseline justify-between gap-2"><p className="font-semibold">{row.nameSnapshot}{row.supersetGroup&&<span className="ml-2 rounded bg-sky-700 px-2 py-0.5 text-xs font-semibold text-white">Superset {row.supersetGroup} — no rest until the group is done</span>}</p>
    {prev&&<p className="text-xs text-zinc-300">Last time: {(prev.sets||[]).map((s:any)=>fmtWeight(s.weightKg,unit)+"×"+s.reps+(s.rpe?` @${s.rpe}`:"")).join(" · ")}</p>}</div>
    {sugg&&<p className="text-xs text-orange-300">Suggestion: try {fmtWeight(sugg.weightKg, unit)} — {sugg.reason} (already prefilled below)</p>}
    {row.sets.map((s,si)=><div key={si} className="mt-2 grid grid-cols-7 gap-2 text-sm items-center"><span className="p-2 text-zinc-300">Set {si+1}</span>
      <input type="number" className="rounded bg-zinc-900 p-2" placeholder={unit} value={s.weight||""} onChange={e=>updateSet(ri,si,{weight:Number(e.target.value)})}/>
      <input type="number" className="rounded bg-zinc-900 p-2" placeholder="reps" value={s.reps||""} onChange={e=>updateSet(ri,si,{reps:Number(e.target.value)})}/>
      <input type="number" className="rounded bg-zinc-900 p-2" placeholder="RPE" value={s.rpe} onChange={e=>updateSet(ri,si,{rpe:e.target.value})}/>
      <input type="number" className="rounded bg-zinc-900 p-2" placeholder="rest s" value={s.restSeconds||""} onChange={e=>updateSet(ri,si,{restSeconds:Number(e.target.value)})}/>
      <select className="rounded bg-zinc-900 p-2" value={s.type} onChange={e=>updateSet(ri,si,{type:e.target.value})}><option value="warmup">Warm-up</option><option value="working">Working</option><option value="drop">Drop</option><option value="failure">Failure</option><option value="backoff">Back-off</option></select>
      <button aria-pressed={s.done} title={s.done?"Done — tap to undo":"Mark set done (starts rest timer)"} className={`rounded py-2 font-bold text-white ${s.done?"bg-emerald-600":"bg-zinc-700"}`} onClick={()=>toggleDone(ri,si)}>✓</button></div>)}
    <button className="mt-2 text-sm text-orange-400" onClick={()=>setRows(prev=>prev.map((r,i)=> i!==ri? r : ({...r, sets:[...r.sets, {weight:0,reps:8,type:"working",rpe:"",restSeconds:90,done:false}]})))}>+ Add set</button></div>; })}
  <button onClick={finish} disabled={saving} className="w-full rounded bg-orange-600 py-3 font-semibold text-white disabled:opacity-50">{saving?"Saving…":"Finish workout"}</button>{msg&&<p className="text-sm text-emerald-400">{msg}</p>}
  <p className="text-xs text-zinc-400">Only sets you tick ✓ are saved. Weights are entered in your preferred unit ({unit}) and stored normalised in kg.</p></div>
  <div className="rounded-2xl border border-zinc-800 bg-zinc-900 p-5 space-y-4"><h2 className="font-bold">Calculators</h2>
  <div className="grid gap-4 sm:grid-cols-2"><div className="rounded-xl bg-zinc-800/60 p-3"><p className="text-sm font-semibold">Plate calculator</p>
  <div className="mt-2 grid grid-cols-2 gap-2 text-sm"><label className="text-zinc-300">Target ({unit})<input type="number" className="mt-1 w-full rounded bg-zinc-900 p-2" placeholder={unit==="kg"?"100":"225"} value={calcTarget} onChange={e=>setCalcTarget(e.target.value)}/></label>
  <label className="text-zinc-300">Bar ({unit})<input type="number" className="mt-1 w-full rounded bg-zinc-900 p-2" placeholder={String(barDefault)} value={calcBar} onChange={e=>setCalcBar(e.target.value)}/></label></div>
  {Number(calcTarget)>0&&(plates.perSide.length?<p className="mt-2 text-sm text-zinc-200">Per side: {plates.perSide.map(p=>`${p.count} × ${p.plate}`).join("  +  ")} <span className="text-zinc-400">(loads to {plates.achieved} {unit}{plates.remainder>0?`, ${plates.remainder} ${unit} short of target`:""})</span></p>:<p className="mt-2 text-sm text-zinc-400">Target is at or below the bar — no plates needed.</p>)}</div>
  <div className="rounded-xl bg-zinc-800/60 p-3"><p className="text-sm font-semibold">Warm-up calculator</p>
  <label className="mt-2 block text-sm text-zinc-300">Working weight ({unit})<input type="number" className="mt-1 w-full rounded bg-zinc-900 p-2" placeholder={unit==="kg"?"100":"225"} value={calcWork} onChange={e=>setCalcWork(e.target.value)}/></label>
  {Number(calcWork)>0&&(warm.length?<ul className="mt-2 space-y-1 text-sm text-zinc-200">{warm.map((s,i)=><li key={i}>{s.pct}% — {s.weight} {unit} × {s.reps} reps</li>)}</ul>:<p className="mt-2 text-sm text-zinc-400">Too light for a ramp — go straight to your working sets.</p>)}</div></div></div>
  <div className="rounded-2xl border border-zinc-800 bg-zinc-900 p-5"><h2 className="font-bold">History</h2>{!histLoaded&&<p className="mt-2 text-sm text-zinc-400">Loading history…</p>}{histLoaded&&!history.length&&<p className="mt-2 text-sm text-zinc-400">No workouts saved yet.</p>}{history.map((s:any)=><div key={s._id} className="border-b border-zinc-800 py-3 text-sm"><div className="flex justify-between"><span className="font-semibold">{s.title}</span><span className="text-zinc-400">{new Date(s.startedAt).toLocaleString()}{s.durationMin!=null?` · ${fmtDurationMin(s.durationMin)}`:""}</span></div>{s.exercises?.map((e:any,i:number)=><p key={i} className="text-zinc-300">{e.nameSnapshot}: {e.sets?.map((x:any)=>`${fmtWeight(x.weightKg,unit)}×${x.reps}${x.rpe?` @ RPE ${x.rpe}`:""}${x.type&&x.type!=="working"?` (${x.type})`:""}`).join(" · ")}</p>)}</div>)}</div></div>; }
export default function Workouts(){ return <Suspense fallback={<p>Loading…</p>}><Inner/></Suspense>; }
