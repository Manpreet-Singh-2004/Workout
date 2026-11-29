"use client"; import { useState } from "react";
export default function Login(){ const [email,setEmail]=useState(""); const [password,setPassword]=useState(""); const [err,setErr]=useState("");
  async function submit(e:any){ e.preventDefault(); const r=await fetch("/api/auth/login",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({email,password})}); const d=await r.json(); if(!r.ok) return setErr(d.error||"Failed"); location.href="/dashboard"; }
  return <form onSubmit={submit} className="mx-auto max-w-md space-y-4 rounded-2xl border border-zinc-800 bg-zinc-900 p-6"><h1 className="text-2xl font-bold">Login</h1>{err&&<p className="text-red-400 text-sm">{err}</p>}
  <input className="w-full rounded bg-zinc-800 p-3" placeholder="Email" value={email} onChange={e=>setEmail(e.target.value)} required/>
  <input type="password" className="w-full rounded bg-zinc-800 p-3" placeholder="Password" value={password} onChange={e=>setPassword(e.target.value)} required/>
  <button className="w-full rounded bg-orange-600 py-3 font-semibold">Login</button></form>; }
