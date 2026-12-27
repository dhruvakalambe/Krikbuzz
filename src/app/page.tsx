import LiveMatchScore from "@/components/live-match-score";

const matches = [
  {
    status: "LIVE",
    competition: "INDIAN PREMIER LEAGUE",
    team1: "India",
    team2: "Australia",
    flag1: "🇮🇳",
    flag2: "🇦🇺",
    score1: "186/4",
    score2: "142/6",
    overs1: "20.0",
    overs2: "16.2",
    detail: "Australia need 45 runs from 22 balls",
    result: "India need 4 wickets to win",
  },
  {
    status: "UPCOMING",
    competition: "INTERNATIONAL T20",
    team1: "England",
    team2: "South Africa",
    flag1: "🏴",
    flag2: "🇿🇦",
    score1: "—",
    score2: "—",
    overs1: "Yet to bat",
    overs2: "Yet to bat",
    detail: "Today · 7:30 PM",
    result: "T20 International",
  },
];

const leaderboard = [
  { rank: 1, name: "CricketKing", points: 2450, avatar: "👑" },
  { rank: 2, name: "CoverDrive", points: 2180, avatar: "🏏" },
  { rank: 3, name: "SixMachine", points: 1940, avatar: "🔥" },
  { rank: 4, name: "SpinWizard", points: 1720, avatar: "🎯" },
];

const features = [
  { icon: "⚡", title: "Live ball-by-ball", desc: "Follow every delivery with instant score updates." },
  { icon: "🎯", title: "Smart predictions", desc: "Predict match outcomes and earn fantasy points." },
  { icon: "🏆", title: "Global leaderboard", desc: "Compete with fans and climb the rankings." },
  { icon: "🤖", title: "AI match assistant", desc: "Ask questions and understand the game with AI." },
];

export default function Home() {
  return (
    <main className="min-h-screen bg-[#080d18] text-white">
      <header className="sticky top-0 z-50 border-b border-white/10 bg-[#080d18]/95 backdrop-blur-xl">
        <nav className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4 lg:px-8">
          <a href="#" className="flex items-center gap-2">
            <span className="text-3xl">🏏</span>
            <span className="text-xl font-black tracking-tight">
              KRIKBUZZ<span className="text-emerald-400"> LIVE</span>
            </span>
          </a>

          <div className="hidden items-center gap-8 text-sm font-medium text-slate-300 md:flex">
            <a href="#" className="text-emerald-400">Home</a>
            <a href="#matches" className="transition hover:text-emerald-400">Matches</a>
            <a href="#features" className="transition hover:text-emerald-400">Features</a>
            <a href="#leaderboard" className="transition hover:text-emerald-400">Leaderboard</a>
          </div>

          <div className="flex items-center gap-3">
            <a href="/login" className="hidden text-sm font-semibold text-slate-300 hover:text-white sm:block">
              Log in
            </a>
            <a href="/register" className="rounded-lg bg-emerald-500 px-4 py-2.5 text-sm font-bold text-[#06110d] transition hover:bg-emerald-400">
              Get Started
            </a>
          </div>
        </nav>
      </header>

      <section className="relative overflow-hidden border-b border-white/5">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_rgba(16,185,129,0.15),_transparent_50%)]" />
        <div className="relative mx-auto grid max-w-7xl items-center gap-10 px-5 py-16 md:grid-cols-2 md:py-24 lg:px-8">
          <div>
            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-emerald-400/20 bg-emerald-400/10 px-4 py-2 text-xs font-bold tracking-wider text-emerald-400">
              <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-400" />
              THE GAME NEVER STOPS
            </div>

            <h1 className="max-w-xl text-5xl font-black leading-[1.08] tracking-tight md:text-7xl">
              Every Ball.
              <br />
              Every Run.
              <br />
              <span className="text-emerald-400">Every Moment.</span>
            </h1>

            <p className="mt-6 max-w-lg text-base leading-7 text-slate-400 md:text-lg">
              Experience cricket like never before. Follow live scores,
              predict match moments, compete with fans and let AI bring
              you closer to the game.
            </p>

            <div className="mt-8 flex flex-wrap gap-4">
              <a href="#matches" className="rounded-xl bg-emerald-500 px-6 py-3.5 font-bold text-[#06110d] transition hover:-translate-y-1 hover:bg-emerald-400">
                Explore Matches →
              </a>
              <a href="#features" className="rounded-xl border border-white/15 px-6 py-3.5 font-semibold transition hover:border-emerald-400 hover:text-emerald-400">
                Discover Features
              </a>
            </div>

            <div className="mt-12 flex gap-8">
              <div>
                <p className="text-2xl font-black">LIVE</p>
                <p className="mt-1 text-xs text-slate-500">Match coverage</p>
              </div>
              <div>
                <p className="text-2xl font-black">24/7</p>
                <p className="mt-1 text-xs text-slate-500">Cricket action</p>
              </div>
              <div>
                <p className="text-2xl font-black">AI</p>
                <p className="mt-1 text-xs text-slate-500">Powered insights</p>
              </div>
            </div>
          </div>

          <div className="relative">
            <div className="absolute -inset-5 rounded-full bg-emerald-500/10 blur-3xl" />

            <div className="relative">
            <div>
              <LiveMatchScore matchId="demo" />
              <a
                href="/match/demo"
                className="mt-4 block rounded-xl bg-emerald-500 px-5 py-3 text-center font-bold text-black"
              >
                Open Full Match Centre →
              </a>
            </div>
            </div>
          </div>
        </div>
      </section>

      <section id="matches" className="mx-auto max-w-7xl px-5 py-16 lg:px-8">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-bold tracking-[0.25em] text-emerald-400">ON THE FIELD</p>
            <h2 className="mt-2 text-3xl font-black">Match Centre</h2>
            <p className="mt-2 text-sm text-slate-400">Stay connected to every match.</p>
          </div>
          <span className="rounded-lg border border-white/10 px-4 py-2 text-sm text-slate-400">
            All Matches
          </span>
        </div>

        <div className="grid gap-5 md:grid-cols-2">
          {matches.map((match) => (
            <article key={match.team1} className="rounded-2xl border border-white/10 bg-[#111b2b] p-6 transition hover:border-emerald-400/40">
              <div className="flex items-center justify-between">
                <p className="text-xs font-bold tracking-wider text-slate-500">{match.competition}</p>
                <span className={`rounded-md px-3 py-1 text-xs font-black ${match.status === "LIVE" ? "bg-red-500/10 text-red-400" : "bg-slate-700 text-slate-300"}`}>
                  {match.status}
                </span>
              </div>

              <div className="my-7 grid grid-cols-[1fr_auto_1fr] items-center gap-3">
                <div>
                  <p className="text-3xl">{match.flag1}</p>
                  <p className="mt-2 font-bold">{match.team1}</p>
                  <p className="mt-1 text-2xl font-black">{match.score1}</p>
                  <p className="text-xs text-slate-500">{match.overs1}</p>
                </div>
                <span className="text-xs font-bold text-slate-600">VS</span>
                <div className="text-right">
                  <p className="text-3xl">{match.flag2}</p>
                  <p className="mt-2 font-bold">{match.team2}</p>
                  <p className="mt-1 text-2xl font-black">{match.score2}</p>
                  <p className="text-xs text-slate-500">{match.overs2}</p>
                </div>
              </div>

              <div className="rounded-xl bg-[#182538] p-4">
                <p className="text-sm font-semibold text-emerald-400">{match.detail}</p>
                <p className="mt-1 text-xs text-slate-400">{match.result}</p>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section id="features" className="border-y border-white/5 bg-[#0c1422] py-16">
        <div className="mx-auto max-w-7xl px-5 lg:px-8">
          <div className="mb-10 text-center">
            <p className="text-xs font-bold tracking-[0.25em] text-emerald-400">MORE THAN JUST SCORES</p>
            <h2 className="mt-3 text-3xl font-black md:text-4xl">Cricket, Reimagined.</h2>
          </div>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {features.map((feature) => (
              <article key={feature.title} className="rounded-2xl border border-white/10 bg-[#111b2b] p-6 transition hover:-translate-y-1 hover:border-emerald-400/40">
                <div className="text-3xl">{feature.icon}</div>
                <h3 className="mt-5 text-lg font-bold">{feature.title}</h3>
                <p className="mt-3 text-sm leading-6 text-slate-400">{feature.desc}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section id="leaderboard" className="mx-auto max-w-7xl px-5 py-16 lg:px-8">
        <div className="grid gap-10 md:grid-cols-2">
          <div>
            <p className="text-xs font-bold tracking-[0.25em] text-emerald-400">FAN COMPETITION</p>
            <h2 className="mt-3 text-3xl font-black">Top Predictors</h2>
            <p className="mt-3 text-sm leading-6 text-slate-400">
              Make your predictions, collect points and compete with cricket fans.
            </p>
            <a href="/register" className="mt-6 inline-block rounded-lg bg-emerald-500 px-5 py-3 text-sm font-bold text-[#06110d] hover:bg-emerald-400">
              Join the competition →
            </a>
          </div>

          <div className="rounded-2xl border border-white/10 bg-[#111b2b] p-5">
            {leaderboard.map((user) => (
              <div key={user.rank} className="flex items-center justify-between border-b border-white/5 py-4 last:border-0">
                <div className="flex items-center gap-4">
                  <span className="w-6 text-sm font-black text-slate-500">#{user.rank}</span>
                  <span className="text-2xl">{user.avatar}</span>
                  <span className="font-semibold">{user.name}</span>
                </div>
                <span className="font-black text-emerald-400">{user.points.toLocaleString()} pts</span>
              </div>
            ))}
            <p className="mt-3 text-center text-xs text-slate-500">Illustrative leaderboard · Demo data</p>
          </div>
        </div>
      </section>

      <section className="px-5 pb-16">
        <div className="mx-auto max-w-7xl rounded-3xl border border-emerald-400/20 bg-gradient-to-br from-emerald-500/15 to-[#111b2b] px-6 py-12 text-center md:px-12">
          <p className="text-4xl">🏏</p>
          <h2 className="mt-5 text-3xl font-black">Ready to experience cricket differently?</h2>
          <p className="mx-auto mt-4 max-w-xl text-sm leading-6 text-slate-400">
            Join Krikbuzz Live and become part of a new generation of cricket fans.
          </p>
          <a href="/register" className="mt-7 inline-block rounded-xl bg-emerald-500 px-7 py-3.5 font-bold text-[#06110d] hover:bg-emerald-400">
            Get Started — It's Free
          </a>
        </div>
      </section>

      <footer className="border-t border-white/10 bg-[#060a12]">
        <div className="mx-auto flex max-w-7xl flex-col justify-between gap-4 px-5 py-8 text-sm text-slate-500 md:flex-row md:items-center lg:px-8">
          <p>🏏 <span className="font-bold text-white">KRIKBUZZ LIVE</span> — Every Ball. Every Moment.</p>
          <p>Built for cricket fans, powered by technology.</p>
          <p>© 2026 Krikbuzz Live</p>
        </div>
      </footer>
    </main>
  );
}