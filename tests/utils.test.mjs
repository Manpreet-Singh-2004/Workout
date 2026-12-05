import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
// C6: this suite used to RE-IMPLEMENT every function it tested as a local
// "mirror" — if a mirror drifted from src/lib/utils.ts, the suite still
// passed. Now the REAL module is compiled with the project's own TypeScript
// and imported, so the tests exercise the deployed code itself.
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const outDir = mkdtempSync(path.join(tmpdir(), "ft-utils-"));
execFileSync(process.execPath, [path.join(root, "node_modules", "typescript", "bin", "tsc"),
  path.join(root, "src", "lib", "utils.ts"), "--outDir", outDir,
  "--module", "es2022", "--target", "es2022", "--skipLibCheck"], { stdio: "inherit" });
const { epley1RM, suggestNextWeight, kgToUnit, unitToKg, localDateKey, completedOnly,
  fmtDurationMin, historySets, dailyPoints, latestPerField, missedPlannedDates,
  plateCalc, PLATES_KG, warmupSets, dedupePRs, serializeDraft, parseDraft,
  clampSetInput, draftKeyFor, WORKOUT_DRAFT_KEY, WORKOUT_DRAFT_TTL_MS,
  convertUnitValue, convertUnitString, workoutsHint, settingsWeightNote, progressWeightNote,
  groupsNeedingTraining, exercisesForGroup, parsePickParam, prevPerformanceFor,
  prefillFromPrev, buildPickedRows, mergePickedRows } =
  await import(pathToFileURL(path.join(outDir, "utils.js")).href);

test("Epley 1RM: 60x8", () => assert.equal(epley1RM(60, 8), 76));
test("Epley 1RM: single rep returns weight", () => assert.equal(epley1RM(100, 1), 100));
test("Epley 1RM: zero reps returns 0", () => assert.equal(epley1RM(100, 0), 0));
test("suggest +2.5 only when ALL sets hit top of range", () => {
  assert.equal(suggestNextWeight([{ weightKg: 40, reps: 12 }, { weightKg: 40, reps: 12 }], 12).weightKg, 42.5);
  assert.equal(suggestNextWeight([{ weightKg: 40, reps: 12 }, { weightKg: 40, reps: 10 }], 12).weightKg, 40);
});
test("kg/lbs round trip", () => assert.equal(unitToKg(kgToUnit(80, "lbs"), "lbs"), 80));
// --- L8: suggestion wording must never contain a stray "+" ---
test("L8 suggestion reason has no stray '+' and no embedded unit value", () => {
  const s = suggestNextWeight([{ weightKg: 82.5, reps: 12 }], 12);
  assert.equal(s.weightKg, 85); assert.ok(!s.reason.includes("+")); assert.ok(!/\d/.test(s.reason));
  const rendered = `Suggestion: try 85 kg — ${s.reason}`; assert.ok(!rendered.includes("+"));
});
// --- L10: local date key uses LOCAL components, not UTC ---
test("L10 localDateKey buckets by local calendar day", () => {
  const d = new Date(2026, 10, 28, 18, 55); assert.equal(localDateKey(d), "2026-11-28");
  const justAfterMidnight = new Date(2026, 10, 29, 0, 5); assert.equal(localDateKey(justAfterMidnight), "2026-11-29");
});
// --- L6: only completed sets survive; empty exercises dropped ---
test("L6 unticked sets and untouched exercises are dropped", () => {
  const out = completedOnly([{ exerciseId: "a", sets: [{ isCompleted: true, weightKg: 60 }, { isCompleted: false, weightKg: 0 }] }, { exerciseId: "b", sets: [{ isCompleted: false, weightKg: 0 }, { isCompleted: false, weightKg: 0 }] }]);
  assert.equal(out.length, 1); assert.equal(out[0].sets.length, 1); assert.equal(out[0].sets[0].weightKg, 60);
});
// --- (f): sub-minute completed workout shows <1m ---
test("(f) fmtDurationMin: 0 -> <1m, 45 -> 45m, 90 -> 1h 30m", () => {
  assert.equal(fmtDurationMin(0), "<1m"); assert.equal(fmtDurationMin(45), "45m"); assert.equal(fmtDurationMin(90), "1h 30m");
});
// --- Body composition (TANITA slip): mass fields convert lbs -> kg for storage ---
test("body composition slip values convert to kg storage", () => {
  assert.equal(unitToKg(150.2, "lbs"), 68.1);   // weight
  assert.equal(unitToKg(13.8, "lbs"), 6.3);     // fat mass
  assert.equal(unitToKg(136.4, "lbs"), 61.9);   // fat-free mass (FFM)
  assert.equal(unitToKg(99.8, "lbs"), 45.3);    // total body water (TBW)
  assert.ok(Math.abs((unitToKg(13.8, "lbs") + unitToKg(136.4, "lbs")) - unitToKg(150.2, "lbs")) <= 0.2);
  assert.equal(unitToKg(6.3, "kg"), 6.3);
});
// Contract test for the Progress page's measurement payload builder (that
// builder lives in the page, not in utils): blanks become undefined (field
// omitted) and mass fields convert through the REAL unitToKg above.
const compPayload = (f, u) => { const num = (v) => v ? Number(v) : undefined; const mass = (v) => v ? unitToKg(Number(v), u) : undefined;
  return { bodyFatPct: num(f.bf), fatMassKg: mass(f.fatMass), fatFreeMassKg: mass(f.ffm), totalBodyWaterKg: mass(f.tbw),
    bmi: num(f.bmi), bmrKcal: num(f.bmr), impedanceOhms: num(f.impedance), bodyType: f.bodyType || undefined }; };
test("body composition payload: slip in lbs, blanks omitted", () => {
  const p = compPayload({ bf: "9.2", fatMass: "13.8", ffm: "136.4", tbw: "99.8", bmi: "23.5", bmr: "1716", impedance: "471", bodyType: "Athletic" }, "lbs");
  assert.deepEqual(p, { bodyFatPct: 9.2, fatMassKg: 6.3, fatFreeMassKg: 61.9, totalBodyWaterKg: 45.3, bmi: 23.5, bmrKcal: 1716, impedanceOhms: 471, bodyType: "Athletic" });
  const blank = compPayload({ bf: "", fatMass: "", ffm: "", tbw: "", bmi: "", bmr: "", impedance: "", bodyType: "" }, "kg");
  assert.ok(Object.values(blank).every(v => v === undefined));
});
// --- R1: previous-performance history ignores invented zero-weight sets ---
test("R1 zero-weight history sets are filtered out", () => {
  const sets = [{ weightKg: 0, reps: 8, isCompleted: true }, { weightKg: 0, reps: 8, isCompleted: true }, { weightKg: 30, reps: 8, isCompleted: true }];
  const real = historySets(sets); assert.equal(real.length, 1); assert.equal(real[0].weightKg, 30);
  assert.equal(historySets(sets.slice(0, 2)).length, 0); // only invented history -> no previous performance at all
});
// --- R5a: one chart point per local day, last log of the day wins ---
test("R5a same-day measurements collapse to one point (last wins)", () => {
  const pts = dailyPoints([{ date: new Date(2026, 10, 28, 9), weightKg: 81 }, { date: new Date(2026, 10, 28, 19), weightKg: 81.5 }, { date: new Date(2026, 10, 29, 9), weightKg: 82 }], "weightKg");
  assert.equal(pts.length, 2); assert.equal(pts[0].value, 81.5); assert.equal(pts[1].value, 82);
});
// --- R5b: latest value per field survives a later weight-only log ---
test("R5b weight-only log does not erase last known waist or body fat", () => {
  const list = [{ date: "d1", weightKg: 81, waistCm: 84, bodyFatPct: 18 }, { date: "d2", weightKg: 81.5 }];
  const lf = latestPerField(list, ["weightKg", "waistCm", "bodyFatPct"]);
  assert.equal(lf.weightKg.value, 81.5); assert.equal(lf.waistCm.value, 84); assert.equal(lf.waistCm.date, "d1"); assert.equal(lf.bodyFatPct.value, 18);
});
// --- Adherence: counting starts at program creation, never before ---
test("adherence: program created Sat Nov 28 has no missed days by Sun Nov 29", () => {
  assert.deepEqual(missedPlannedDates([1, 3, 5], new Date(2026, 10, 28, 18, 0), new Set(["2026-11-28"]), new Date(2026, 10, 29, 12, 0)), []);
});
test("adherence: Mon/Wed/Fri program created Mon Nov 23, workouts only Sat -> 3 missed", () => {
  assert.deepEqual(missedPlannedDates([1, 3, 5], new Date(2026, 10, 23, 9, 0), new Set(["2026-11-28"]), new Date(2026, 10, 29, 12, 0)), ["2026-11-23", "2026-11-25", "2026-11-27"]);
});
// --- Plate calculator ---
test("plate calc: 100 kg on a 20 kg bar = 25+15 per side, exact", () => {
  const r = plateCalc(100, 20, PLATES_KG); assert.deepEqual(r.perSide, [{ plate: 25, count: 1 }, { plate: 15, count: 1 }]); assert.equal(r.achieved, 100); assert.equal(r.remainder, 0);
});
test("plate calc: unachievable target reports the shortfall", () => {
  const r = plateCalc(100.7, 20, PLATES_KG); assert.equal(r.achieved, 100); assert.equal(r.remainder, 0.7);
});
// --- Warm-up calculator ---
test("warmup ramp: 100 kg -> 40x5, 60x3, 80x2", () => {
  assert.deepEqual(warmupSets(100).map(s => [s.weight, s.reps]), [[40, 5], [60, 3], [80, 2]]);
});
// --- N6: PR lists show ONE best per exercise + metric ---
test("N6 max reps collapses to the single best (most reps, then heaviest)", () => {
  const rows = [{ exerciseId: "bench", type: "max_reps_at_weight", reps: 12, weightKg: 82.5, value: 12 },
                { exerciseId: "bench", type: "max_reps_at_weight", reps: 12, weightKg: 90, value: 12 },
                { exerciseId: "bench", type: "max_reps_at_weight", reps: 12, weightKg: 85, value: 12 },
                { exerciseId: "bench", type: "max_reps_at_weight", reps: 12, weightKg: 87.5, value: 12 }];
  const out = dedupePRs(rows); assert.equal(out.length, 1); assert.equal(out[0].weightKg, 90);
});
test("N6 estimated 1RM keeps the highest value; different exercises/metrics stay separate", () => {
  const rows = [{ exerciseId: "bench", type: "estimated_1rm", value: 122.5 }, { exerciseId: "bench", type: "estimated_1rm", value: 126 },
                { exerciseId: "bench", type: "max_weight", value: 100 }, { exerciseId: "ohp", type: "estimated_1rm", value: 45 }];
  const out = dedupePRs(rows); assert.equal(out.length, 3);
  assert.equal(out.find(p => p.exerciseId === "bench" && p.type === "estimated_1rm").value, 126);
});
// --- N5: in-progress workout draft survives a reload (serialize/parse) ---
const draftRows = [{ exerciseId: "bench", nameSnapshot: "Bench Press", targetRepMax: 10, sets: [{ weight: 92.5, reps: 12, type: "working", rpe: "8", restSeconds: 120, done: true }] }];
test("N5 draft round-trips: rows, startedAt and unit survive", () => {
  const d = parseDraft(serializeDraft({ userId: "u1", title: "Push", templateId: "t1", programId: "p1", startedAt: "2026-11-28T20:00:00.000Z", unit: "kg", rows: draftRows, rest: null }), { userId: "u1" });
  assert.equal(d.title, "Push"); assert.equal(d.startedAt, "2026-11-28T20:00:00.000Z"); assert.equal(d.unit, "kg");
  assert.equal(d.rows[0].sets[0].weight, 92.5); assert.equal(d.rows[0].sets[0].done, true);
});
test("N5 corrupt or foreign stored data is rejected, never crashes restore", () => {
  assert.equal(parseDraft(null), null); assert.equal(parseDraft("not json"), null);
  assert.equal(parseDraft('{"v":2,"rows":[]}'), null); assert.equal(parseDraft('{"v":1,"rows":[{"sets":[]}]}'), null);
  const legacy = JSON.parse(serializeDraft({ userId: "u1", title: "W", templateId: "", programId: "", startedAt: null, unit: "lbs", rows: draftRows, rest: null }));
  legacy.unit = "stone";
  assert.equal(parseDraft(JSON.stringify(legacy), { userId: "u1" }).unit, "kg"); // unknown unit falls back to kg
});
// --- Re-test #6: rest timer state rides along in the draft ---
test("rest timer survives a draft round-trip with its original end time", () => {
  const rest = { endsAt: 1795930000000, totalSec: 90, label: "Bench Press — set 1 done" };
  const d = parseDraft(serializeDraft({ userId: "u1", title: "Push", templateId: "", programId: "", startedAt: "2026-11-28T20:00:00.000Z", unit: "kg", rows: draftRows, rest }), { userId: "u1" });
  assert.deepEqual(d.rest, rest);
  const bad = JSON.parse(serializeDraft({ userId: "u1", title: "W", templateId: "", programId: "", startedAt: null, unit: "kg", rows: draftRows, rest: null }));
  bad.rest = { endsAt: "soon" };
  assert.equal(parseDraft(JSON.stringify(bad), { userId: "u1" }).rest, null); // malformed rest is dropped, not restored
});
// --- C1: drafts are owned — another user's draft is never restored ---
test("C1 draft key is per-user and parseDraft refuses a different owner", () => {
  assert.equal(draftKeyFor("u1"), `${WORKOUT_DRAFT_KEY}.u1`);
  assert.notEqual(draftKeyFor("u1"), draftKeyFor("u2"));
  const raw = serializeDraft({ userId: "u1", title: "Push", templateId: "", programId: "", startedAt: null, unit: "lbs", rows: draftRows, rest: null });
  assert.equal(parseDraft(raw, { userId: "u2" }), null);
  assert.equal(parseDraft(raw, { userId: "u1" }).unit, "lbs");
});
// --- C3: drafts expire ---
test("C3 a draft older than the TTL is not resurrected", () => {
  const d = JSON.parse(serializeDraft({ userId: "u1", title: "Old", templateId: "", programId: "", startedAt: null, unit: "kg", rows: draftRows, rest: null }));
  d.savedAt = Date.now() - WORKOUT_DRAFT_TTL_MS - 1000;
  assert.equal(parseDraft(JSON.stringify(d), { userId: "u1" }), null);
  d.savedAt = Date.now() - 1000;
  assert.ok(parseDraft(JSON.stringify(d), { userId: "u1" })); // a fresh draft still restores
});
// --- C4: corrupt set contents cannot white-screen /workouts ---
test("C4 corrupt sets are dropped by parseDraft instead of crashing render", () => {
  const mk = (sets) => JSON.stringify({ v: 1, savedAt: Date.now(), userId: "u1", title: "W", templateId: "", programId: "", startedAt: null, unit: "kg",
    rows: [{ exerciseId: "bench", nameSnapshot: "Bench Press", targetRepMax: 10, sets }], rest: null });
  assert.equal(parseDraft(mk([null]), { userId: "u1" }), null); // the old white-screen case: sets:[null]
  assert.equal(parseDraft(mk([{ weight: "heavy", reps: 8 }]), { userId: "u1" }), null); // non-numeric weight
  const mixed = parseDraft(mk([null, { weight: 60, reps: 10, type: "working", rpe: "", restSeconds: 90, done: false }]), { userId: "u1" });
  assert.equal(mixed.rows.length, 1); assert.equal(mixed.rows[0].sets.length, 1); assert.equal(mixed.rows[0].sets[0].weight, 60); // good sets survive
});
// --- C5: set inputs are clamped to the server's ranges, inline ---
test("C5 clampSetInput enforces weight/reps/rpe/rest bounds", () => {
  assert.equal(clampSetInput("weight", 1200), 1000); assert.equal(clampSetInput("weight", -5), 0); assert.equal(clampSetInput("weight", 92.5), 92.5);
  assert.equal(clampSetInput("reps", 12.6), 13); assert.equal(clampSetInput("reps", -1), 0);
  assert.equal(clampSetInput("rpe", 11), 10); assert.equal(clampSetInput("rpe", 0), 1); assert.equal(clampSetInput("rpe", 8.5), 8.5);
  assert.equal(clampSetInput("restSeconds", -30), 0); assert.equal(clampSetInput("restSeconds", 90), 90);
  assert.equal(clampSetInput("weight", NaN), 0);
});
// --- Free Exercise DB import: mapping + generated data validation --------
// Same C6 pattern: compile the REAL mapping module and seed data, then test
// those, never a hand-maintained mirror.
const seedOutDir = mkdtempSync(path.join(tmpdir(), "ft-seed-"));
execFileSync(process.execPath, [path.join(root, "node_modules", "typescript", "bin", "tsc"),
  path.join(root, "src", "lib", "exercise-import.ts"), path.join(root, "src", "lib", "seed-data.ts"),
  "--outDir", seedOutDir, "--module", "es2022", "--target", "es2022", "--skipLibCheck"], { stdio: "inherit" });
// tsc preserves the app's extensionless relative imports, which Node ESM
// cannot resolve — rewrite them in the compiled copy only.
import { readFileSync as readCompiled, writeFileSync as writeCompiled } from "node:fs";
const compiledSeed = path.join(seedOutDir, "seed-data.js");
writeCompiled(compiledSeed, readCompiled(compiledSeed, "utf8").replace('"./seed-data-imported"', '"./seed-data-imported.js"'));
const { mapMajorTarget, mapMuscleName, mapEquipment, mapLevel, transformExercise, transformDataset } =
  await import(pathToFileURL(path.join(seedOutDir, "exercise-import.js")).href);
const { EXERCISES, HANDWRITTEN_EXERCISES, MUSCLE_GROUPS } =
  await import(pathToFileURL(path.join(seedOutDir, "seed-data.js")).href);
const { IMPORTED_EXERCISES } = await import(pathToFileURL(path.join(seedOutDir, "seed-data-imported.js")).href);

test("import muscle map: source muscles land in the hierarchy", () => {
  assert.deepEqual(mapMajorTarget("lats", "Lat Pulldown"), { major: "Lats", parent: "Back" });
  assert.deepEqual(mapMajorTarget("middle back", "Bent Over Row"), { major: "Rhomboids", parent: "Back" });
  assert.deepEqual(mapMajorTarget("lower back", "Hyperextensions"), { major: "Lower Back", parent: "Back" });
  assert.deepEqual(mapMajorTarget("abdominals", "Crunch"), { major: "Abs", parent: "Core" });
  assert.deepEqual(mapMajorTarget("neck", "Neck Press"), { major: "Traps", parent: "Back" });
  assert.deepEqual(mapMajorTarget("adductors", "Groin and Back Stretch"), { major: "Adductors", parent: "Legs" });
  assert.equal(mapMuscleName("abductors"), "Glutes");
  assert.equal(mapMuscleName("forearms"), "Forearms");
  assert.equal(mapMuscleName("quadriceps"), "Quads");
});
test("import muscle map: chest/shoulder name refinements", () => {
  assert.equal(mapMajorTarget("chest", "Incline Barbell Bench Press").major, "Upper Chest");
  assert.equal(mapMajorTarget("chest", "Decline Dumbbell Bench Press").major, "Lower Chest");
  assert.equal(mapMajorTarget("chest", "Barbell Bench Press").major, "Middle Chest");
  assert.equal(mapMajorTarget("shoulders", "Dumbbell Lateral Raise").major, "Side Delts");
  assert.equal(mapMajorTarget("shoulders", "Rear Delt Raise").major, "Rear Delts");
  assert.equal(mapMajorTarget("shoulders", "Overhead Press").major, "Front Delts");
  assert.equal(mapMajorTarget("shoulders", "Barbell Shrug").major, "Shoulders"); // no keyword: stays generic
});
test("import equipment + difficulty maps", () => {
  assert.equal(mapEquipment("body only"), "Bodyweight");
  assert.equal(mapEquipment("e-z curl bar"), "EZ Curl Bar");
  assert.equal(mapEquipment("cable"), "Cable Machine");
  assert.equal(mapEquipment("kettlebells"), "Kettlebell");
  assert.equal(mapEquipment(null), "Other");
  assert.equal(mapEquipment(undefined), "Other");
  assert.equal(mapLevel("beginner"), "beginner");
  assert.equal(mapLevel("intermediate"), "intermediate");
  assert.equal(mapLevel("expert"), "advanced");
});
test("import transformExercise builds a seed-shaped record", () => {
  const out = transformExercise({ name: "Barbell Full Squat", level: "intermediate", mechanic: "compound",
    equipment: "barbell", primaryMuscles: ["quadriceps"], secondaryMuscles: ["glutes", "hamstrings"],
    instructions: ["Step one.", "Step two."], category: "powerlifting", images: ["Barbell_Full_Squat/0.jpg"] });
  assert.equal(out.targetMuscleGroup, "Legs"); assert.equal(out.majorTargetGroup, "Quads");
  assert.deepEqual(out.primaryMuscles, ["Quads"]); assert.deepEqual(out.secondaryMuscles, ["Glutes", "Hamstrings"]);
  assert.equal(out.equipment, "Barbell"); assert.equal(out.difficulty, "intermediate"); assert.equal(out.isCompound, true);
  assert.equal(out.instructions, "Step one. Step two.");
  assert.equal(out.imageUrl, "https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/exercises/Barbell_Full_Squat/0.jpg");
  assert.ok(!("videoUrl" in out)); assert.ok(!("movementPattern" in out));
});
test("import transformDataset skips hand-written collisions and duplicates", () => {
  const raw = [
    { name: "Squat", primaryMuscles: ["quadriceps"], instructions: [] },
    { name: "New Move", primaryMuscles: ["lats"], instructions: [] },
    { name: "New Move", primaryMuscles: ["lats"], instructions: [] },
  ];
  const { imported, skippedCollisions } = transformDataset(raw, new Set(["Squat"]));
  assert.deepEqual(skippedCollisions, ["Squat"]);
  assert.equal(imported.length, 1); assert.equal(imported[0].name, "New Move");
});
test("imported seed data: complete, deduped, hierarchy-resolving", () => {
  assert.equal(IMPORTED_EXERCISES.length, 872); // 876 dataset - 4 collisions
  assert.equal(HANDWRITTEN_EXERCISES.length, 16);
  assert.equal(EXERCISES.length, 888);
  const names = new Set(EXERCISES.map((e) => e.name));
  assert.equal(names.size, EXERCISES.length); // no duplicate names anywhere
  const bySlug = new Map(MUSCLE_GROUPS.map((g) => [g.slug, g]));
  const parentNameOf = (groupName) => {
    const g = MUSCLE_GROUPS.find((x) => x.name === groupName);
    assert.ok(g, `muscle group exists: ${groupName}`);
    return g.parentSlug ? bySlug.get(g.parentSlug).name : g.name;
  };
  for (const e of IMPORTED_EXERCISES) {
    assert.ok(e.name && e.targetMuscleGroup && e.majorTargetGroup, `required fields: ${e.name}`);
    assert.equal(parentNameOf(e.majorTargetGroup), e.targetMuscleGroup, `${e.name}: major resolves under target`);
    for (const m of [...e.primaryMuscles, ...e.secondaryMuscles])
      assert.ok(MUSCLE_GROUPS.some((g) => g.name === m), `${e.name}: muscle is a known group: ${m}`);
    assert.ok(["beginner", "intermediate", "advanced"].includes(e.difficulty), `${e.name}: difficulty`);
    assert.ok(!HANDWRITTEN_EXERCISES.some((h) => h.name === e.name), `${e.name}: collision was skipped`);
  }
  // New hierarchy entries the import depends on:
  assert.equal(parentNameOf("Abs"), "Core");
  assert.equal(parentNameOf("Adductors"), "Legs");
  assert.equal(parentNameOf("Front Delts"), "Shoulders");
  assert.equal(parentNameOf("Side Delts"), "Shoulders");
  assert.ok(MUSCLE_GROUPS.some((g) => g.name === "Forearms" && g.parentSlug === null));
});
// --- Re-test #7 / D5: calculator values CONVERT on a unit switch -----------
test("D5 convertUnitValue converts numbers, never just relabels", () => {
  assert.equal(convertUnitValue(225, "lbs", "kg"), 102.1); // Moonshine's case: 225 lbs -> ~102 kg
  assert.equal(convertUnitValue(45, "lbs", "kg"), 20.4);   // the warm-up 45 lbs case
  assert.equal(convertUnitValue(100, "kg", "lbs"), 220.5);
  assert.equal(convertUnitValue(100, "kg", "kg"), 100);    // same unit: identity
  assert.equal(convertUnitValue(225, "lbs", "lbs"), 225);
  assert.equal(convertUnitValue(NaN, "lbs", "kg"), NaN);   // non-finite passes through untouched
});
test("D5 convertUnitString: blanks stay blank, junk passes through, round trip holds", () => {
  assert.equal(convertUnitString("225", "lbs", "kg"), "102.1");
  assert.equal(convertUnitString("", "lbs", "kg"), "");
  assert.equal(convertUnitString("abc", "lbs", "kg"), "abc");
  assert.equal(convertUnitString("100", "kg", "kg"), "100");
  // Round trip can drift by the helpers' 0.1 rounding step, never by a relabel.
  assert.ok(Math.abs(Number(convertUnitString(convertUnitString("225", "lbs", "kg"), "kg", "lbs")) - 225) <= 0.1);
});
// --- Re-test #7 / D3: the workouts hint can only name the LOADED unit ------
test("D3 hint names no unit before the preference loads, the loaded unit after", () => {
  const before = workoutsHint(false, "lbs");
  assert.ok(!before.includes("(kg)") && !before.includes("(lbs)")); // never the default "kg" again
  assert.ok(workoutsHint(true, "lbs").includes("preferred unit (lbs)"));
  assert.ok(workoutsHint(true, "kg").includes("preferred unit (kg)"));
  assert.ok(workoutsHint(true, "lbs").startsWith("Only sets you tick ✓ are saved."));
});
// --- Re-test #7 / D4: unit notes are single strings with real spaces -------
test("D4 settings/progress notes always render 'in kg' / 'in lbs' with the space", () => {
  assert.equal(settingsWeightNote("kg"), "Weight is shown and entered in kg; it is stored in kg.");
  assert.equal(settingsWeightNote("lbs"), "Weight is shown and entered in lbs; it is stored in kg.");
  assert.ok(progressWeightNote("kg").startsWith("Weight, fat mass, FFM and TBW are entered in kg and stored in kg."));
  assert.ok(progressWeightNote("lbs").startsWith("Weight, fat mass, FFM and TBW are entered in lbs and stored in kg."));
  for (const u of ["kg", "lbs"]) for (const s of [settingsWeightNote(u), progressWeightNote(u), workoutsHint(true, u)])
    assert.ok(!s.includes("inkg") && !s.includes("inlbs"), `no glued unit in: ${s}`);
});
// --- Re-test #7: page-level strings the live test checks -------------------
// These live in page components, not utils, so guard them at the source: the
// template placeholder wording, and the pages actually USING the single-
// string note/hint builders (a revert to JSX fragments would regress D3/D4).
test("re-test #7 page strings: placeholder + note builders wired in", () => {
  const workoutsSrc = readCompiled(path.join(root, "src", "app", "workouts", "page.tsx"), "utf8");
  assert.ok(workoutsSrc.includes("Start from a template (recommended)…"));
  assert.ok(workoutsSrc.includes("workoutsHint(unitLoaded, unit)"));
  assert.ok(workoutsSrc.includes("convertUnitString(v, prev, unit)")); // D5 conversion is wired, not just present in utils
  assert.ok(workoutsSrc.includes('cache:"no-store"'));                  // D2 history refetch bypasses cache
  assert.ok(workoutsSrc.includes("d.session"));                          // D2 saved session inserted from the POST response
  const settingsSrc = readCompiled(path.join(root, "src", "app", "settings", "page.tsx"), "utf8");
  assert.ok(settingsSrc.includes("settingsWeightNote(unit)"));
  const progressSrc = readCompiled(path.join(root, "src", "app", "progress", "page.tsx"), "utf8");
  assert.ok(progressSrc.includes("progressWeightNote(unit)"));
  // Sticky-header fix is structural: the header must NOT be sticky and main
  // must be the scroll container (a revert reintroduces the clipping).
  const navSrc = readCompiled(path.join(root, "src", "components", "Nav.tsx"), "utf8");
  assert.ok(!navSrc.includes("sticky top-0")); // the header class must not be sticky (the word survives in comments)
  const layoutSrc = readCompiled(path.join(root, "src", "app", "layout.tsx"), "utf8");
  assert.ok(layoutSrc.includes('id="app-scroll"') && layoutSrc.includes("overflow-y-auto") && layoutSrc.includes("h-dvh"));
});
// --- Guided Start Workout flow ----------------------------------------------
// Dashboard -> /workouts/start -> /workouts?pick=... The helpers are the REAL
// utils functions the pages call, compiled above — no mirrors.
test("start flow: needs-training = groups with no primary sets this week", () => {
  assert.deepEqual(groupsNeedingTraining(["Back", "Chest", "Legs"], { Back: 12, Legs: 0 }), ["Chest", "Legs"]);
  assert.deepEqual(groupsNeedingTraining(["Back"], { Back: 1 }), []);
  assert.deepEqual(groupsNeedingTraining([], {}), []);
  assert.deepEqual(groupsNeedingTraining(["Back"], {}), ["Back"]); // nothing trained yet -> everything needs training
});
test("start flow: exercisesForGroup matches target OR major group", () => {
  const exs = [{ name: "A", targetMuscleGroup: "Back", majorTargetGroup: "Lats" },
               { name: "B", targetMuscleGroup: "Chest", majorTargetGroup: "Upper Chest" },
               { name: "C", targetMuscleGroup: "Legs", majorTargetGroup: "Back" }];
  assert.deepEqual(exercisesForGroup(exs, "Back").map(e => e.name), ["A", "C"]);
  assert.deepEqual(exercisesForGroup(exs, "Lats").map(e => e.name), ["A"]);
  assert.deepEqual(exercisesForGroup(exs, "Triceps"), []);
  assert.deepEqual(exercisesForGroup(exs, ""), []);
});
test("start flow: parsePickParam dedupes, trims and drops blanks", () => {
  assert.deepEqual(parsePickParam("a,b,a,, c ,"), ["a", "b", "c"]);
  assert.deepEqual(parsePickParam(""), []);
  assert.deepEqual(parsePickParam(null), []);
  assert.deepEqual(parsePickParam(undefined), []);
});
const startSessions = [
  { title: "Newer", startedAt: "2026-12-03T10:00:00Z", exercises: [{ exerciseId: "bench", nameSnapshot: "Bench Press", sets: [{ weightKg: 60, reps: 10, type: "working", isCompleted: true }, { weightKg: 60, reps: 12, type: "working", isCompleted: true }] }] },
  { title: "Older", startedAt: "2026-12-01T10:00:00Z", exercises: [{ exerciseId: "bench", nameSnapshot: "Bench Press", sets: [{ weightKg: 55, reps: 10, type: "working", isCompleted: true }] },
                                                                  { exerciseId: "row", nameSnapshot: "Barbell Row", sets: [{ weightKg: 0, reps: 8, type: "working", isCompleted: true }] }] },
];
test("start flow: prevPerformanceFor takes the newest session with REAL sets", () => {
  const prev = prevPerformanceFor(startSessions, "bench");
  assert.equal(prev.sets.length, 2); assert.equal(prev.sets[0].weightKg, 60); // newer session wins over the 55 kg one
  assert.equal(prevPerformanceFor(startSessions, "row"), null); // only invented 0 kg history -> no previous performance
  assert.equal(prevPerformanceFor(startSessions, "nope"), null);
  assert.equal(prevPerformanceFor([], "bench"), null);
  assert.equal(prevPerformanceFor(undefined, "bench"), null);
});
test("start flow: prefillFromPrev keeps the last weight unless every set hit the top", () => {
  const pf = prefillFromPrev(prevPerformanceFor(startSessions, "bench"), 12); // 10 then 12 reps: not all at top
  assert.equal(pf.weightKg, 60); assert.equal(pf.reps, 12);
  const topped = prefillFromPrev({ sets: [{ weightKg: 40, reps: 12, type: "working" }, { weightKg: 40, reps: 12, type: "working" }] }, 12);
  assert.equal(topped.weightKg, 42.5); // all hit top of range -> suggested increment
  assert.equal(prefillFromPrev({ sets: [{ weightKg: 20, reps: 10, type: "warmup" }] }, 12), null); // warm-ups alone are not a performance
  assert.equal(prefillFromPrev(null, 12), null);
});
const startLib = [{ _id: "bench", name: "Bench Press" }, { _id: "row", name: "Barbell Row" }, { _id: "squat", name: "Squat" }];
test("start flow: buildPickedRows dedupes, skips unknown ids, prefills 3 sets", () => {
  const rows = buildPickedRows(["bench", "bench", "ghost", "row"], startLib, startSessions, "kg");
  assert.equal(rows.length, 2); // duplicate bench collapsed, unknown id skipped
  assert.equal(rows[0].exerciseId, "bench"); assert.equal(rows[0].nameSnapshot, "Bench Press");
  assert.equal(rows[0].sets.length, 3); // template behaviour: 3 sets
  assert.equal(rows[0].sets[0].weight, 60); assert.equal(rows[0].sets[0].reps, 12); assert.equal(rows[0].sets[0].done, false);
  assert.equal(rows[1].exerciseId, "row"); assert.equal(rows[1].sets[0].weight, 0); assert.equal(rows[1].sets[0].reps, 10); // no real history -> blank defaults
  assert.deepEqual(buildPickedRows([], startLib, startSessions, "kg"), []);
});
test("start flow: buildPickedRows converts the prefill into the user's unit", () => {
  const rows = buildPickedRows(["bench"], startLib, startSessions, "lbs");
  assert.equal(rows[0].sets[0].weight, 132.3); // 60 kg in lbs, not a relabelled 60
});
test("start flow: mergePickedRows never duplicates an exercise already in the workout", () => {
  const existing = [{ exerciseId: "bench", nameSnapshot: "Bench Press", sets: [] }];
  const picked = buildPickedRows(["bench", "squat"], startLib, startSessions, "kg");
  const merged = mergePickedRows(existing, picked);
  assert.equal(merged.length, 2); assert.equal(merged[0], existing[0]); assert.equal(merged[1].exerciseId, "squat");
  assert.deepEqual(mergePickedRows(merged, picked), merged); // re-applying the same pick is a no-op
});
test("start flow wiring: dashboard button, start page, workouts pick hand-off", () => {
  const dashSrc = readCompiled(path.join(root, "src", "app", "dashboard", "page.tsx"), "utf8");
  assert.ok(dashSrc.includes('href="/workouts/start"')); // the prominent Start Workout button
  const startSrc = readCompiled(path.join(root, "src", "app", "workouts", "start", "page.tsx"), "utf8");
  assert.ok(startSrc.includes("exercisesForGroup"));       // group membership comes from the shared helper
  assert.ok(startSrc.includes("neglectedGroups"));         // needs-training reuses the analytics definition
  assert.ok(startSrc.includes("prevPerformanceFor"));      // last performances come from the shared helper
  const workoutsSrc = readCompiled(path.join(root, "src", "app", "workouts", "page.tsx"), "utf8");
  assert.ok(workoutsSrc.includes('sp.get("pick")'));        // the hand-off is consumed
  assert.ok(workoutsSrc.includes("mergePickedRows(prev, picked)")); // functional, de-duplicating merge
  assert.ok(workoutsSrc.includes('sp.get("template") || sp.get("pick")')); // a pick hand-off wins over draft restore
});
