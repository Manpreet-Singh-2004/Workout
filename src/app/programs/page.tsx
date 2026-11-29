"use client"; import { useEffect, useState } from "react";
export default function Programs(){ const [list,setList]=useState<any[]>([]); const [f,setF]=useState({name:"",type:"PPL",daysPerWeek:6,description:""});
  function load(){ fetch("/api/programs").then(r=>r.json()).then(d=>setList(d.programs||[])); } useEffect(load,[]);
  async function create(e:any){ e.preventDefault(); await fetch("/api/programs",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({...f,daysPerWeek:Number(f.daysPerWeek)})}); setF({name:"",type:"PPL",daysPerWeek:6,description:""}); load(); }
  return <div className="space-y-6"><h1 className="text-3xl font-bold">Programs / Splits</h1>
  <form onSubmit={create} className="grid gap-3 rounded-2xl border border-zinc-800 bg-zinc-900 p-5 sm:grid-cols-4"><input className="rounded bg-zinc-800 p-3" placeholder="Name e.g. Push Pull Legs" value={f.name} onChange={e=>setF({...f,name:e.target.value})} required/>
  <select className="rounded bg-zinc-800 p-3" value={f.type} onChange={e=>setF({...f,type:e.target.value})}><option value="PPL">PPL</option><option value="BRO_SPLIT">Bro Split</option><option value="UPPER_LOWER">Upper / Lower</option><option value="FULL_BODY">Full Body</option><option value="CUSTOM">Custom</option></select>
  <input type="number" className="rounded bg-zinc-800 p-3" placeholder="Days / week" value={f.daysPerWeek} onChange={e=>setF({...f,daysPerWeek:e.target.value as any})}/>
  <button className="rounded bg-orange-600 font-semibold">Create split</button></form>
  <div className="grid gap-4 sm:grid-cols-2">{list.map((p:any)=><div key={p._id} className="rounded-2xl border border-zinc-800 bg-zinc-900 p-5"><h3 className="font-bold">{p.name}</h3><p className="text-sm text-zinc-400">{p.type.replace("_"," ")} · {p.daysPerWeek} days/week {p.isActive?"· Active":""}</p>{p.description&&<p className="mt-2 text-sm">{p.description}</p>}</div>)}</div>
  {!list.length&&<p className="text-zinc-500 text-sm">Login required. No programs yet.</p>}</div>; }
