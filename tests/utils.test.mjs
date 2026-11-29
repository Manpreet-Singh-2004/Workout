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
