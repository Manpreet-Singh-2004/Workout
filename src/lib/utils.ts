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
// D5: converting a number between units — the ONLY safe way to change the
// unit a value is expressed in. Carrying the number across a unit switch and
// just swapping its label silently changes what it means (a 225 lbs target
// relabelled "225 kg" is a different, much heavier target).
export function convertUnitValue(v: number, from: Unit, to: Unit): number {
  if (from === to || !Number.isFinite(v)) return v;
  return kgToUnit(unitToKg(v, from), to);
}
export function convertUnitString(v: string, from: Unit, to: Unit): string {
  if (v === "" || from === to) return v;
  const n = Number(v);
  return Number.isFinite(n) ? String(convertUnitValue(n, from, to)) : v;
}
// D3/D4: unit-bearing notes are built as SINGLE strings here instead of being
// assembled in JSX from text fragments around a {unit} expression. The JSX
// assembly was whitespace-fragile (Moonshine read the Settings note as both
// "in kg" and "inkg"), and the workouts hint cheerfully rendered the
// hard-coded default unit ("kg") before the real preference had loaded —
// D3's stale "(kg)" for an lbs user after a draft restore. The hint therefore
// takes unitLoaded and names NO unit until the preference has actually
// loaded; after that it always renders the loaded preference.
export function workoutsHint(unitLoaded: boolean, unit: Unit): string {
  const unitBit = unitLoaded ? ` (${unit})` : "";
  return `Only sets you tick ✓ are saved. Weights are entered in your preferred unit${unitBit} and stored normalised in kg. Your in-progress workout is auto-saved on this device as you go, so a reload or closed tab will not lose it.`;
}
export function settingsWeightNote(unit: Unit): string {
  return `Weight is shown and entered in ${unit}; it is stored in kg.`;
}
export function progressWeightNote(unit: Unit): string {
  return `Weight, fat mass, FFM and TBW are entered in ${unit} and stored in kg. Photo upload/storage is not built yet — paste a photo URL for now; photos below can be compared by date.`;
}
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
// R1: "previous performance" history must ignore zero-weight sets. Sessions saved
// before the L6 fix contain invented completed sets at 0 kg for exercises that
// were never actually performed; if those feed "Last time", prefill or the
// next-weight suggestion, every new workout gets poisoned with "try 0 kg".
// Only completed sets with real weight count as history.
export function historySets<T extends { isCompleted?: boolean; weightKg?: number }>(sets: T[] | undefined): T[] {
  return (sets || []).filter(s => s.isCompleted !== false && (s.weightKg || 0) > 0);
}
// R5a: collapse a measurement series to ONE point per local day (the last
// record of the day wins) so same-day entries stop repeating the x-axis label.
export function dailyPoints<T extends Record<string, any>>(list: T[], key: string, convert?: (v: number) => number): { date: string; value: number }[] {
  const byDay = new Map<string, number>();
  for (const m of list) { if (m[key] == null) continue; byDay.set(localDateKey(m.date), convert ? convert(m[key]) : m[key]); }
  return [...byDay.entries()].map(([k, v]) => ({ date: new Date(k + "T12:00:00").toLocaleDateString(), value: v }));
}
// R5b: latest value PER FIELD across a history sorted ascending by date — a
// weight-only log must not erase the last known waist / body-fat / etc.
export function latestPerField<T extends Record<string, any>>(list: T[], fields: string[]): Record<string, { value: any; date: any } | undefined> {
  const out: Record<string, { value: any; date: any } | undefined> = {};
  for (const f of fields) out[f] = undefined;
  for (let i = list.length - 1; i >= 0; i--) { const m = list[i];
    for (const f of fields) { if (out[f] === undefined && m[f] != null) out[f] = { value: m[f], date: m.date }; } }
  return out;
}
// L13b/R-adherence: missed planned days for a program schedule. Counting starts
// at the LATER of (today - 28 days) and the program's creation date — days
// before the program existed can never be "missed". A planned day counts as
// missed when it is strictly before today and no session happened that day.
export function missedPlannedDates(schedule: number[], createdAt: Date | string | null | undefined, sessionDays: Set<string>, today: Date = new Date()): string[] {
  if (!schedule?.length) return [];
  const t = new Date(today); t.setHours(0, 0, 0, 0);
  const since = new Date(t); since.setDate(since.getDate() - 28);
  const created = createdAt ? new Date(createdAt) : since; created.setHours(0, 0, 0, 0);
  const from = created > since ? created : since;
  const out: string[] = [];
  for (let d = new Date(from); d < t; d.setDate(d.getDate() + 1)) {
    if (schedule.includes(d.getDay()) && !sessionDays.has(localDateKey(d))) out.push(localDateKey(d));
  }
  return out;
}
// Plate calculator: greedy largest-first loading per side. Unit-agnostic —
// target, bar and plates must all be in the same unit.
export const PLATES_KG = [25, 20, 15, 10, 5, 2.5, 1.25, 0.5];
export const PLATES_LBS = [45, 35, 25, 10, 5, 2.5, 1.25];
export function plateCalc(target: number, bar: number, plates: number[]) {
  if (!(target > bar)) return { perSide: [] as { plate: number; count: number }[], achieved: bar, remainder: Math.round((target - bar) * 100) / 100 };
  let remaining = (target - bar) / 2;
  const perSide: { plate: number; count: number }[] = [];
  for (const p of plates) { const n = Math.floor((remaining + 1e-9) / p); if (n > 0) { perSide.push({ plate: p, count: n }); remaining = Math.round((remaining - n * p) * 1000) / 1000; } }
  const loaded = perSide.reduce((a, x) => a + x.plate * x.count, 0);
  const achieved = bar + 2 * loaded;
  return { perSide, achieved, remainder: Math.round((target - achieved) * 100) / 100 };
}
// N6: PR lists must show ONE best per exercise + metric. Sessions insert a new
// PR document every time a best is beaten, so the raw collection holds the
// whole history of bests (e.g. Bench "max reps" at 82.5, 85, 87.5 and 90 kg).
// For display we keep only the single best record per exercise+type:
// value-based metrics compare on value; max_reps_at_weight compares on reps
// first and then on the weight those reps were done at (12 @ 90 beats 12 @ 85).
export function dedupePRs<T extends { exerciseId?: any; exerciseName?: string; type: string; value?: number; reps?: number; weightKg?: number; achievedAt?: any }>(records: T[]): T[] {
  const score = (p: T): [number, number] => p.type === "max_reps_at_weight" ? [p.reps ?? p.value ?? 0, p.weightKg ?? 0] : [p.value ?? 0, 0];
  const best = new Map<string, T>();
  for (const p of records || []) {
    const k = `${p.exerciseId ?? p.exerciseName ?? ""}:${p.type}`;
    const cur = best.get(k);
    if (!cur) { best.set(k, p); continue; }
    const [a1, a2] = score(p), [b1, b2] = score(cur);
    if (a1 > b1 || (a1 === b1 && a2 > b2) || (a1 === b1 && a2 === b2 && new Date(p.achievedAt || 0).getTime() > new Date(cur.achievedAt || 0).getTime())) best.set(k, p);
  }
  return [...best.values()];
}
// N5: the in-progress (live) workout is persisted as a local draft so a reload
// or an accidental tab close on the phone cannot wipe unsaved work. The draft
// is plain JSON in localStorage; parseDraft validates the shape defensively
// because stored data can be stale or hand-edited.
export const WORKOUT_DRAFT_KEY = "forgeTrack.inProgressWorkout.v1";
// C1: a single shared key leaked one user's draft into the next user's
// session on a shared device. Drafts are now keyed per user id AND carry the
// owner id inside, and a draft is only restored for its owner.
export function draftKeyFor(userId?: string | null): string {
  return userId ? `${WORKOUT_DRAFT_KEY}.${userId}` : WORKOUT_DRAFT_KEY;
}
// C3: drafts used to live forever — a weeks-old draft resurrected silently.
// Drafts now expire 7 days after they were last saved.
export const WORKOUT_DRAFT_TTL_MS = 7 * 24 * 3600 * 1000;
export type WorkoutDraftRest = { endsAt: number; totalSec: number; label: string };
export type WorkoutDraft = { v: 1; savedAt: number; userId: string; title: string; templateId: string; programId: string; startedAt: string | null; unit: Unit; rows: any[]; rest: WorkoutDraftRest | null };
export function serializeDraft(d: Omit<WorkoutDraft, "v" | "savedAt">): string {
  return JSON.stringify({ v: 1, savedAt: Date.now(), ...d });
}
// C4: validate every SET, not just the row shell. A corrupt set (null, or a
// non-numeric weight/reps) used to pass validation and then white-screen
// /workouts at render time (s.weight on null throws, and there is no error
// boundary). Bad sets are dropped; a row left with no valid sets is dropped.
function sanitizeDraftSet(s: any): any | null {
  if (!s || typeof s !== "object" || Array.isArray(s)) return null;
  const weight = Number(s.weight), reps = Number(s.reps);
  if (!Number.isFinite(weight) || !Number.isFinite(reps)) return null;
  const restSeconds = Number(s.restSeconds);
  return { weight, reps, type: typeof s.type === "string" ? s.type : "working",
    rpe: typeof s.rpe === "string" ? s.rpe : (typeof s.rpe === "number" && Number.isFinite(s.rpe) ? String(s.rpe) : ""),
    restSeconds: Number.isFinite(restSeconds) ? restSeconds : 90, done: s.done === true };
}
export function parseDraft(raw: string | null | undefined, opts?: { userId?: string | null; now?: number }): WorkoutDraft | null {
  if (!raw) return null;
  try {
    const d = JSON.parse(raw);
    if (!d || d.v !== 1 || !Array.isArray(d.rows)) return null;
    const savedAt = Number(d.savedAt) || 0;
    const now = opts?.now ?? Date.now();
    if (!savedAt || now - savedAt > WORKOUT_DRAFT_TTL_MS) return null; // C3: expired (or undated) draft
    const userId = typeof d.userId === "string" ? d.userId : "";
    if (opts?.userId && userId !== opts.userId) return null; // C1: not the signed-in user's draft
    const rows: any[] = [];
    for (const r of d.rows) {
      if (!r || typeof r.exerciseId !== "string" || !Array.isArray(r.sets)) return null;
      const sets = r.sets.map(sanitizeDraftSet).filter(Boolean);
      if (!sets.length) continue; // every set was corrupt — drop the row rather than crash on it
      rows.push({ ...r, sets });
    }
    if (!rows.length) return null;
    // Rest timer state rides along so a reload mid-rest restores the banner
    // with its original end time instead of silently dropping it.
    const rest = d.rest && typeof d.rest === "object" && Number.isFinite(Number(d.rest.endsAt)) && Number(d.rest.endsAt) > 0 && Number.isFinite(Number(d.rest.totalSec))
      ? { endsAt: Number(d.rest.endsAt), totalSec: Number(d.rest.totalSec), label: typeof d.rest.label === "string" ? d.rest.label : "" } : null;
    return { v: 1, savedAt, userId, title: typeof d.title === "string" ? d.title : "Workout",
      templateId: typeof d.templateId === "string" ? d.templateId : "", programId: typeof d.programId === "string" ? d.programId : "",
      startedAt: typeof d.startedAt === "string" ? d.startedAt : null, unit: d.unit === "lbs" ? "lbs" : "kg", rows, rest };
  } catch { return null; }
}
// C5: the rebuilt set rows had no client-side bounds — one out-of-range value
// (RPE 11, negative reps) failed the ENTIRE save with a raw server error.
// Inputs are clamped inline to the same ranges the server enforces.
export function clampSetInput(field: "weight" | "reps" | "rpe" | "restSeconds", value: number): number {
  if (!Number.isFinite(value)) return 0;
  if (field === "weight") return Math.min(1000, Math.max(0, value));
  if (field === "reps") return Math.min(1000, Math.max(0, Math.round(value)));
  if (field === "rpe") return Math.min(10, Math.max(1, value));
  return Math.min(86400, Math.max(0, Math.round(value))); // restSeconds
}
// --- Guided Start Workout flow ---------------------------------------------
// Dashboard -> /workouts/start -> /workouts?pick=... The helpers below are
// the shared, testable core: the start screen and the workouts page must
// agree on what "needs training", "last time" and "prefill" mean, so none of
// them is re-implemented per page.
// "Needs training" is the analytics definition, unchanged: a group with NO
// primary sets this week (weeklyPrimary is keyed by targetMuscleGroup and
// counts completed non-warmup sets — see src/app/api/analytics/route.ts).
export function groupsNeedingTraining(allGroups: string[], weeklyPrimary: Record<string, number>): string[] {
  return (allGroups || []).filter(g => !(weeklyPrimary?.[g] > 0));
}
// A group page lists an exercise when the group is its target group OR its
// major (specific) group — the same $or the exercises API applies for its
// ?group= filter, so the two can never disagree about membership.
export function exercisesForGroup<T extends { targetMuscleGroup?: string; majorTargetGroup?: string }>(exercises: T[], group: string): T[] {
  if (!group) return [];
  return (exercises || []).filter(e => e.targetMuscleGroup === group || e.majorTargetGroup === group);
}
// The hand-off from the start screen to /workouts is a comma-separated id
// list in the query string. Parsing de-duplicates and drops blanks, so a
// hand-edited or double-fired URL can never queue the same exercise twice.
export function parsePickParam(raw: string | null | undefined): string[] {
  if (!raw) return [];
  const seen = new Set<string>(); const out: string[] = [];
  for (const part of raw.split(",")) { const id = part.trim(); if (id && !seen.has(id)) { seen.add(id); out.push(id); } }
  return out;
}
// R1, shared: previous performance for an exercise = the most recent session
// (callers pass sessions newest-first, as /api/sessions returns them) whose
// entry for it contains REAL sets (historySets). Sessions whose only entry
// is invented 0 kg sets are skipped; no real history anywhere -> null.
export function prevPerformanceFor(sessions: any[] | undefined, exerciseId: string): any | null {
  for (const s of sessions || []) {
    const ex = (s.exercises || []).find((e: any) => String(e.exerciseId) === String(exerciseId));
    if (!ex) continue;
    const real = historySets(ex.sets);
    if (real.length) return { ...ex, sets: real };
  }
  return null;
}
// L8, shared: prefill = the SUGGESTED next weight when a suggestion applies,
// otherwise the last working set's weight; reps come from the last working
// set. Warm-up sets never count as the previous performance.
export function prefillFromPrev(prev: any | null, targetRepMax: number): { weightKg: number; reps: number; suggestion: any } | null {
  if (!prev) return null;
  const working = (prev.sets || []).filter((s: any) => s.type !== "warmup");
  if (!working.length) return null;
  const lastSet = working[working.length - 1];
  const sugg = suggestNextWeight(working.map((s: any) => ({ weightKg: s.weightKg, reps: s.reps })), targetRepMax);
  return { weightKg: sugg ? sugg.weightKg : lastSet.weightKg, reps: lastSet?.reps || 0, suggestion: sugg };
}
// Build the live-workout rows for a picked set of exercise ids, in pick
// order. Unknown ids are skipped and duplicates collapse (parsePickParam
// already dedupes; this guards the raw-array case too). Each row gets
// setsPerExercise sets (3, matching template behaviour) prefilled from the
// last performance in the user's unit, or blank defaults when there is none.
export function buildPickedRows(pickedIds: string[], exercises: any[], sessions: any[], unit: Unit, setsPerExercise = 3): any[] {
  const byId = new Map((exercises || []).map((e: any) => [String(e._id), e]));
  const seen = new Set<string>(); const rows: any[] = [];
  for (const id of pickedIds || []) {
    const key = String(id);
    if (seen.has(key)) continue; seen.add(key);
    const ex = byId.get(key); if (!ex) continue;
    const pf = prefillFromPrev(prevPerformanceFor(sessions, key), 12);
    rows.push({ exerciseId: key, nameSnapshot: ex.name, targetRepMax: 12,
      sets: Array.from({ length: Math.max(1, setsPerExercise) }, () => ({ weight: pf ? kgToUnit(pf.weightKg, unit) : 0, reps: pf?.reps || 10, type: "working", rpe: "", restSeconds: 90, done: false })) });
  }
  return rows;
}
// Merge picked rows into a workout already on the page WITHOUT ever adding
// an exercise that is already there — the bulk-add path is functional and
// idempotent, so re-applying the same pick is a no-op.
export function mergePickedRows(existing: any[], picked: any[]): any[] {
  const have = new Set((existing || []).map((r: any) => String(r.exerciseId)));
  return [...(existing || []), ...(picked || []).filter((r: any) => !have.has(String(r.exerciseId)))];
}
// Warm-up calculator: percentage ramp before the working weight, rounded to
// the nearest loadable step. Unit-agnostic (pass step in the same unit).
export function warmupSets(working: number, step = 2.5) {
  const round = (v: number) => Math.round(v / step) * step;
  return [{ pct: 40, reps: 5 }, { pct: 60, reps: 3 }, { pct: 80, reps: 2 }]
    .map(s => ({ ...s, weight: round(working * s.pct / 100) }))
    .filter(s => s.weight > 0 && s.weight < working);
}
