"use client"; import { useEffect, useMemo, useState } from "react";
export default function Exercises(){ const [list,setList]=useState<any[]>([]); const [search,setSearch]=useState(""); const [group,setGroup]=useState(""); const [seedMsg,setSeedMsg]=useState("");
  function load(){ const q=new URLSearchParams(); if(search)q.set("search",search); fetch("/api/exercises?"+q).then(r=>r.json()).then(d=>setList(d.exercises||[])); }
  useEffect(load,[search]);
  async function seed(){ setSeedMsg(""); const r=await fetch("/api/seed",{method:"POST"}); if(r.ok){ setSeedMsg("Starter exercises seeded."); load(); } else { const d=await r.json().catch(()=>({})); setSeedMsg(d.error||"Seeding failed — are you logged in?"); } }
  // L11: filter client-side as well as via the API, matching the selected group
  // against target group, major group and primary muscles — selecting a group
  // must visibly narrow the list.
  const groups = useMemo(()=>[...new Set(list.flatMap((e:any)=>[e.targetMuscleGroup, e.majorTargetGroup]).filter(Boolean))].sort(),[list]);
  const visible = useMemo(()=> group? list.filter((e:any)=> e.targetMuscleGroup===group || e.majorTargetGroup===group || (e.primaryMuscles||[]).includes(group)) : list, [list, group]);
  return <div className="space-y-4"><div className="flex flex-wrap items-center justify-between gap-3"><h1 className="text-3xl font-bold">Exercise Library</h1><button onClick={seed} className="rounded bg-zinc-800 px-4 py-2 text-sm">Seed starter exercises</button></div>
  {seedMsg&&<p className="text-sm text-amber-400">{seedMsg}</p>}
  <div className="flex gap-3"><input className="flex-1 rounded bg-zinc-900 border border-zinc-800 p-3" placeholder="Search exercises…" value={search} onChange={e=>setSearch(e.target.value)}/>
  <select className="rounded bg-zinc-900 border border-zinc-800 p-3" value={group} onChange={e=>setGroup(e.target.value)}><option value="">All groups</option>{[...new Set(["Back","Chest","Shoulders","Biceps","Triceps","Legs","Lats","Quads","Hamstrings","Glutes","Calves",...groups])].map(g=><option key={g}>{g}</option>)}</select></div>
  {group&&<p className="text-sm text-zinc-300">Showing {visible.length} exercise{visible.length===1?"":"s"} for <b>{group}</b>. <button className="text-orange-400 underline" onClick={()=>setGroup("")}>Clear filter</button></p>}
  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{visible.map((e:any)=><div key={e._id} className="rounded-2xl border border-zinc-800 bg-zinc-900 p-4"><h3 className="font-bold">{e.name}</h3>
  <p className="mt-1 text-xs text-zinc-300">Target: <b className="text-zinc-100">{e.targetMuscleGroup}</b> · Major: <b className="text-orange-400">{e.majorTargetGroup}</b></p>
  <p className="text-xs text-zinc-400">{e.equipment} · {e.movementPattern} {e.isCompound?"· Compound":""}</p>
  {e.primaryMuscles?.length>0&&<p className="mt-2 text-xs">Primary: {e.primaryMuscles.join(", ")}</p>}{e.secondaryMuscles?.length>0&&<p className="text-xs text-zinc-300">Secondary: {e.secondaryMuscles.join(", ")}</p>}
  {e.instructions&&<p className="mt-2 text-sm text-zinc-200">{e.instructions}</p>}{e.videoUrl&&<a className="mt-2 inline-block text-sm text-orange-400 underline" href={e.videoUrl} target="_blank">Watch form video</a>}</div>)}</div>
  {!visible.length&&<p className="text-zinc-400">{group? `No exercises match "${group}" yet.` : "No exercises yet — click “Seed starter exercises”."}</p>}</div>; }
