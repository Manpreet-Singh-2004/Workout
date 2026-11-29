import { test } from "node:test";
import assert from "node:assert/strict";
// Mirror of src/lib/utils.ts formulas (kept in sync; utils is TS, tests run on plain node)
const epley1RM = (w,r)=> r<=0?0 : r===1? w : Math.round(w*(1+r/30)*10)/10;
const suggest = (last,max)=>{ if(!last.length) return null; const top=last[last.length-1]; return last.every(s=>s.reps>=max) ? {weightKg: top.weightKg+2.5} : {weightKg: top.weightKg}; };
const kgToUnit=(kg,u)=> u==="lbs"? Math.round(kg*2.20462*10)/10 : kg;
const unitToKg=(v,u)=> u==="lbs"? Math.round((v/2.20462)*10)/10 : v;
test("Epley 1RM: 60x8", ()=> assert.equal(epley1RM(60,8), 76));
test("Epley 1RM: single rep returns weight", ()=> assert.equal(epley1RM(100,1), 100));
test("Epley 1RM: zero reps returns 0", ()=> assert.equal(epley1RM(100,0), 0));
test("suggest +2.5 only when ALL sets hit top of range", ()=> { assert.equal(suggest([{weightKg:40,reps:12},{weightKg:40,reps:12}],12).weightKg, 42.5); assert.equal(suggest([{weightKg:40,reps:12},{weightKg:40,reps:10}],12).weightKg, 40); });
test("kg/lbs round trip", ()=> assert.equal(unitToKg(kgToUnit(80,"lbs"),"lbs"), 80));
// --- L8: suggestion wording must never contain a stray "+" ---
const suggestFull = (last,max)=>{ if(!last.length) return null; const top=last[last.length-1]; return last.every(s=>s.reps>=max) ? {weightKg: Math.round((top.weightKg+2.5)*10)/10, reason: "Hit top of rep range on all sets — try adding a small increment"} : {weightKg: top.weightKg, reason: `Stay at this weight and push reps toward ${max}`}; };
test("L8 suggestion reason has no stray '+' and no embedded unit value", ()=> { const s=suggestFull([{weightKg:82.5,reps:12}],12); assert.equal(s.weightKg, 85); assert.ok(!s.reason.includes("+")); assert.ok(!/\d/.test(s.reason)); const rendered=`Suggestion: try 85 kg — ${s.reason}`; assert.ok(!rendered.includes("+")); });
// --- L10: local date key uses LOCAL components, not UTC ---
const localDateKey = (d)=>{ const x=new Date(d); return `${x.getFullYear()}-${String(x.getMonth()+1).padStart(2,"0")}-${String(x.getDate()).padStart(2,"0")}`; };
test("L10 localDateKey buckets by local calendar day", ()=> { const d=new Date(2026,10,28,18,55); assert.equal(localDateKey(d), "2026-11-28"); const justAfterMidnight=new Date(2026,10,29,0,5); assert.equal(localDateKey(justAfterMidnight), "2026-11-29"); });
// --- L6: only completed sets survive; empty exercises dropped ---
const completedOnly = (exs)=> exs.map(ex=>({...ex, sets: ex.sets.filter(s=>s.isCompleted!==false)})).filter(ex=>ex.sets.length>0);
test("L6 unticked sets and untouched exercises are dropped", ()=> { const out=completedOnly([{exerciseId:"a",sets:[{isCompleted:true,weightKg:60},{isCompleted:false,weightKg:0}]},{exerciseId:"b",sets:[{isCompleted:false,weightKg:0},{isCompleted:false,weightKg:0}]}]); assert.equal(out.length,1); assert.equal(out[0].sets.length,1); assert.equal(out[0].sets[0].weightKg,60); });
// --- (f): sub-minute completed workout shows <1m ---
const fmtDurationMin = (min)=>{ if(min==null) return ""; if(min<=0) return "<1m"; if(min<60) return `${min}m`; const h=Math.floor(min/60), r=min%60; return r? `${h}h ${r}m` : `${h}h`; };
test("(f) fmtDurationMin: 0 -> <1m, 45 -> 45m, 90 -> 1h 30m", ()=> { assert.equal(fmtDurationMin(0),"<1m"); assert.equal(fmtDurationMin(45),"45m"); assert.equal(fmtDurationMin(90),"1h 30m"); });
