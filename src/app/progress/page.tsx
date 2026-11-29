"use client"; import { useEffect, useState } from "react"; import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from "recharts"; import { kgToUnit, unitToKg, fmtWeight, dailyPoints, latestPerField, type Unit } from "@/lib/utils";
export default function Progress(){ const [list,setList]=useState<any[]>([]); const [prs,setPrs]=useState<any[]>([]); const [unit,setUnit]=useState<Unit>("kg");
  const [loaded,setLoaded]=useState(false); // R3: no empty states until data has actually loaded
  const emptyForm={weight:"",bf:"",fatMass:"",ffm:"",tbw:"",bmi:"",bmr:"",impedance:"",bodyType:"",waist:"",chest:"",arm:"",thigh:"",hip:"",photoUrl:""};
  const [f,setF]=useState(emptyForm); const [saving,setSaving]=useState(false); const [msg,setMsg]=useState("");
  function load(){ Promise.all([ fetch("/api/measurements").then(r=>r.json()).then(d=>setList(d.measurements||[])).catch(()=>{}),
    fetch("/api/analytics").then(r=>r.json()).then(d=>setPrs(d.personalRecords||[])).catch(()=>{}),
    fetch("/api/auth/me").then(r=>r.json()).then(d=>{ if(d.user?.preferredUnit) setUnit(d.user.preferredUnit); }).catch(()=>{}) ]).finally(()=>setLoaded(true)); } useEffect(load,[]);
  async function add(e:any){ e.preventDefault(); if(saving) return; setSaving(true); setMsg(""); const num=(v:string)=>v?Number(v):undefined; const mass=(v:string)=>v?unitToKg(Number(v), unit):undefined; const body={ weightKg: unitToKg(Number(f.weight), unit), bodyFatPct:num(f.bf), fatMassKg:mass(f.fatMass), fatFreeMassKg:mass(f.ffm), totalBodyWaterKg:mass(f.tbw), bmi:num(f.bmi), bmrKcal:num(f.bmr), impedanceOhms:num(f.impedance), bodyType:f.bodyType||undefined, waistCm:num(f.waist), chestCm:num(f.chest), armCm:num(f.arm), thighCm:num(f.thigh), hipCm:num(f.hip), photoUrl:f.photoUrl||undefined };
    try { const r=await fetch("/api/measurements",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)}); if(r.ok){ setF(emptyForm); setMsg("Measurement saved."); load(); } else { const d=await r.json().catch(()=>({})); setMsg(d.error||"Failed to save — are you logged in?"); } } finally { setSaving(false); } }
  // R5a: one chart point per local day (last log of the day wins) — same-day
  // entries no longer repeat the same date label along the x-axis.
  const data=dailyPoints(list,"weightKg",(v)=>kgToUnit(v,unit)).map(p=>({date:p.date,weight:p.value}));
  const compCharts:{title:string;points:any[]}[]=[
    {title:"Body fat %",points:dailyPoints(list,"bodyFatPct")},
    {title:`Fat mass (${unit})`,points:dailyPoints(list,"fatMassKg",(v)=>kgToUnit(v,unit))},
    {title:`Fat-free mass / FFM (${unit})`,points:dailyPoints(list,"fatFreeMassKg",(v)=>kgToUnit(v,unit))},
    {title:`Total body water / TBW (${unit})`,points:dailyPoints(list,"totalBodyWaterKg",(v)=>kgToUnit(v,unit))},
    {title:"BMI",points:dailyPoints(list,"bmi")},
    {title:"BMR (kcal)",points:dailyPoints(list,"bmrKcal")},
  ];
  // R5b: the summary shows the latest value PER FIELD, each with the date it
  // was logged — a weight-only entry no longer erases waist / TANITA values.
  const latest=list[list.length-1];
  const lf=latestPerField(list,["weightKg","bodyFatPct","fatMassKg","fatFreeMassKg","totalBodyWaterKg","bmi","bmrKcal","impedanceOhms","bodyType","waistCm","chestCm","armCm","thighCm","hipCm"]);
  const chips:{label:string; text:string; date:any}[]=[];
  const chip=(label:string, entry:any, text:(v:any)=>string)=>{ if(entry) chips.push({label, text:text(entry.value), date:entry.date}); };
  chip("Weight", lf.weightKg, v=>fmtWeight(v,unit)); chip("Body fat", lf.bodyFatPct, v=>`${v}%`); chip("Fat mass", lf.fatMassKg, v=>fmtWeight(v,unit));
  chip("FFM", lf.fatFreeMassKg, v=>fmtWeight(v,unit)); chip("TBW", lf.totalBodyWaterKg, v=>fmtWeight(v,unit)); chip("BMI", lf.bmi, v=>`${v}`);
  chip("BMR", lf.bmrKcal, v=>`${v} kcal`); chip("Impedance", lf.impedanceOhms, v=>`${v} Ω`); chip("Body type", lf.bodyType, v=>`${v}`);
  chip("Waist", lf.waistCm, v=>`${v}cm`); chip("Chest", lf.chestCm, v=>`${v}cm`); chip("Arm", lf.armCm, v=>`${v}cm`);
  chip("Thigh", lf.thighCm, v=>`${v}cm`); chip("Hip", lf.hipCm, v=>`${v}cm`);
  const C=(k:string)=>(e:any)=>setF({...f,[k]:e.target.value});
  return <div className="space-y-6"><h1 className="text-3xl font-bold">Progress</h1>
  <form onSubmit={add} className="space-y-3 rounded-2xl border border-zinc-800 bg-zinc-900 p-4"><div className="grid gap-3 sm:grid-cols-4">
    <input className="rounded bg-zinc-800 p-3" placeholder={`Body weight (${unit})`} value={f.weight} onChange={C("weight")} required/><input className="rounded bg-zinc-800 p-3" placeholder="Body fat %" value={f.bf} onChange={C("bf")}/>
    <input className="rounded bg-zinc-800 p-3" placeholder={`Fat mass (${unit})`} value={f.fatMass} onChange={C("fatMass")}/><input className="rounded bg-zinc-800 p-3" placeholder={`Fat-free mass / FFM (${unit})`} value={f.ffm} onChange={C("ffm")}/>
    <input className="rounded bg-zinc-800 p-3" placeholder={`Total body water / TBW (${unit})`} value={f.tbw} onChange={C("tbw")}/><input className="rounded bg-zinc-800 p-3" placeholder="BMI" value={f.bmi} onChange={C("bmi")}/>
    <input className="rounded bg-zinc-800 p-3" placeholder="BMR (kcal)" value={f.bmr} onChange={C("bmr")}/><input className="rounded bg-zinc-800 p-3" placeholder="Impedance (Ω)" value={f.impedance} onChange={C("impedance")}/>
    <input className="rounded bg-zinc-800 p-3" placeholder="Body type (e.g. Athletic)" value={f.bodyType} onChange={C("bodyType")}/>
    <input className="rounded bg-zinc-800 p-3" placeholder="Waist (cm)" value={f.waist} onChange={C("waist")}/><input className="rounded bg-zinc-800 p-3" placeholder="Chest (cm)" value={f.chest} onChange={C("chest")}/>
    <input className="rounded bg-zinc-800 p-3" placeholder="Arm (cm)" value={f.arm} onChange={C("arm")}/><input className="rounded bg-zinc-800 p-3" placeholder="Thigh (cm)" value={f.thigh} onChange={C("thigh")}/>
    <input className="rounded bg-zinc-800 p-3" placeholder="Hip (cm)" value={f.hip} onChange={C("hip")}/><input className="rounded bg-zinc-800 p-3" placeholder="Progress photo URL" value={f.photoUrl} onChange={C("photoUrl")}/></div>
    <button disabled={saving} className="rounded bg-orange-600 px-5 py-2.5 font-semibold text-white disabled:opacity-50">{saving?"Saving…":"Log measurement"}</button>{msg&&<p className="text-sm text-emerald-400">{msg}</p>}
    <p className="text-xs text-zinc-500">Weight, fat mass, FFM and TBW are entered in {unit} and stored in kg. Photo upload/storage is not built yet — paste a photo URL for now; photos below can be compared by date.</p></form>
  {!loaded&&<p className="rounded-2xl border border-zinc-800 bg-zinc-900 p-4 text-sm text-zinc-300">Loading your progress…</p>}
  {latest&&<div className="rounded-2xl border border-zinc-800 bg-zinc-900 p-5"><h2 className="font-bold">Latest measurements — latest value per field</h2><p className="mt-1 text-xs text-zinc-400">Each value is your most recent reading for that field, with the date you logged it — logging weight alone no longer hides the rest.</p>
    <div className="mt-3 flex flex-wrap gap-2">{chips.map(c=><span key={c.label} className="rounded-full bg-zinc-800 px-3 py-1.5 text-sm text-zinc-200">{c.label} <b>{c.text}</b> <span className="text-xs text-zinc-400">· {new Date(c.date).toLocaleDateString()}</span></span>)}</div>
    <div className="mt-3 flex flex-wrap gap-3">{list.filter((m:any)=>m.photoUrl).map((m:any)=><figure key={m._id} className="w-32"><img src={m.photoUrl} alt="progress" className="h-32 w-32 rounded object-cover"/><figcaption className="mt-1 text-center text-xs text-zinc-400">{new Date(m.date).toLocaleDateString()}</figcaption></figure>)}</div></div>}
  <div className="rounded-2xl border border-zinc-800 bg-zinc-900 p-5"><h2 className="font-bold mb-3">Body weight history ({unit})</h2>{data.length?<div className="h-64"><ResponsiveContainer width="100%" height="100%"><LineChart data={data}><CartesianGrid stroke="#27272a"/><XAxis dataKey="date" stroke="#a1a1aa"/><YAxis domain={["auto","auto"]} stroke="#a1a1aa"/><Tooltip/><Line type="monotone" dataKey="weight" stroke="#f97316" strokeWidth={2}/></LineChart></ResponsiveContainer></div>:<p className="text-sm text-zinc-500">{loaded?"No measurements yet.":"Loading…"}</p>}</div>
  {compCharts.filter(c=>c.points.length).map(c=><div key={c.title} className="rounded-2xl border border-zinc-800 bg-zinc-900 p-5"><h2 className="font-bold mb-3">{c.title} history</h2><div className="h-64"><ResponsiveContainer width="100%" height="100%"><LineChart data={c.points}><CartesianGrid stroke="#27272a"/><XAxis dataKey="date" stroke="#a1a1aa"/><YAxis domain={["auto","auto"]} stroke="#a1a1aa"/><Tooltip/><Line type="monotone" dataKey="value" stroke="#38bdf8" strokeWidth={2}/></LineChart></ResponsiveContainer></div></div>)}
  <div className="rounded-2xl border border-zinc-800 bg-zinc-900 p-5"><h2 className="font-bold">Personal records (best per exercise)</h2>{prs.map((p:any,i:number)=><p key={i} className="border-b border-zinc-800 py-2 text-sm"><b>{p.exerciseName}</b> — {p.type.replaceAll("_"," ")}: {p.type==="max_volume"?fmtWeight(p.value,unit)+" total volume":p.type==="max_reps_at_weight"?`${p.reps} reps at ${fmtWeight(p.weightKg,unit)}`:`${fmtWeight(p.value,unit)} (from ${fmtWeight(p.weightKg,unit)} × ${p.reps})`} · {new Date(p.achievedAt).toLocaleDateString()}</p>)}{!prs.length&&<p className="text-sm text-zinc-500 mt-2">{loaded?"Log a workout to generate PRs — a PR is only recorded when you beat a previous best.":"Loading…"}</p>}</div></div>; }
