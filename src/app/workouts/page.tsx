"use client"; import { useEffect, useMemo, useRef, useState } from "react"; import { useSearchParams } from "next/navigation"; import { Suspense } from "react";
import { kgToUnit, unitToKg, fmtWeight, suggestNextWeight, type Unit } from "@/lib/utils";
type SetRow={weight:number;reps:number;type:string;rpe:string;restSeconds:number;done:boolean};
type ExRow={exerciseId:string;nameSnapshot:string;targetRepMax:number;sets:SetRow[]};
function Inner(){ const sp = useSearchParams();
  const [history,setHistory]=useState<any[]>([]); const [exercises,setExercises]=useState<any[]>([]); const [templates,setTemplates]=useState<any[]>([]); const [programs,setPrograms]=useState<any[]>([]);
  const [unit,setUnit]=useState<Unit>("kg"); const [title,setTitle]=useState("Workout"); const [rows,setRows]=useState<ExRow[]>([]);
  const [templateId,setTemplateId]=useState(""); const [programId,setProgramId]=useState("");
  const [startedAt,setStartedAt]=useState<string|null>(null); const [msg,setMsg]=useState(""); const [timer,setTimer]=useState(0); const timerRef=useRef<any>(null);
  function load(){ fetch("/api/sessions").then(r=>r.json()).then(d=>setHistory(d.sessions||[])); fetch("/api/exercises").then(r=>r.json()).then(d=>setExercises(d.exercises||[]));
    fetch("/api/templates").then(r=>r.json()).then(d=>setTemplates(d.templates||[])); fetch("/api/programs").then(r=>r.json()).then(d=>setPrograms(d.programs||[]));
    fetch("/api/auth/me").then(r=>r.json()).then(d=>{ if(d.user?.preferredUnit) setUnit(d.user.preferredUnit); }); }
  useEffect(load,[]);
  useEffect(()=>{ const t=sp.get("template"); if(t && templates.length) applyTemplate(t); },[templates.length]);
  function prevFor(exerciseId:string){ for(const s of history){ const ex=(s.exercises||[]).find((e:any)=>e.exerciseId===exerciseId); if(ex) return ex; } return null; }
  function applyTemplate(id:string){ const t=templates.find((x:any)=>x._id===id); if(!t) return; setTemplateId(id); setProgramId(t.programId); setTitle(t.name);
    setRows((t.exercises||[]).map((e:any)=>({ exerciseId:e.exerciseId, nameSnapshot:e.nameSnapshot, targetRepMax:e.targetRepMax||12,
      sets: Array.from({length:e.targetSets||3},()=>{ const prev=prevFor(e.exerciseId); const lastSet=prev?.sets?.filter((s:any)=>s.type!=="warmup").slice(-1)[0];
        return { weight: lastSet? kgToUnit(lastSet.weightKg, unit):0, reps: lastSet?.reps||e.targetRepMin||8, type:"working", rpe:"", restSeconds:e.restSeconds||90, done:false }; }) }))); }
  function addExercise(id:string){ const ex=exercises.find(e=>e._id===id); if(!ex) return; const prev=prevFor(id); const lastSet=prev?.sets?.filter((s:any)=>s.type!=="warmup").slice(-1)[0];
    setRows([...rows,{exerciseId:id,nameSnapshot:ex.name,targetRepMax:12,sets:[{weight:lastSet?kgToUnit(lastSet.weightKg,unit):0,reps:lastSet?.reps||10,type:"working",rpe:"",restSeconds:90,done:false}]}]); }
  function startTimer(sec:number){ if(timerRef.current) clearInterval(timerRef.current); setTimer(sec); timerRef.current=setInterval(()=>setTimer(t=>{ if(t<=1){ clearInterval(timerRef.current); return 0; } return t-1; }),1000); }
  function start(){ setStartedAt(new Date().toISOString()); setMsg("Workout started — timer running. Log sets, tap ✓ to start your rest timer."); }
  async function finish(){ const start = startedAt ? new Date(startedAt) : new Date(); const end = new Date(); const durationMin = Math.max(0, Math.round((end.getTime()-start.getTime())/60000));
    const body={ title, programId: programId||undefined, templateId: templateId||undefined, startedAt: start.toISOString(), completedAt: end.toISOString(), durationMin, status:"completed",
      exercises: rows.map((x,i)=>({...x,order:i,sets:x.sets.map((s,j)=>({ setNumber:j+1, weightKg: unitToKg(s.weight||0, unit), reps:s.reps||0, type:s.type, rpe:s.rpe?Number(s.rpe):undefined, restSeconds:s.restSeconds, isCompleted:s.done||true }))})) };
    const r=await fetch("/api/sessions",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)}); const d=await r.json();
    if(r.ok){ setMsg(`Workout saved (${durationMin} min)${d.newPRs?` — ${d.newPRs} new PR${d.newPRs>1?"s":""}!`:""}`); setRows([]); setStartedAt(null); setTemplateId(""); load(); } else setMsg(d.error||"Login required to save workouts."); }
  return <div className="space-y-6"><h1 className="text-3xl font-bold">Workouts</h1>
  <div className="rounded-2xl border border-zinc-800 bg-zinc-900 p-5 space-y-4"><h2 className="font-bold">Live workout</h2>
  <div className="grid gap-3 sm:grid-cols-2"><select className="rounded bg-zinc-800 p-3" value={templateId} onChange={e=>applyTemplate(e.target.value)}><option value="">Start from a template (recommended)…</option>{templates.map((t:any)=><option key={t._id} value={t._id}>{t.name} — {programs.find((p:any)=>p._id===t.programId)?.name||"Program"}</option>)}</select>
  <select className="rounded bg-zinc-800 p-3" defaultValue="" onChange={e=>addExercise(e.target.value)}><option value="" disabled>+ Add exercise (blank workout)</option>{exercises.map((e:any)=><option key={e._id} value={e._id}>{e.name} — {e.majorTargetGroup}</option>)}</select></div>
  <input className="w-full rounded bg-zinc-800 p-3" value={title} onChange={e=>setTitle(e.target.value)}/>
  <div className="flex items-center gap-3">{!startedAt ? <button onClick={start} className="rounded bg-emerald-600 px-5 py-2.5 font-semibold">▶ Start workout</button> : <span className="text-sm text-emerald-400">In progress since {new Date(startedAt).toLocaleTimeString()}</span>}
  {timer>0&&<span className="rounded bg-orange-600 px-3 py-1.5 font-mono font-bold">Rest: {Math.floor(timer/60)}:{String(timer%60).padStart(2,"0")}</span>}</div>
  {rows.map((row,ri)=>{ const prev=prevFor(row.exerciseId); const sugg = prev ? suggestNextWeight(prev.sets.filter((s:any)=>s.type!=="warmup").map((s:any)=>({weightKg:s.weightKg,reps:s.reps})), row.targetRepMax) : null;
    return <div key={ri} className="rounded-xl bg-zinc-800/60 p-3"><div className="flex flex-wrap items-baseline justify-between gap-2"><p className="font-semibold">{row.nameSnapshot}</p>
    {prev&&<p className="text-xs text-zinc-400">Last time: {prev.sets.map((s:any)=>fmtWeight(s.weightKg,unit)+"×"+s.reps).join(" · ")}</p>}</div>
    {sugg&&<p className="text-xs text-orange-300">Suggestion: try {fmtWeight(sugg.weightKg, unit)} — {sugg.reason.replace(/\d+(\.\d+)?kg/, fmtWeight(sugg.weightKg, unit))}</p>}
    {row.sets.map((s,si)=><div key={si} className="mt-2 grid grid-cols-7 gap-2 text-sm items-center"><span className="p-2 text-zinc-400">Set {si+1}</span>
      <input type="number" className="rounded bg-zinc-900 p-2" placeholder={unit} value={s.weight||""} onChange={e=>{const c=[...rows];c[ri].sets[si].weight=Number(e.target.value);setRows(c);}}/>
      <input type="number" className="rounded bg-zinc-900 p-2" placeholder="reps" value={s.reps||""} onChange={e=>{const c=[...rows];c[ri].sets[si].reps=Number(e.target.value);setRows(c);}}/>
      <input type="number" className="rounded bg-zinc-900 p-2" placeholder="RPE" value={s.rpe} onChange={e=>{const c=[...rows];c[ri].sets[si].rpe=e.target.value;setRows(c);}}/>
      <input type="number" className="rounded bg-zinc-900 p-2" placeholder="rest s" value={s.restSeconds||""} onChange={e=>{const c=[...rows];c[ri].sets[si].restSeconds=Number(e.target.value);setRows(c);}}/>
      <select className="rounded bg-zinc-900 p-2" value={s.type} onChange={e=>{const c=[...rows];c[ri].sets[si].type=e.target.value;setRows(c);}}><option value="warmup">Warm-up</option><option value="working">Working</option><option value="drop">Drop</option><option value="failure">Failure</option><option value="backoff">Back-off</option></select>
      <button className={`rounded py-2 font-bold ${s.done?"bg-emerald-600":"bg-zinc-700"}`} onClick={()=>{const c=[...rows];c[ri].sets[si].done=!c[ri].sets[si].done;setRows(c); if(!s.done) startTimer(s.restSeconds||90);}}>✓</button></div>)}
    <button className="mt-2 text-sm text-orange-400" onClick={()=>{const c=[...rows];c[ri].sets.push({weight:0,reps:8,type:"working",rpe:"",restSeconds:90,done:false});setRows(c);}}>+ Add set</button></div>; })}
  <button onClick={finish} className="w-full rounded bg-orange-600 py-3 font-semibold">Finish workout</button>{msg&&<p className="text-sm text-emerald-400">{msg}</p>}
  <p className="text-xs text-zinc-500">Weights are entered in your preferred unit ({unit}) and stored normalised in kg. Plate / warm-up calculators are not built yet.</p></div>
  <div className="rounded-2xl border border-zinc-800 bg-zinc-900 p-5"><h2 className="font-bold">History</h2>{history.map((s:any)=><div key={s._id} className="border-b border-zinc-800 py-3 text-sm"><div className="flex justify-between"><span className="font-semibold">{s.title}</span><span className="text-zinc-500">{new Date(s.startedAt).toLocaleString()}{s.durationMin!=null?` · ${s.durationMin} min`:""}</span></div>{s.exercises?.map((e:any,i:number)=><p key={i} className="text-zinc-400">{e.nameSnapshot}: {e.sets?.map((x:any)=>`${fmtWeight(x.weightKg,unit)}×${x.reps}`).join(" · ")}</p>)}</div>)}</div></div>; }
export default function Workouts(){ return <Suspense fallback={<p>Loading…</p>}><Inner/></Suspense>; }
