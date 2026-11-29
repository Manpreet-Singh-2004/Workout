"use client"; import { useEffect, useState } from "react"; import Link from "next/link";
export default function Templates(){ const [programs,setPrograms]=useState<any[]>([]); const [templates,setTemplates]=useState<any[]>([]); const [exercises,setExercises]=useState<any[]>([]);
  const [f,setF]=useState({programId:"",name:"",dayNumber:1}); const [picked,setPicked]=useState<string[]>([]); const [msg,setMsg]=useState(""); const [saving,setSaving]=useState(false);
  function load(){ fetch("/api/programs").then(r=>r.json()).then(d=>setPrograms(d.programs||[])); fetch("/api/templates").then(r=>r.json()).then(d=>setTemplates(d.templates||[])); fetch("/api/exercises").then(r=>r.json()).then(d=>setExercises(d.exercises||[])); }
  useEffect(load,[]);
  async function create(e:any){ e.preventDefault(); if(saving) return; if(!f.programId) return setMsg("Pick a program first (create one on the Programs page)."); setSaving(true);
    const body={...f, dayNumber:Number(f.dayNumber), exercises: picked.map((id,i)=>{ const ex=exercises.find((x:any)=>x._id===id); return { exerciseId:id, nameSnapshot:ex?.name, order:i, targetSets:3, targetRepMin:8, targetRepMax:12, restSeconds:90 }; })};
    const r=await fetch("/api/templates",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)});
    try { if(r.ok){ setMsg("Template saved ✓ — fields cleared. Start it from the Workouts page."); setPicked([]); setF({programId:f.programId,name:"",dayNumber:1}); load(); } else { const d=await r.json(); setMsg(d.error||"Failed — login required."); } } finally { setSaving(false); } }
  return <div className="space-y-6"><h1 className="text-3xl font-bold">Workout Templates</h1>
  <p className="text-sm text-zinc-400">A template is one planned day inside a program — e.g. Push A. Live workouts are template-first: pick a template on the Workouts page and its exercises load automatically.</p>
  <form onSubmit={create} className="space-y-3 rounded-2xl border border-zinc-800 bg-zinc-900 p-5">
    <div className="grid gap-3 sm:grid-cols-3"><select className="rounded bg-zinc-800 p-3" value={f.programId} onChange={e=>setF({...f,programId:e.target.value})}><option value="">Select program…</option>{programs.map((p:any)=><option key={p._id} value={p._id}>{p.name}</option>)}</select>
    <input className="rounded bg-zinc-800 p-3" placeholder="Day name e.g. Push A" value={f.name} onChange={e=>setF({...f,name:e.target.value})} required/>
    <input type="number" className="rounded bg-zinc-800 p-3" placeholder="Day #" value={f.dayNumber} onChange={e=>setF({...f,dayNumber:e.target.value as any})}/></div>
    <div><p className="mb-2 text-sm font-semibold">Exercises (tap to add, in order)</p><div className="flex flex-wrap gap-2">{exercises.map((e:any)=><button type="button" key={e._id} onClick={()=>setPicked(picked.includes(e._id)?picked.filter(x=>x!==e._id):[...picked,e._id])} className={`rounded-full px-3 py-1.5 text-sm ${picked.includes(e._id)?"bg-orange-600 text-white":"bg-zinc-800"}`}>{e.name}</button>)}</div>
    {picked.length>0&&<p className="mt-2 text-xs text-zinc-400">Order: {picked.map(id=>exercises.find((x:any)=>x._id===id)?.name).join(" → ")} · default 3 sets, 8–12 reps, 90s rest (editable in the model/API)</p>}</div>
    <button disabled={saving} className="rounded bg-orange-600 px-5 py-2.5 font-semibold text-white disabled:opacity-50">{saving?"Saving…":"Create template"}</button>{msg&&<p className="text-sm text-emerald-400">{msg}</p>}</form>
  <div className="grid gap-4 sm:grid-cols-2">{templates.map((t:any)=><div key={t._id} className="rounded-2xl border border-zinc-800 bg-zinc-900 p-5"><h3 className="font-bold">{t.name}</h3>
    <p className="text-sm text-zinc-400">{programs.find((p:any)=>p._id===t.programId)?.name||""} · Day {t.dayNumber}</p>
    <ul className="mt-2 list-disc pl-5 text-sm">{(t.exercises||[]).map((e:any,i:number)=><li key={i}>{e.nameSnapshot} — {e.targetSets}×{e.targetRepMin}–{e.targetRepMax}{e.supersetGroup?` · superset ${e.supersetGroup}`:""}</li>)}</ul>
    <Link href={`/workouts?template=${t._id}`} className="mt-3 inline-block rounded bg-zinc-800 px-4 py-2 text-sm">Start this workout →</Link></div>)}</div>
  {!templates.length&&<p className="text-sm text-zinc-500">No templates yet. Login required to create.</p>}</div>; }
