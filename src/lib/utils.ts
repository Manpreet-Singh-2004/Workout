export function epley1RM(weight: number, reps: number) { if (reps <= 0) return 0; if (reps === 1) return weight; return Math.round(weight * (1 + reps/30) * 10)/10; }
export function setVolume(weight: number, reps: number) { return weight * reps; }
export function suggestNextWeight(last: {weightKg:number; reps:number}[], targetRepMax: number) {
  if (!last.length) return null;
  const top = last[last.length-1];
  const allHitTop = last.every(s => s.reps >= targetRepMax);
  if (allHitTop) return { weightKg: Math.round((top.weightKg + 2.5)*10)/10, reason: `Hit top of rep range on all sets — try +2.5kg` };
  return { weightKg: top.weightKg, reason: `Stay at ${top.weightKg}kg and push reps toward ${targetRepMax}` };
}
export type Unit = "kg"|"lbs";
export function kgToUnit(kg: number, unit: Unit) { return unit === "lbs" ? Math.round(kg*2.20462*10)/10 : kg; }
export function unitToKg(v: number, unit: Unit) { return unit === "lbs" ? Math.round((v/2.20462)*10)/10 : v; }
export function fmtWeight(kg: number, unit: Unit) { return `${kgToUnit(kg, unit)} ${unit}`; }
