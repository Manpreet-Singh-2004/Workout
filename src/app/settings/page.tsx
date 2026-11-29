"use client"; import { useEffect, useState } from "react";
const DAYS=["Sun","Mon","Tue","Wed","Thu","Fri","Sat"];
export default function Settings(){ const [f,setF]=useState<any>(null); const [msg,setMsg]=useState("");
  useEffect(()=>{ fetch("/api/auth/me").then(r=>r.json()).then(d=>{ if(d.user) setF({ name:d.user.name||"", dateOfBirth:d.user.dateOfBirth?String(d.user.dateOfBirth).slice(0,10):"", heightCm:d.user.heightCm||"", currentWeightKg:d.user.currentWeightKg||"",
    gender:d.user.gender||"", fitnessGoal:d.user.fitnessGoal||"muscle_gain", experienceLevel:d.user.experienceLevel||"beginner", preferredUnit:d.user.preferredUnit||"kg",
    workoutDays:d.user.workoutDays||[], typicalDurationMin:d.user.typicalDurationMin||60, availableEquipment:(d.user.availableEquipment||[]).join(", ") }); }); },[]);
  if(!f) return <p className="text-zinc-400">Login required — or loading…</p>;
  async function save(e:any){ e.preventDefault(); const body={...f, heightCm:f.heightCm?Number(f.heightCm):undefined, currentWeightKg:f.currentWeightKg?Number(f.currentWeightKg):undefined,
    typicalDurationMin:f.typicalDurationMin?Number(f.typicalDurationMin):undefined, availableEquipment:String(f.availableEquipment||"").split(",").map((s:string)=>s.trim()).filter(Boolean), dateOfBirth:f.dateOfBirth||undefined, gender:f.gender||undefined };
    const r=await fetch("/api/auth/me",{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)}); setMsg(r.ok?"Profile saved.":"Failed to save."); }
  const C=(k:string)=>(e:any)=>setF({...f,[k]:e.target.value});
  return <form onSubmit={save} className="mx-auto max-w-lg space-y-3 rounded-2xl border border-zinc-800 bg-zinc-900 p-6"><h1 className="text-2xl font-bold">Profile / Settings</h1>
  <input className="w-full rounded bg-zinc-800 p-3" placeholder="Name" value={f.name} onChange={C("name")}/>
  <div className="grid grid-cols-2 gap-3"><label className="text-sm text-zinc-400">Date of birth<input type="date" className="mt-1 w-full rounded bg-zinc-800 p-3 text-zinc-100" value={f.dateOfBirth} onChange={C("dateOfBirth")}/></label>
  <label className="text-sm text-zinc-400">Gender<select className="mt-1 w-full rounded bg-zinc-800 p-3 text-zinc-100" value={f.gender} onChange={C("gender")}><option value="">—</option><option value="male">Male</option><option value="female">Female</option><option value="other">Other</option><option value="prefer_not_to_say">Prefer not to say</option></select></label></div>
  <div className="grid grid-cols-2 gap-3"><input className="rounded bg-zinc-800 p-3" placeholder="Height (cm)" value={f.heightCm} onChange={C("heightCm")}/><input className="rounded bg-zinc-800 p-3" placeholder="Current weight (kg)" value={f.currentWeightKg} onChange={C("currentWeightKg")}/></div>
  <div className="grid grid-cols-3 gap-3"><select className="rounded bg-zinc-800 p-3" value={f.fitnessGoal} onChange={C("fitnessGoal")}><option value="muscle_gain">Muscle gain</option><option value="fat_loss">Fat loss</option><option value="strength">Strength</option><option value="maintenance">Maintenance</option></select>
  <select className="rounded bg-zinc-800 p-3" value={f.experienceLevel} onChange={C("experienceLevel")}><option>beginner</option><option>intermediate</option><option>advanced</option></select>
  <select className="rounded bg-zinc-800 p-3" value={f.preferredUnit} onChange={C("preferredUnit")}><option value="kg">kg</option><option value="lbs">lbs</option></select></div>
  <div><p className="mb-2 text-sm text-zinc-400">Workout days</p><div className="flex flex-wrap gap-2">{DAYS.map((d,i)=><button type="button" key={d} onClick={()=>setF({...f,workoutDays:f.workoutDays.includes(i)?f.workoutDays.filter((x:number)=>x!==i):[...f.workoutDays,i]})} className={`rounded-full px-3 py-1.5 text-sm ${f.workoutDays.includes(i)?"bg-orange-600 text-white":"bg-zinc-800"}`}>{d}</button>)}</div></div>
  <input className="w-full rounded bg-zinc-800 p-3" placeholder="Typical workout duration (minutes)" value={f.typicalDurationMin} onChange={C("typicalDurationMin")}/>
  <input className="w-full rounded bg-zinc-800 p-3" placeholder="Available equipment (comma separated: Barbell, Dumbbells, Cable Machine)" value={f.availableEquipment} onChange={C("availableEquipment")}/>
  <button className="w-full rounded bg-orange-600 py-3 font-semibold">Save profile</button>{msg&&<p className="text-sm text-emerald-400">{msg}</p>}</form>; }
