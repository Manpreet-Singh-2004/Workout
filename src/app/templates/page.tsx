"use client"; import { useEffect, useState } from "react"; import Link from "next/link";
type Picked={id:string;targetSets:number;targetRepMin:number;targetRepMax:number;restSeconds:number;supersetGroup:string};
export default function Templates(){ const [programs,setPrograms]=useState<any[]>([]); const [templates,setTemplates]=useState<any[]>([]); const [exercises,setExercises]=useState<any[]>([]);
  const [f,setF]=useState({programId:"",name:"",dayNumber:1}); const [picked,setPicked]=useState<Picked[]>([]); const [msg,setMsg]=useState(""); const [saving,setSaving]=useState(false);
  const [status,setStatus]=useState<"loading"|"in"|"out">("loading");
  function load(){ Promise.all([ fetch("/api/programs").then(r=>r.json()).then(d=>setPrograms(d.programs||[])).catch(()=>{}),
    fetch("/api/templates").then(r=>r.json()).then(d=>setTemplates(d.templates||[])).catch(()=>{}),
    fetch("/api/exercises").then(r=>r.json()).then(d=>setExercises(d.exercises||[])).catch(()=>{}),
    fetch("/api/auth/me").then(r=>r.json()).then(d=>setStatus(d.user?"in":"out")).catch(()=>setStatus("out")) ]); }
  useEffect(load,[]);
  // N3: each picked exercise carries its OWN targets (sets / rep range / rest /
  // superset group), editable here in the form — no API-only editing.
  function toggle(id:string){ setPicked(p=> p.some(x=>x.id===id)? p.filter(x=>x.id!==id) : [...p,{id,targetSets:3,targetRepMin:8,targetRepMax:12,restSeconds:90,supersetGroup:""}]); }
  function setTarget(id:string, patch:Partial<Picked>){ setPicked(p=>p.map(x=>x.id===id?{...x,...patch}:x)); }
  async function create(e:any){ e.preventDefault(); if(saving) return; if(!f.programId) return setMsg("Pick a program first (create one on the Programs page)."); setSaving(true);
    const body={...f, dayNumber:Number(f.dayNumber), exercises: picked.map((t,i)=>{ const ex=exercises.find((x:any)=>x._id===t.id); return { exerciseId:t.id, nameSnapshot:ex?.name, order:i, targetSets:Number(t.targetSets)||3, targetRepMin:Number(t.targetRepMin)||8, targetRepMax:Number(t.targetRepMax)||12, restSeconds:Number(t.restSeconds)||0, supersetGroup:t.supersetGroup.trim()||undefined }; })};
    const r=await fetch("/api/templates",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)});
    try { if(r.ok){ setMsg("Template saved ✓ — fields cleared. Start it from the Workouts page."); setPicked([]); setF({programId:f.programId,name:"",dayNumber:1}); load(); } else { const d=await r.json(); setMsg(d.error||"Failed — login required."); } } finally { setSaving(false); } }
  return <div className="space-y-6"><h1 className="text-3xl font-bold">Workout Templates</h1>
  <p className="text-sm text-zinc-400">A template is one planned day inside a program — e.g. Push A. Live workouts are template-first: pick a template on the Workouts page and its exercises load automatically.</p>
  {status==="loading"&&<p className="rounded-2xl border border-zinc-800 bg-zinc-900 p-4 text-sm text-zinc-300">Loading your templates…</p>}
  {status==="out"&&<p className="text-sm text-zinc-400">Please <Link className="text-orange-400 underline" href="/login">login</Link> to create templates. You can still browse below once signed in.</p>}
  {status!=="loading"&&<form onSubmit={create} className="space-y-3 rounded-2xl border border-zinc-800 bg-zinc-900 p-5">
    <div className="grid gap-3 sm:grid-cols-3"><select className="rounded bg-zinc-800 p-3" value={f.programId} onChange={e=>setF({...f,programId:e.target.value})}><option value="">Select program…</option>{programs.map((p:any)=><option key={p._id} value={p._id}>{p.name}</option>)}</select>
    <input className="rounded bg-zinc-800 p-3" placeholder="Day name e.g. Push A" value={f.name} onChange={e=>setF({...f,name:e.target.value})} required/>
    <input type="number" className="rounded bg-zinc-800 p-3" placeholder="Day #" value={f.dayNumber} onChange={e=>setF({...f,dayNumber:e.target.value as any})}/></div>
    <div><p className="mb-2 text-sm font-semibold">Exercises (tap to add, in order)</p><div className="flex flex-wrap gap-2">{exercises.map((e:any)=><button type="button" key={e._id} onClick={()=>toggle(e._id)} className={`rounded-full px-3 py-1.5 text-sm ${picked.some(x=>x.id===e._id)?"bg-orange-600 text-white":"bg-zinc-800"}`}>{e.name}</button>)}</div>
    {picked.length>0&&<div className="mt-3 space-y-2"><p className="text-xs text-zinc-400">Order: {picked.map(t=>exercises.find((x:any)=>x._id===t.id)?.name).join(" → ")} — targets per exercise:</p>
    {picked.map((t,i)=>{ const ex=exercises.find((x:any)=>x._id===t.id); const N=(k:keyof Picked)=>(e:any)=>setTarget(t.id,{[k]:Number(e.target.value)} as Partial<Picked>);
      return <div key={t.id} className="grid grid-cols-6 items-end gap-2 rounded-xl bg-zinc-800/60 p-3 text-sm"><span className="col-span-6 font-semibold sm:col-span-1">{i+1}. {ex?.name}</span>
      <label className="text-xs text-zinc-400">Sets<input type="number" min={1} className="mt-1 w-full rounded bg-zinc-900 p-2" value={t.targetSets} onChange={N("targetSets")}/></label>
      <label className="text-xs text-zinc-400">Rep min<input type="number" min={1} className="mt-1 w-full rounded bg-zinc-900 p-2" value={t.targetRepMin} onChange={N("targetRepMin")}/></label>
      <label className="text-xs text-zinc-400">Rep max<input type="number" min={1} className="mt-1 w-full rounded bg-zinc-900 p-2" value={t.targetRepMax} onChange={N("targetRepMax")}/></label>
      <label className="text-xs text-zinc-400">Rest (s)<input type="number" min={0} className="mt-1 w-full rounded bg-zinc-900 p-2" value={t.restSeconds} onChange={N("restSeconds")}/></label>
      <label className="text-xs text-zinc-400">Superset grp<input className="mt-1 w-full rounded bg-zinc-900 p-2" placeholder="e.g. A" value={t.supersetGroup} onChange={e=>setTarget(t.id,{supersetGroup:e.target.value})}/></label></div>; })}</div>}</div>
    <button disabled={saving} className="rounded bg-orange-600 px-5 py-2.5 font-semibold text-white disabled:opacity-50">{saving?"Saving…":"Create template"}</button>{msg&&<p className="text-sm text-emerald-400">{msg}</p>}</form>}
  {status!=="loading"&&<><div className="grid gap-4 sm:grid-cols-2">{templates.map((t:any)=><div key={t._id} className="rounded-2xl border border-zinc-800 bg-zinc-900 p-5"><h3 className="font-bold">{t.name}</h3>
    <p className="text-sm text-zinc-400">{programs.find((p:any)=>p._id===t.programId)?.name||""} · Day {t.dayNumber}</p>
    <ul className="mt-2 list-disc pl-5 text-sm">{(t.exercises||[]).map((e:any,i:number)=><li key={i}>{e.nameSnapshot} — {e.targetSets}×{e.targetRepMin}–{e.targetRepMax} · rest {e.restSeconds ?? 90}s{e.supersetGroup?` · superset ${e.supersetGroup}`:""}</li>)}</ul>
    <Link href={`/workouts?template=${t._id}`} className="mt-3 inline-block rounded bg-zinc-800 px-4 py-2 text-sm">Start this workout →</Link></div>)}</div>
  {!templates.length&&<p className="text-sm text-zinc-500">{status==="out"?"Login to see your templates.":"No templates yet — create your first one above."}</p>}</>}</div>; }
