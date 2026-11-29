import Link from "next/link";
export default function Home(){ return <div className="space-y-10">
  <section className="rounded-3xl bg-gradient-to-br from-orange-600 to-red-700 p-8 sm:p-12">
    <h1 className="text-4xl sm:text-5xl font-extrabold leading-tight">Track weight.<br/>Follow your split.<br/>Beat last week.</h1>
    <p className="mt-4 max-w-xl text-orange-100">A personal workout & progressive overload platform — Programs → Templates → Sessions → Exercise Logs → Sets. Plan vs. actual, PRs, estimated 1RM, muscle-group volume and body-weight history.</p>
    <div className="mt-6 flex gap-3"><Link href="/register" className="rounded-xl bg-white px-5 py-3 font-semibold text-zinc-900">Start tracking</Link><Link href="/exercises" className="rounded-xl bg-black/30 px-5 py-3 font-semibold">Browse exercises</Link></div>
  </section>
  <section className="grid gap-4 sm:grid-cols-3">
    {[["Splits & Programs","PPL, Bro Split, Upper/Lower, Full Body or fully custom. Multiple routines, active program, days/week."],
      ["Live workout logging","Like Hevy + Strong: template-first logging, previous weights and a next-weight suggestion shown, set-by-set logging with RPE and rest inputs, a rest timer, and warmup / working / drop / failure sets."],
      ["Progress & PRs","Body weight history (not just latest), estimated 1RM (Epley), volume, muscle-group sets/week and personal records."]].map(([t,d])=>(
      <div key={t} className="rounded-2xl border border-zinc-800 bg-zinc-900 p-5"><h3 className="font-bold">{t}</h3><p className="mt-2 text-sm text-zinc-400">{d}</p></div>))}
  </section>
  <section className="rounded-2xl border border-zinc-800 bg-zinc-900 p-5 text-sm text-zinc-400"><h2 className="font-bold text-zinc-100">Getting started</h2><ol className="mt-3 list-decimal space-y-1 pl-5"><li>Register — password is hashed with bcrypt, nothing fancy.</li><li>Seed the exercise library: POST <code className="text-orange-400">/api/seed</code> or use the button on Exercises.</li><li>Create a Program (your split), add Workout Templates (Push A, Pull A…) on the Templates page, then start a Workout from that template.</li><li>Log body weight in Progress — every weigh-in is kept as history.</li></ol></section>
</div>; }
