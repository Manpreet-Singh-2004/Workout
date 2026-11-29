# ForgeTrack — Workout Tracker & Progressive Overload Platform

Next.js + MongoDB workout tracker inspired by Hevy (logging), Strong (simplicity), JEFIT (exercise library) and Fitbod (progression).

## What it tracks
- **Body weight** — full history via `BodyMeasurement`, not just latest value
- **Split / cycle** — PPL, Bro Split, Upper/Lower, Full Body, Custom (`Program`)
- **Exercises** — with `targetMuscleGroup` (Back) + `majorTargetGroup` (Lats), primary/secondary muscles, equipment, instructions, `howTo` text and `videoUrl`
- **How much weight you can put** — per-set `weightKg`, reps, type (warmup/working/drop/failure/backoff), RPE, rest
- **Workout days & duration** — on User + on each Session (`startedAt`, `completedAt`, `durationMin`)

## Key design decision: plan vs. actual
`Program → WorkoutTemplate (planned) → WorkoutSession (actual) → ExerciseLog → SetLog`
You can skip/add/change exercises mid-workout without rewriting the plan. Exercise names are snapshotted (`nameSnapshot`) so history survives renames.

## Models
`User` · `MuscleGroup` (hierarchy: Back → Lats/Traps/…) · `Exercise` · `Program` · `WorkoutTemplate` · `WorkoutSession` · `BodyMeasurement` · `PersonalRecord`

## Tech stack
Next.js (App Router, TypeScript) · MongoDB + Mongoose · Tailwind CSS (hand-rolled components — shadcn/ui is an intentional v1 scope cut) · bcryptjs (password hashing only — as requested, no fancy auth) · JWT cookie session (fails closed if JWT_SECRET is missing; secure cookie in production) · Zod validation on all write APIs · Recharts · State is local React state (Zustand/Jotai intentional v1 scope cut) · Media: photoUrl is a plain URL string, no upload service yet (ImageKit/Cloudinary planned)

## Run it
```bash
cp .env.example .env.local   # set MONGODB_URI + JWT_SECRET
npm install
npm run dev
# seed starter exercises + muscle groups:
curl -X POST http://localhost:3000/api/seed
```
Open http://localhost:3000 — Register → seed exercises → create a Program → log a Workout → log weight in Progress.

## API
| Route | What |
|---|---|
| POST /api/auth/register, /login, /logout · GET/PATCH /api/auth/me | bcrypt auth |
| GET/POST /api/exercises · GET/DELETE /api/exercises/[id] | Exercise library |
| GET/POST /api/programs | Splits |
| GET/POST /api/templates | Planned workout days |
| GET/POST /api/sessions | Actual workouts (auto PR check) |
| GET/POST /api/measurements | Body weight / measurements |
| GET /api/analytics | Volume, muscle-group sets, best PRs |
| POST /api/seed | Starter data |

## Roadmap (from the design doc)
Phase 1 Core tracking ✅ · Phase 2 Analytics (PRs only on new bests — max weight / max reps at weight / max volume / estimated 1RM, 1RM, weight charts, weekly muscle volume with primary/secondary counted separately, calendar + weekly streak) ✅ · Phase 3 Smart features (progression suggestions wired into the live workout screen, rest timer built; exercise substitutions + deload planned) · Phase 4 Cycles, sharing, wearables

Tests: `npm test` (node test runner, covers 1RM / progression / unit conversion logic)
