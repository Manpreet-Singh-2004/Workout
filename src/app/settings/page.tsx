"use client"; import { useEffect, useState } from "react"; import Link from "next/link"; import { kgToUnit, unitToKg, fmtWeight, settingsWeightNote, type Unit } from "@/lib/utils";
const DAYS=["Sun","Mon","Tue","Wed","Thu","Fri","Sat"];
export default function Settings(){ const [f,setF]=useState<any>(null); const [status,setStatus]=useState<"loading"|"in"|"out">("loading"); const [msg,setMsg]=useState(""); const [saving,setSaving]=useState(false);
  const [a,setA]=useState<any>(null); // S2: the user's own analytics, shown here in the profile
  useEffect(()=>{ fetch("/api/analytics").then(r=>r.json()).then(d=>{ if(!d.error) setA(d); }).catch(()=>{});
    fetch("/api/auth/me").then(r=>r.json()).then(d=>{ if(d.user){ setStatus("in"); setF({ name:d.user.name||"", dateOfBirth:d.user.dateOfBirth?String(d.user.dateOfBirth).slice(0,10):"", heightCm:d.user.heightCm||"",
    // L9a: form holds the weight in the user's preferred unit, converted from stored kg
    weight: d.user.currentWeightKg? String(kgToUnit(d.user.currentWeightKg, (d.user.preferredUnit||"kg") as Unit)) : "",
    gender:d.user.gender||"", fitnessGoal:d.user.fitnessGoal||"muscle_gain", experienceLevel:d.user.experienceLevel||"beginner", preferredUnit:(d.user.preferredUnit||"kg") as Unit,
    workoutDays:d.user.workoutDays||[], typicalDurationMin:d.user.typicalDurationMin||60, availableEquipment:(d.user.availableEquipment||[]).join(", ") }); } else setStatus("out"); }).catch(()=>setStatus("out")); },[]);
  // (b) loading state first — never flash "login required" while auth resolves
  if(status==="loading") return <p className="text-zinc-300">Loading your profile…</p>;
  if(status==="out"||!f) return <p className="text-zinc-300">Please <Link className="text-orange-400 underline" href="/login">login</Link> to edit your profile.</p>;
  const unit:Unit = f.preferredUnit;
  async function save(e:any){ e.preventDefault(); if(saving) return; setSaving(true);
    // When the unit selector changes, reinterpret the displayed weight in the NEW unit
    // only if the user edited it; the field always shows/saves in f.preferredUnit.
    const body={ name:f.name, dateOfBirth:f.dateOfBirth||undefined, heightCm:f.heightCm?Number(f.heightCm):undefined,
      currentWeightKg: f.weight? unitToKg(Number(f.weight), unit) : undefined, // L9a: convert back to kg for storage
      gender:f.gender||undefined, fitnessGoal:f.fitnessGoal, experienceLevel:f.experienceLevel, preferredUnit:f.preferredUnit,
      workoutDays:f.workoutDays, typicalDurationMin:f.typicalDurationMin?Number(f.typicalDurationMin):undefined,
      availableEquipment:String(f.availableEquipment||"").split(",").map((s:string)=>s.trim()).filter(Boolean) };
    try { const r=await fetch("/api/auth/me",{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)}); setMsg(r.ok?"Profile saved.":"Failed to save."); } finally { setSaving(false); } }
  const C=(k:string)=>(e:any)=>setF({...f,[k]:e.target.value});
  // Changing preferred unit converts the displayed weight so the stored kg stays the same
  function changeUnit(e:any){ const next=e.target.value as Unit; setF({...f, preferredUnit: next, weight: f.weight? String(kgToUnit(unitToKg(Number(f.weight), unit), next)) : f.weight }); }
  return <div className="mx-auto max-w-lg space-y-6"><form onSubmit={save} className="space-y-3 rounded-2xl border border-zinc-800 bg-zinc-900 p-6"><h1 className="text-2xl font-bold">Profile / Settings</h1>
  <label className="block text-sm text-zinc-300">Name<input className="mt-1 w-full rounded bg-zinc-800 p-3" placeholder="Name" value={f.name} onChange={C("name")}/></label>
  <div className="grid grid-cols-2 gap-3"><label className="text-sm text-zinc-300">Date of birth<input type="date" className="mt-1 w-full rounded bg-zinc-800 p-3 text-zinc-100" value={f.dateOfBirth} onChange={C("dateOfBirth")}/></label>
  <label className="text-sm text-zinc-300">Gender<select className="mt-1 w-full rounded bg-zinc-800 p-3 text-zinc-100" value={f.gender} onChange={C("gender")}><option value="">—</option><option value="male">Male</option><option value="female">Female</option><option value="other">Other</option><option value="prefer_not_to_say">Prefer not to say</option></select></label></div>
  {/* M5: Height had no visible label, and the 3-across dropdown row truncated
      its values ("Muscle…", "beginn…") on phones — it now stacks full-width on
      narrow screens and every dropdown carries a label. */}
  <div className="grid grid-cols-2 gap-3"><label className="text-sm text-zinc-300">Height (cm)<input type="number" className="mt-1 w-full rounded bg-zinc-800 p-3 text-zinc-100" placeholder="e.g. 180" value={f.heightCm} onChange={C("heightCm")}/></label>
  <label className="text-sm text-zinc-300">Current weight ({unit})<input className="mt-1 w-full rounded bg-zinc-800 p-3 text-zinc-100" placeholder={`Current weight (${unit})`} value={f.weight} onChange={C("weight")}/></label></div>
  <div className="grid gap-3 sm:grid-cols-3"><label className="block text-sm text-zinc-300">Fitness goal<select className="mt-1 w-full rounded bg-zinc-800 p-3" value={f.fitnessGoal} onChange={C("fitnessGoal")}><option value="muscle_gain">Muscle gain</option><option value="fat_loss">Fat loss</option><option value="strength">Strength</option><option value="maintenance">Maintenance</option></select></label>
  <label className="block text-sm text-zinc-300">Experience level<select className="mt-1 w-full rounded bg-zinc-800 p-3" value={f.experienceLevel} onChange={C("experienceLevel")}><option>beginner</option><option>intermediate</option><option>advanced</option></select></label>
  <label className="block text-sm text-zinc-300">Preferred unit<select className="mt-1 w-full rounded bg-zinc-800 p-3" value={f.preferredUnit} onChange={changeUnit}><option value="kg">kg</option><option value="lbs">lbs</option></select></label></div>
  <div><p className="mb-2 text-sm text-zinc-300">Workout days</p><div className="flex flex-wrap gap-2">{DAYS.map((d,i)=><button type="button" key={d} onClick={()=>setF({...f,workoutDays:f.workoutDays.includes(i)?f.workoutDays.filter((x:number)=>x!==i):[...f.workoutDays,i]})} className={`rounded-full px-3 py-1.5 text-sm ${f.workoutDays.includes(i)?"bg-orange-600 text-white":"bg-zinc-800"}`}>{d}</button>)}</div></div>
  <label className="block text-sm text-zinc-300">Typical workout duration (minutes)<input type="number" className="mt-1 w-full rounded bg-zinc-800 p-3" placeholder="e.g. 60" value={f.typicalDurationMin} onChange={C("typicalDurationMin")}/></label>
  <label className="block text-sm text-zinc-300">Available equipment<input className="mt-1 w-full rounded bg-zinc-800 p-3" placeholder="Comma separated" value={f.availableEquipment} onChange={C("availableEquipment")}/><span className="mt-1 block text-xs text-zinc-500">Comma separated, e.g. Barbell, Dumbbells, Cable Machine</span></label>
  <button disabled={saving} className="w-full rounded bg-orange-600 py-3 font-semibold text-white disabled:opacity-50">{saving?"Saving…":"Save profile"}</button>{msg&&<p className="text-sm text-emerald-400">{msg}</p>}
  {/* D4: single-string note from utils — the JSX-fragment version rendered
      with fragile spacing ("inlbs"/"inkg" on some reads). */}
  <p className="text-xs text-zinc-400">{settingsWeightNote(unit)}</p></form>
  {/* S2: analytics in the profile — same numbers as the Dashboard, where your identity is */}
  <div className="space-y-3 rounded-2xl border border-zinc-800 bg-zinc-900 p-6"><h2 className="text-xl font-bold">Your analytics</h2>
  {!a&&<p className="text-sm text-zinc-400">Loading your analytics…</p>}
  {a&&<><div className="grid grid-cols-2 gap-3 text-sm">{[["Workouts (total)", a.totalWorkouts],["Total volume", fmtWeight(a.totalVolume||0, unit)],["Sessions this week", a.thisWeekCount],["Weekly streak", `${a.weeklyStreak} wk`]].map(([k,v])=><div key={k as string} className="rounded-xl bg-zinc-800/60 p-3"><p className="text-xs text-zinc-400">{k}</p><p className="mt-0.5 text-lg font-bold">{v}</p></div>)}</div>
  <div><p className="text-sm font-semibold">Muscle-group sets — this week</p>{Object.keys(a.weeklyPrimary||{}).length? <ul className="mt-1 space-y-0.5 text-sm text-zinc-300">{Object.entries(a.weeklyPrimary).map(([g,n]:any)=><li key={g}>{g}: {n} primary sets{a.weeklySecondary?.[g]?` · ${a.weeklySecondary[g]} secondary`:""}</li>)}</ul> : <p className="mt-1 text-sm text-zinc-400">No workouts this week yet.</p>}
  {a.neglectedGroups?.length>0&&<p className="mt-1 text-xs text-amber-400">Not trained this week: {a.neglectedGroups.join(", ")}</p>}</div>
  <div><p className="text-sm font-semibold">Recent PRs</p>{a.personalRecords?.length? <ul className="mt-1 space-y-0.5 text-sm text-zinc-300">{[...a.personalRecords].sort((x:any,y:any)=>new Date(y.achievedAt).getTime()-new Date(x.achievedAt).getTime()).slice(0,5).map((p:any,i:number)=><li key={i}><b className="text-zinc-100">{p.exerciseName}</b> — {p.type.replaceAll("_"," ")}: {p.type==="max_volume"?fmtWeight(p.value,unit)+" total volume":p.type==="max_reps_at_weight"?`${p.reps} reps at ${fmtWeight(p.weightKg,unit)}`:`${fmtWeight(p.value,unit)}`} · {new Date(p.achievedAt).toLocaleDateString()}</li>)}</ul> : <p className="mt-1 text-sm text-zinc-400">No PRs yet — beat a previous best in a workout to set one.</p>}</div>
  <p className="text-xs text-zinc-500">Full charts, calendar and heatmap live on the <Link className="text-orange-400 underline" href="/dashboard">Dashboard</Link>.</p></>}</div></div>; }
