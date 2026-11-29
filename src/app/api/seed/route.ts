import { NextResponse } from "next/server"; import { connectDB } from "@/lib/mongodb"; import Exercise from "@/models/Exercise"; import MuscleGroup from "@/models/MuscleGroup"; import { EXERCISES, MUSCLE_GROUPS } from "@/lib/seed-data"; import { getCurrentUserId } from "@/lib/auth";
// Q3: auth-gated. Only a signed-in user can seed; upserts are idempotent.
export async function POST() { const uid = await getCurrentUserId(); if (!uid) return NextResponse.json({ error: "Unauthorized — sign in to seed" }, { status: 401 }); await connectDB();
  for (const g of MUSCLE_GROUPS) { let parentId:any=null; if(g.parentSlug){ const p:any=await MuscleGroup.findOne({slug:g.parentSlug}); parentId=p?._id; } await MuscleGroup.updateOne({slug:g.slug},{name:g.name,slug:g.slug,parent:parentId},{upsert:true}); }
  for (const e of EXERCISES) await Exercise.updateOne({name:e.name},{...e,isCustom:false},{upsert:true});
  return NextResponse.json({ ok:true, exercises: EXERCISES.length, muscleGroups: MUSCLE_GROUPS.length }); }
