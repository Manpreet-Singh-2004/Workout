"use client"; import { useEffect, useState } from "react"; import Link from "next/link";
const DAYS=["Sun","Mon","Tue","Wed","Thu","Fri","Sat"];
export default function Programs(){ const [list,setList]=useState<any[]>([]); const [status,setStatus]=useState<"loading"|"in"|"out">("loading");
  const [f,setF]=useState<any>({name:"",type:"PPL",daysPerWeek:6,description:"",durationWeeks:"",isActive:false,schedule:[]});
  function load(){ fetch("/api/programs").then(r=>r.json()).then(d=>setList(d.programs||[])).catch(()=>{}); }
  useEffect(()=>{ load(); fetch("/api/auth/me").then(r=>r.json()).then(d=>setStatus(d.user?"in":"out")).catch(()=>setStatus("out")); },[]);
  // R4: days/week FOLLOWS the selected training days — picking Mon/Wed/Fri
  // means 3 days/week, not whatever the number box happened to hold.
  function toggleDay(i:number){ const schedule=f.schedule.includes(i)? f.schedule.filter((x:number)=>x!==i) : [...f.schedule,i];
    setF({...f, schedule, daysPerWeek: schedule.length? schedule.length : f.daysPerWeek}); }
  async function create(e:any){ e.preventDefault();
    const body={...f, daysPerWeek: f.schedule.length? f.schedule.length : Number(f.daysPerWeek), durationWeeks:f.durationWeeks?Number(f.durationWeeks):undefined};
    await fetch("/api/programs",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)}); setF({name:"",type:"PPL",daysPerWeek:6,description:"",durationWeeks:"",isActive:false,schedule:[]}); load(); }
  return <div className="space-y-6"><h1 className="text-3xl font-bold">Programs / Splits</h1>
  <form onSubmit={create} className="space-y-3 rounded-2xl border border-zinc-800 bg-zinc-900 p-5">{/* M4: every field gets a VISIBLE label — placeholders alone disappear once a value is in the box (Days/week, Duration). */}
  <div className="grid gap-3 sm:grid-cols-4"><label className="block text-sm text-zinc-300">Program name<input className="mt-1 w-full rounded bg-zinc-800 p-3" placeholder="e.g. Push Pull Legs" value={f.name} onChange={e=>setF({...f,name:e.target.value})} required/></label>
  <label className="block text-sm text-zinc-300">Split type<select className="mt-1 w-full rounded bg-zinc-800 p-3" value={f.type} onChange={e=>setF({...f,type:e.target.value})}><option value="PPL">PPL</option><option value="BRO_SPLIT">Bro Split</option><option value="UPPER_LOWER">Upper / Lower</option><option value="FULL_BODY">Full Body</option><option value="CUSTOM">Custom</option></select></label>
  <label className="block text-sm text-zinc-300">Days / week<input type="number" className="mt-1 w-full rounded bg-zinc-800 p-3" placeholder="Days / week" value={f.daysPerWeek} onChange={e=>setF({...f,daysPerWeek:e.target.value})}/></label>
  <label className="block text-sm text-zinc-300">Duration (weeks)<input type="number" className="mt-1 w-full rounded bg-zinc-800 p-3" placeholder="e.g. 12" value={f.durationWeeks} onChange={e=>setF({...f,durationWeeks:e.target.value})}/></label></div>
  <input className="w-full rounded bg-zinc-800 p-3" placeholder="Description" value={f.description} onChange={e=>setF({...f,description:e.target.value})}/>
  <div className="flex flex-wrap items-center gap-2"><span className="text-sm text-zinc-400">Training days:</span>{DAYS.map((d,i)=><button type="button" key={d} onClick={()=>toggleDay(i)} className={`rounded-full px-3 py-1.5 text-sm ${f.schedule.includes(i)?"bg-orange-600 text-white":"bg-zinc-800"}`}>{d}</button>)}
  <label className="ml-3 flex items-center gap-2 text-sm"><input type="checkbox" checked={f.isActive} onChange={e=>setF({...f,isActive:e.target.checked})}/> Set as active program</label></div>
  <p className="text-xs text-zinc-500">Days/week is set automatically from the training days you pick{f.schedule.length?` — currently ${f.schedule.length}`:""}.</p>
  <button className="rounded bg-orange-600 px-5 py-2.5 font-semibold">Create split</button></form>
  {status==="loading"&&<p className="rounded-2xl border border-zinc-800 bg-zinc-900 p-4 text-sm text-zinc-300">Loading your programs…</p>}
  {status==="out"&&<p className="text-sm text-zinc-400">Please <Link className="text-orange-400 underline" href="/login">login</Link> to see and create your programs.</p>}
  {status==="in"&&<><div className="grid gap-4 sm:grid-cols-2">{list.map((p:any)=><div key={p._id} className="rounded-2xl border border-zinc-800 bg-zinc-900 p-5"><h3 className="break-words font-bold">{p.name}{p.isActive&&<span className="ml-2 rounded bg-emerald-700 px-2 py-0.5 text-xs">ACTIVE</span>}</h3>{/* M4: break-words stops mid-word wraps. R4 leftover: when a schedule exists it is the truth — older programs still carry a stale stored daysPerWeek (e.g. 6 with Mon/Wed/Fri picked), so the card now prefers the schedule length. */}
  <p className="text-sm text-zinc-400">{p.type.replace("_"," ")} · {p.schedule?.length ? p.schedule.length : (p.daysPerWeek ?? "—")} days/week{p.durationWeeks?` · ${p.durationWeeks} weeks`:""}</p>{p.schedule?.length>0&&<p className="text-sm text-zinc-400">Days: {p.schedule.map((d:number)=>DAYS[d]).join(", ")}</p>}{p.description&&<p className="mt-2 text-sm">{p.description}</p>}</div>)}</div>
  {!list.length&&<p className="text-zinc-500 text-sm">No programs yet — create your first split above.</p>}</>}</div>; }
