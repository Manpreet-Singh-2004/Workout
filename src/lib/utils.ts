export function epley1RM(weight: number, reps: number) { if (reps <= 0) return 0; if (reps === 1) return weight; return Math.round(weight * (1 + reps/30) * 10)/10; }
export function setVolume(weight: number, reps: number) { return weight * reps; }
export function suggestNextWeight(last: {weightKg:number; reps:number}[], targetRepMax: number) {
  if (!last.length) return null;
  const top = last[last.length-1];
  const allHitTop = last.every(s => s.reps >= targetRepMax);
  // L8: reason must not contain a stray "+" or embed a unit-specific value —
  // the caller renders the suggested weight itself in the user's unit.
  if (allHitTop) return { weightKg: Math.round((top.weightKg + 2.5)*10)/10, reason: "Hit top of rep range on all sets — try adding a small increment" };
  return { weightKg: top.weightKg, reason: `Stay at this weight and push reps toward ${targetRepMax}` };
}
export type Unit = "kg"|"lbs";
export function kgToUnit(kg: number, unit: Unit) { return unit === "lbs" ? Math.round(kg*2.20462*10)/10 : kg; }
export function unitToKg(v: number, unit: Unit) { return unit === "lbs" ? Math.round((v/2.20462)*10)/10 : v; }
export function fmtWeight(kg: number, unit: Unit) { return `${kgToUnit(kg, unit)} ${unit}`; }
// L10: day/month keys from LOCAL date components (never toISOString, which is UTC).
export function localDateKey(d: Date | string) { const x = new Date(d); return `${x.getFullYear()}-${String(x.getMonth()+1).padStart(2,"0")}-${String(x.getDate()).padStart(2,"0")}`; }
export function localMonthKey(d: Date | string) { return localDateKey(d).slice(0,7); }
// (f): a completed workout that rounds to 0 minutes shows "<1m", not "0m".
export function fmtDurationMin(min?: number | null) { if (min == null) return ""; if (min <= 0) return "<1m"; if (min < 60) return `${min}m`; const h = Math.floor(min/60), r = min%60; return r ? `${h}h ${r}m` : `${h}h`; }
export function fmtElapsed(totalSec: number) { const s = Math.max(0, Math.floor(totalSec)); const h = Math.floor(s/3600), m = Math.floor((s%3600)/60), ss = s%60; const mm = String(m).padStart(2,"0"), sss = String(ss).padStart(2,"0"); return h > 0 ? `${h}:${mm}:${sss}` : `${mm}:${sss}`; }
// L6: keep only exercises that have at least one completed set, and only those sets.
export function completedOnly<T extends { sets: { isCompleted?: boolean }[] }>(exercises: T[]): T[] {
  return exercises.map(ex => ({ ...ex, sets: ex.sets.filter(s => s.isCompleted !== false) })).filter(ex => ex.sets.length > 0);
}
