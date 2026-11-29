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
// --- Body composition (TANITA slip): mass fields convert lbs -> kg for storage ---
test("body composition slip values convert to kg storage", ()=> {
  assert.equal(unitToKg(150.2,"lbs"), 68.1);   // weight
  assert.equal(unitToKg(13.8,"lbs"), 6.3);     // fat mass
  assert.equal(unitToKg(136.4,"lbs"), 61.9);   // fat-free mass (FFM)
  assert.equal(unitToKg(99.8,"lbs"), 45.3);    // total body water (TBW)
  // fat mass + FFM should reconstruct body weight within rounding
  assert.ok(Math.abs((unitToKg(13.8,"lbs")+unitToKg(136.4,"lbs")) - unitToKg(150.2,"lbs")) <= 0.2);
  // kg users store values unchanged
  assert.equal(unitToKg(6.3,"kg"), 6.3);
});
// Mirror of the Progress form payload builder for the new fields:
// blanks become undefined (field omitted), mass fields go through unitToKg.
const compPayload = (f,u)=>{ const num=(v)=>v?Number(v):undefined; const mass=(v)=>v?unitToKg(Number(v),u):undefined;
  return { bodyFatPct:num(f.bf), fatMassKg:mass(f.fatMass), fatFreeMassKg:mass(f.ffm), totalBodyWaterKg:mass(f.tbw),
    bmi:num(f.bmi), bmrKcal:num(f.bmr), impedanceOhms:num(f.impedance), bodyType:f.bodyType||undefined }; };
test("body composition payload: slip in lbs, blanks omitted", ()=> {
  const p = compPayload({bf:"9.2",fatMass:"13.8",ffm:"136.4",tbw:"99.8",bmi:"23.5",bmr:"1716",impedance:"471",bodyType:"Athletic"},"lbs");
  assert.deepEqual(p, { bodyFatPct:9.2, fatMassKg:6.3, fatFreeMassKg:61.9, totalBodyWaterKg:45.3, bmi:23.5, bmrKcal:1716, impedanceOhms:471, bodyType:"Athletic" });
  const blank = compPayload({bf:"",fatMass:"",ffm:"",tbw:"",bmi:"",bmr:"",impedance:"",bodyType:""},"kg");
  assert.ok(Object.values(blank).every(v=>v===undefined));
});
// --- R1: previous-performance history ignores invented zero-weight sets ---
const historySets = (sets)=> (sets||[]).filter(s=>s.isCompleted!==false && (s.weightKg||0)>0);
const prevFor = (history, id)=>{ for(const s of history){ const ex=(s.exercises||[]).find(e=>e.exerciseId===id); if(!ex) continue; const real=historySets(ex.sets); if(real.length) return {...ex, sets: real}; } return null; };
test("R1 zero-weight history is skipped for an older real session", ()=> {
  const history=[ {exercises:[{exerciseId:"ohp", sets:[{weightKg:0,reps:8,isCompleted:true},{weightKg:0,reps:8,isCompleted:true}]}]},
                  {exercises:[{exerciseId:"ohp", sets:[{weightKg:30,reps:8,isCompleted:true}]}]} ];
  const prev=prevFor(history,"ohp"); assert.equal(prev.sets.length,1); assert.equal(prev.sets[0].weightKg,30);
  assert.equal(prevFor([history[0]],"ohp"), null); // only invented history -> no previous performance at all
});
// --- R5a: one chart point per local day, last log of the day wins ---
const localDateKey2 = (d)=>{ const x=new Date(d); return `${x.getFullYear()}-${String(x.getMonth()+1).padStart(2,"0")}-${String(x.getDate()).padStart(2,"0")}`; };
const dailyPoints = (list,key,convert)=>{ const byDay=new Map(); for(const m of list){ if(m[key]==null) continue; byDay.set(localDateKey2(m.date), convert?convert(m[key]):m[key]); } return [...byDay.entries()].map(([k,v])=>({date:k, value:v})); };
test("R5a same-day measurements collapse to one point (last wins)", ()=> {
  const pts=dailyPoints([{date:new Date(2026,10,28,9),weightKg:81},{date:new Date(2026,10,28,19),weightKg:81.5},{date:new Date(2026,10,29,9),weightKg:82}],"weightKg");
  assert.equal(pts.length,2); assert.equal(pts[0].value,81.5); assert.equal(pts[1].value,82);
});
// --- R5b: latest value per field survives a later weight-only log ---
const latestPerField = (list,fields)=>{ const out={}; for(const f of fields) out[f]=undefined;
  for(let i=list.length-1;i>=0;i--){ const m=list[i]; for(const f of fields){ if(out[f]===undefined && m[f]!=null) out[f]={value:m[f], date:m.date}; } } return out; };
test("R5b weight-only log does not erase last known waist or body fat", ()=> {
  const list=[{date:"d1",weightKg:81,waistCm:84,bodyFatPct:18},{date:"d2",weightKg:81.5}];
  const lf=latestPerField(list,["weightKg","waistCm","bodyFatPct"]);
  assert.equal(lf.weightKg.value,81.5); assert.equal(lf.waistCm.value,84); assert.equal(lf.waistCm.date,"d1"); assert.equal(lf.bodyFatPct.value,18);
});
// --- Adherence: counting starts at program creation, never before ---
const missedPlannedDates = (schedule, createdAt, sessionDays, today)=>{ if(!schedule?.length) return [];
  const t=new Date(today); t.setHours(0,0,0,0); const since=new Date(t); since.setDate(since.getDate()-28);
  const created=createdAt? new Date(createdAt): since; created.setHours(0,0,0,0); const from= created>since? created: since;
  const out=[]; for(let d=new Date(from); d<t; d.setDate(d.getDate()+1)){ if(schedule.includes(d.getDay()) && !sessionDays.has(localDateKey2(d))) out.push(localDateKey2(d)); } return out; };
test("adherence: program created Sat Nov 28 has no missed days by Sun Nov 29", ()=> {
  assert.deepEqual(missedPlannedDates([1,3,5], new Date(2026,10,28,18,0), new Set(["2026-11-28"]), new Date(2026,10,29,12,0)), []);
});
test("adherence: Mon/Wed/Fri program created Mon Nov 23, workouts only Sat -> 3 missed", ()=> {
  assert.deepEqual(missedPlannedDates([1,3,5], new Date(2026,10,23,9,0), new Set(["2026-11-28"]), new Date(2026,10,29,12,0)), ["2026-11-23","2026-11-25","2026-11-27"]);
});
// --- Plate calculator ---
const plateCalc = (target,bar,plates)=>{ if(!(target>bar)) return {perSide:[], achieved:bar, remainder:Math.round((target-bar)*100)/100};
  let remaining=(target-bar)/2; const perSide=[]; for(const p of plates){ const n=Math.floor((remaining+1e-9)/p); if(n>0){ perSide.push({plate:p,count:n}); remaining=Math.round((remaining-n*p)*1000)/1000; } }
  const loaded=perSide.reduce((a,x)=>a+x.plate*x.count,0); const achieved=bar+2*loaded; return {perSide, achieved, remainder:Math.round((target-achieved)*100)/100}; };
test("plate calc: 100 kg on a 20 kg bar = 25+15 per side, exact", ()=> {
  const r=plateCalc(100,20,[25,20,15,10,5,2.5,1.25,0.5]); assert.deepEqual(r.perSide,[{plate:25,count:1},{plate:15,count:1}]); assert.equal(r.achieved,100); assert.equal(r.remainder,0);
});
test("plate calc: unachievable target reports the shortfall", ()=> {
  const r=plateCalc(100.7,20,[25,20,15,10,5,2.5,1.25,0.5]); assert.equal(r.achieved,100); assert.equal(r.remainder,0.7);
});
// --- Warm-up calculator ---
const warmupSets = (working, step=2.5)=>{ const round=(v)=>Math.round(v/step)*step;
  return [{pct:40,reps:5},{pct:60,reps:3},{pct:80,reps:2}].map(s=>({...s, weight:round(working*s.pct/100)})).filter(s=>s.weight>0 && s.weight<working); };
test("warmup ramp: 100 kg -> 40x5, 60x3, 80x2", ()=> {
  assert.deepEqual(warmupSets(100).map(s=>[s.weight,s.reps]), [[40,5],[60,3],[80,2]]);
});
// --- N6: PR lists show ONE best per exercise + metric ---
const dedupePRs = (records)=>{ const score=(p)=> p.type==="max_reps_at_weight" ? [p.reps ?? p.value ?? 0, p.weightKg ?? 0] : [p.value ?? 0, 0];
  const best=new Map(); for(const p of records||[]){ const k=`${p.exerciseId ?? p.exerciseName ?? ""}:${p.type}`; const cur=best.get(k);
    if(!cur){ best.set(k,p); continue; } const [a1,a2]=score(p), [b1,b2]=score(cur);
    if(a1>b1 || (a1===b1 && a2>b2) || (a1===b1 && a2===b2 && new Date(p.achievedAt||0).getTime() > new Date(cur.achievedAt||0).getTime())) best.set(k,p); } return [...best.values()]; };
test("N6 max reps collapses to the single best (most reps, then heaviest)", ()=> {
  const rows=[ {exerciseId:"bench",type:"max_reps_at_weight",reps:12,weightKg:82.5,value:12},
               {exerciseId:"bench",type:"max_reps_at_weight",reps:12,weightKg:90,value:12},
               {exerciseId:"bench",type:"max_reps_at_weight",reps:12,weightKg:85,value:12},
               {exerciseId:"bench",type:"max_reps_at_weight",reps:12,weightKg:87.5,value:12} ];
  const out=dedupePRs(rows); assert.equal(out.length,1); assert.equal(out[0].weightKg,90);
});
test("N6 estimated 1RM keeps the highest value; different exercises/metrics stay separate", ()=> {
  const rows=[ {exerciseId:"bench",type:"estimated_1rm",value:122.5}, {exerciseId:"bench",type:"estimated_1rm",value:126},
               {exerciseId:"bench",type:"max_weight",value:100}, {exerciseId:"ohp",type:"estimated_1rm",value:45} ];
  const out=dedupePRs(rows); assert.equal(out.length,3);
  assert.equal(out.find(p=>p.exerciseId==="bench"&&p.type==="estimated_1rm").value,126);
});
// --- N5: in-progress workout draft survives a reload (serialize/parse) ---
const serializeDraft = (d)=> JSON.stringify({ v:1, savedAt: 1700000000000, ...d });
const parseDraft = (raw)=>{ if(!raw) return null; try { const d=JSON.parse(raw);
    if(!d || d.v!==1 || !Array.isArray(d.rows)) return null;
    for(const r of d.rows){ if(!r || typeof r.exerciseId!=="string" || !Array.isArray(r.sets)) return null; }
    return { v:1, savedAt:Number(d.savedAt)||0, title: typeof d.title==="string"? d.title : "Workout",
      templateId: typeof d.templateId==="string"? d.templateId : "", programId: typeof d.programId==="string"? d.programId : "",
      startedAt: typeof d.startedAt==="string"? d.startedAt : null, unit: d.unit==="lbs"? "lbs":"kg", rows: d.rows };
  } catch { return null; } };
test("N5 draft round-trips: rows, startedAt and unit survive", ()=> {
  const rows=[{exerciseId:"bench",nameSnapshot:"Bench Press",targetRepMax:10,sets:[{weight:92.5,reps:12,type:"working",rpe:"8",restSeconds:120,done:true}]}];
  const d=parseDraft(serializeDraft({ title:"Push", templateId:"t1", programId:"p1", startedAt:"2026-11-28T20:00:00.000Z", unit:"kg", rows }));
  assert.equal(d.title,"Push"); assert.equal(d.startedAt,"2026-11-28T20:00:00.000Z"); assert.equal(d.unit,"kg");
  assert.equal(d.rows[0].sets[0].weight,92.5); assert.equal(d.rows[0].sets[0].done,true);
});
test("N5 corrupt or foreign stored data is rejected, never crashes restore", ()=> {
  assert.equal(parseDraft(null), null); assert.equal(parseDraft("not json"), null);
  assert.equal(parseDraft('{"v":2,"rows":[]}'), null); assert.equal(parseDraft('{"v":1,"rows":[{"sets":[]}]}'), null);
  assert.equal(parseDraft('{"v":1,"rows":[],"unit":"stone"}').unit, "kg"); // unknown unit falls back to kg
});
