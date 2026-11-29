"use client"; import { useState } from "react";
export default function Register(){ const [f,setF]=useState({name:"",email:"",password:"",currentWeightKg:"",heightCm:"",fitnessGoal:"muscle_gain",experienceLevel:"beginner",preferredUnit:"kg"}); const [err,setErr]=useState("");
  async function submit(e:any){ e.preventDefault(); const body={...f,currentWeightKg:f.currentWeightKg?Number(f.currentWeightKg):undefined,heightCm:f.heightCm?Number(f.heightCm):undefined};
    const r=await fetch("/api/auth/register",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)}); const d=await r.json(); if(!r.ok) return setErr(d.error||"Failed"); location.href="/dashboard"; }
  const C=(k:string)=>(e:any)=>setF({...f,[k]:e.target.value});
  return <form onSubmit={submit} className="mx-auto max-w-md space-y-3 rounded-2xl border border-zinc-800 bg-zinc-900 p-6"><h1 className="text-2xl font-bold">Create account</h1>{err&&<p className="text-red-400 text-sm">{err}</p>}
  <input className="w-full rounded bg-zinc-800 p-3" placeholder="Name" value={f.name} onChange={C("name")} required/>
  <input className="w-full rounded bg-zinc-800 p-3" placeholder="Email" value={f.email} onChange={C("email")} required/>
  <input type="password" className="w-full rounded bg-zinc-800 p-3" placeholder="Password (min 6)" value={f.password} onChange={C("password")} required/>
  <div className="grid grid-cols-2 gap-3"><input className="rounded bg-zinc-800 p-3" placeholder="Weight (kg)" value={f.currentWeightKg} onChange={C("currentWeightKg")}/><input className="rounded bg-zinc-800 p-3" placeholder="Height (cm)" value={f.heightCm} onChange={C("heightCm")}/></div>
  <div className="grid grid-cols-2 gap-3"><select className="rounded bg-zinc-800 p-3" value={f.fitnessGoal} onChange={C("fitnessGoal")}><option value="muscle_gain">Muscle gain</option><option value="fat_loss">Fat loss</option><option value="strength">Strength</option><option value="maintenance">Maintenance</option></select>
  <select className="rounded bg-zinc-800 p-3" value={f.experienceLevel} onChange={C("experienceLevel")}><option>beginner</option><option>intermediate</option><option>advanced</option></select></div>
  <select className="w-full rounded bg-zinc-800 p-3" value={f.preferredUnit} onChange={C("preferredUnit")}><option value="kg">Preferred unit: kg</option><option value="lbs">Preferred unit: lbs</option></select>
  <button className="w-full rounded bg-orange-600 py-3 font-semibold">Create account</button><p className="text-xs text-zinc-500">Password stored as a bcrypt hash only.</p></form>; }
