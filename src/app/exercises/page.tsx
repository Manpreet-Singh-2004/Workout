"use client"; import { useEffect, useMemo, useState } from "react";
export default function Exercises(){ const [list,setList]=useState<any[]>([]); const [search,setSearch]=useState(""); const [group,setGroup]=useState(""); const [seedMsg,setSeedMsg]=useState("");
  const [loading,setLoading]=useState(true); // R3: never flash "No exercises yet" while the first fetch is in flight
  const [me,setMe]=useState<any>(undefined); const [favOnly,setFavOnly]=useState(false); const [favMsg,setFavMsg]=useState("");
  function load(){ const q=new URLSearchParams(); if(search)q.set("search",search); fetch("/api/exercises?"+q).then(r=>r.json()).then(d=>setList(d.exercises||[])).catch(()=>{}).finally(()=>setLoading(false)); }
  useEffect(load,[search]);
  useEffect(()=>{ fetch("/api/auth/me").then(r=>r.json()).then(d=>setMe(d.user||null)).catch(()=>setMe(null)); },[]);
  async function seed(){ setSeedMsg(""); const r=await fetch("/api/seed",{method:"POST"}); if(r.ok){ setSeedMsg("Starter exercises seeded."); load(); } else { const d=await r.json().catch(()=>({})); setSeedMsg(d.error||"Seeding failed — are you logged in?"); } }
  // S1: favourites — a per-user star on each exercise, stored on the profile.
  const favs: string[] = me?.favoriteExerciseIds || [];
  const isFav=(id:string)=> favs.map(String).includes(String(id));
  async function toggleFav(id:string){ setFavMsg(""); if(!me){ setFavMsg("Login to save favourites."); return; }
    const next = isFav(id)? favs.filter((x:string)=>String(x)!==String(id)) : [...favs, id];
    const r=await fetch("/api/auth/me",{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({favoriteExerciseIds:next})});
    if(r.ok){ const d=await r.json(); setMe(d.user); } else setFavMsg("Could not save favourite — please try again."); }
  // L11: filter client-side as well as via the API, matching the selected group
  // against target group, major group and primary muscles — selecting a group
  // must visibly narrow the list.
  const groups = useMemo(()=>[...new Set(list.flatMap((e:any)=>[e.targetMuscleGroup, e.majorTargetGroup]).filter(Boolean))].sort(),[list]);
  const visible = useMemo(()=>{ let v = group? list.filter((e:any)=> e.targetMuscleGroup===group || e.majorTargetGroup===group || (e.primaryMuscles||[]).includes(group)) : list;
    if(favOnly) v = v.filter((e:any)=>isFav(e._id)); return v; }, [list, group, favOnly, favs]);
  return <div className="space-y-4"><div className="flex flex-wrap items-center justify-between gap-3"><h1 className="text-3xl font-bold">Exercise Library</h1><button onClick={seed} className="rounded bg-zinc-800 px-4 py-2 text-sm">Seed starter exercises</button></div>
  {seedMsg&&<p className="text-sm text-amber-400">{seedMsg}</p>}{favMsg&&<p className="text-sm text-amber-400">{favMsg}</p>}
  {/* M2: the old single-row filter (search + group + favourites) was wider than
      a phone, pushed the Favourites button off-viewport and made the whole page
      scroll sideways. It now stacks full-width on narrow screens. */}
  <div className="flex flex-col gap-3 sm:flex-row"><input className="w-full min-w-0 flex-1 rounded bg-zinc-900 border border-zinc-800 p-3" placeholder="Search exercises…" value={search} onChange={e=>setSearch(e.target.value)}/>
  <div className="flex gap-3"><select className="min-w-0 flex-1 rounded bg-zinc-900 border border-zinc-800 p-3 sm:flex-none" value={group} onChange={e=>setGroup(e.target.value)}><option value="">All groups</option>{[...new Set(["Back","Chest","Shoulders","Biceps","Triceps","Legs","Lats","Quads","Hamstrings","Glutes","Calves",...groups])].map(g=><option key={g}>{g}</option>)}</select>
  <button onClick={()=>setFavOnly(!favOnly)} aria-pressed={favOnly} className={`min-h-11 shrink-0 rounded border border-zinc-800 p-3 text-sm ${favOnly?"bg-amber-500 font-semibold text-black":"bg-zinc-900"}`}>★ Favourites{favs.length?` (${favs.length})`:""}</button></div></div>
  {group&&<p className="text-sm text-zinc-300">Showing {visible.length} exercise{visible.length===1?"":"s"} for <b>{group}</b>. <button className="text-orange-400 underline" onClick={()=>setGroup("")}>Clear filter</button></p>}
  {favOnly&&<p className="text-sm text-zinc-300">Showing your {visible.length} favourite exercise{visible.length===1?"":"s"}. <button className="text-orange-400 underline" onClick={()=>setFavOnly(false)}>Show all</button></p>}
  {loading&&<p className="rounded-2xl border border-zinc-800 bg-zinc-900 p-4 text-sm text-zinc-300">Loading exercises…</p>}
  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{visible.map((e:any)=><div key={e._id} className="rounded-2xl border border-zinc-800 bg-zinc-900 p-4"><div className="flex items-start justify-between gap-2"><h3 className="font-bold">{e.name}</h3>
  <button onClick={()=>toggleFav(e._id)} aria-pressed={isFav(e._id)} title={isFav(e._id)?"Remove from favourites":"Add to favourites"} className={`flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-full text-lg leading-none ${isFav(e._id)?"bg-amber-500 text-black":"bg-zinc-800 text-zinc-400"}`}>{isFav(e._id)?"★":"☆"}</button></div>
  <p className="mt-1 text-xs text-zinc-300">Target: <b className="text-zinc-100">{e.targetMuscleGroup}</b> · Major: <b className="text-orange-400">{e.majorTargetGroup}</b>{isFav(e._id)&&<span className="ml-2 rounded bg-amber-500/20 px-1.5 py-0.5 text-amber-300">★ Favourite</span>}</p>
  <p className="text-xs text-zinc-400">{e.equipment} · {e.movementPattern} {e.isCompound?"· Compound":""}</p>
  {e.primaryMuscles?.length>0&&<p className="mt-2 text-xs">Primary: {e.primaryMuscles.join(", ")}</p>}{e.secondaryMuscles?.length>0&&<p className="text-xs text-zinc-300">Secondary: {e.secondaryMuscles.join(", ")}</p>}
  {e.instructions&&<p className="mt-2 text-sm text-zinc-200">{e.instructions}</p>}{e.videoUrl&&<a className="mt-2 inline-block text-sm text-orange-400 underline" href={e.videoUrl} target="_blank">Watch form video</a>}</div>)}</div>
  {!loading&&!visible.length&&<p className="text-zinc-400">{favOnly? "No favourites yet — tap ☆ on an exercise to star it." : group? `No exercises match "${group}" yet.` : "No exercises yet — click “Seed starter exercises”."}</p>}</div>; }
