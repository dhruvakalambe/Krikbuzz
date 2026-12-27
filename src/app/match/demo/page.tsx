
"use client";

import { useCallback, useEffect, useRef, useState } from "react";

const API = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

type Ball = {
  seq: number;
  overNumber: number;
  ballNumber: number;
  runs: number;
  extras: number;
  commentary: string;
  batsman?: string | null;
  bowler?: string | null;
  isWicket?: boolean;
};

type Innings = {
  id: string;
  inningsNumber: number;
  battingTeam: string;
  totalRuns: number;
  wickets: number;
  legalBalls: number;
  totalExtras: number;
};

type Match = {
  id: string;
  title: string;
  teamA: string;
  teamB: string;
  status: string;
  innings: Innings[];
};

type ChatMessage = {
  id: string;
  message: string;
  user: { id: string; name: string };
};

type LeaderboardEntry = {
  rank: number;
  name: string;
  points: number;
};

export default function MatchCentre() {
  const [match, setMatch] = useState<Match | null>(null);
  const [balls, setBalls] = useState<Ball[]>([]);
  const [chat, setChat] = useState<ChatMessage[]>([]);
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [bucket, setBucket] = useState("0-5");
  const [innings, setInnings] = useState(1);
  const [over, setOver] = useState(0);
  const [chatText, setChatText] = useState("");
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [notice, setNotice] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const lastSeq = useRef(0);

  const refreshMatch = useCallback(async () => {
    try {
      const response = await fetch(`${API}/api/matches/demo`);
      if (!response.ok) throw new Error("Match unavailable");
      const data = await response.json();
      setMatch(data.match ?? data);
    } catch {
      setNotice("Unable to load match. Check that the backend is running.");
    } finally {
      setLoading(false);
    }
  }, []);

  const refreshLeaderboard = useCallback(async () => {
    try {
      const response = await fetch(`${API}/api/matches/demo/leaderboard`);
      if (response.ok) {
        const data = await response.json();
        setLeaderboard(data.leaderboard ?? []);
      }
    } catch {
      // Keep the existing leaderboard visible.
    }
  }, []);

  const refreshChat = useCallback(async () => {
    try {
      const response = await fetch(`${API}/api/matches/demo/chat`);
      if (response.ok) {
        const data = await response.json();
        setChat(data.messages ?? []);
      }
    } catch {
      // Chat can be retried when the page reloads.
    }
  }, []);

  useEffect(() => {
    refreshMatch();
    refreshLeaderboard();
    refreshChat();

    const history = async () => {
      try {
        const response = await fetch(
          `${API}/api/matches/demo/balls?since=${lastSeq.current}`
        );
        if (!response.ok) return;
        const data = await response.json();
        const received: Ball[] = data.balls ?? [];
        if (received.length) {
          setBalls((previous) => {
            const combined = [...previous, ...received];
            return Array.from(
              new Map(combined.map((ball) => [ball.seq, ball])).values()
            ).sort((a, b) => b.seq - a.seq).slice(0, 30);
          });
          lastSeq.current = Math.max(
            lastSeq.current,
            ...received.map((ball) => ball.seq)
          );
        }
      } catch {
        // WebSocket will retry.
      }
    };

    history();

    let socket: WebSocket | null = null;
    let reconnectTimer: ReturnType<typeof setTimeout> | undefined;
    let stopped = false;

    const connect = () => {
      if (stopped) return;

      const wsURL = API.replace(/^http/, "ws");
      socket = new WebSocket(
        `${wsURL}/ws?matchId=demo&since=${lastSeq.current}`
      );

      socket.onmessage = (event) => {
        console.log("WEBSOCKET MESSAGE RECEIVED:", event.data);
        try {
          const data = JSON.parse(event.data);
          if (data.type !== "ball" || !Number.isInteger(data.seq)) return;

          const ball = data as Ball;
          if (ball.seq <= lastSeq.current) return;

          lastSeq.current = ball.seq;

          setBalls((previous) =>
            [ball, ...previous.filter((item) => item.seq !== ball.seq)].slice(
              0,
              30
            )
          );

          refreshMatch();
          refreshLeaderboard();
        } catch {
          // Ignore malformed messages.
        }
      };

      socket.onclose = () => {
        if (!stopped) {
          reconnectTimer = setTimeout(connect, 1500);
        }
      };

      socket.onerror = () => socket?.close();
    };

    connect();
    // Fallback: keep the scoreboard fresh if a WebSocket update is missed.
    const matchRefreshTimer = setInterval(() => {
    refreshMatch();
    }, 2000);

    return () => {
    stopped = true;
    clearInterval(matchRefreshTimer);
    if (reconnectTimer) clearTimeout(reconnectTimer);
    socket?.close();
    };
  }, [refreshMatch, refreshLeaderboard, refreshChat]);

  const currentInnings =
    match?.innings?.[match.innings.length - 1];

      const nextPredictionOver = (() => {
    const inningsBalls = currentInnings?.balls ?? [];

    if (inningsBalls.length === 0) return 0;

    const latestOver = Math.max(
      ...inningsBalls.map((ball: any) => ball.overNumber)
    );

    const legalBalls = currentInnings?.legalBalls ?? 0;

    if (legalBalls > 0 && legalBalls % 6 === 0) {
      return legalBalls / 6;
    }

    return latestOver + 1;
  })();

  const legalBalls = currentInnings?.legalBalls ?? 0;
  const currentOver = Math.floor(legalBalls / 6);
  const currentBall = legalBalls % 6;
  const runRate =
    legalBalls > 0
      ? ((currentInnings?.totalRuns ?? 0) / (legalBalls / 6)).toFixed(2)
      : "0.00";

  async function submitPrediction() {
    const token = localStorage.getItem("krikbuzz_token");
    if (!token) {
      setNotice("Please log in before submitting a prediction.");
      return;
    }

    setSubmitting(true);
    setNotice("");

    try {
      const response = await fetch(`${API}/api/matches/demo/predictions`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
        innings,
        over: nextPredictionOver,
        bucket,
        }),
      });

      const data = await response.json();
      setNotice(data.message ?? "Prediction request completed.");
      refreshLeaderboard();
    } catch {
      setNotice("Could not submit prediction.");
    } finally {
      setSubmitting(false);
    }
  }

  async function sendChat(event: React.FormEvent) {
    event.preventDefault();

    const token = localStorage.getItem("krikbuzz_token");
    if (!token) {
      setNotice("Please log in to participate in chat.");
      return;
    }

    if (!chatText.trim()) return;

    setSubmitting(true);
    try {
      const response = await fetch(`${API}/api/matches/demo/chat`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ text: chatText }),
      });

      const data = await response.json();

      if (!response.ok) {
        setNotice(data.message ?? "Could not send message.");
      } else {
        setChatText("");
        refreshChat();
        setNotice("Message sent.");
      }
    } catch {
      setNotice("Chat is temporarily unavailable.");
    } finally {
      setSubmitting(false);
    }
  }

  async function askMatch(event: React.FormEvent) {
    event.preventDefault();
    if (!question.trim()) return;

    setAnswer("Thinking...");

    try {
      const response = await fetch(`${API}/api/matches/demo/ask`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question }),
      });

      const data = await response.json();
      setAnswer(data.answer ?? data.message ?? "No answer available.");
    } catch {
      setAnswer("Could not contact the match assistant.");
    }
  }

  return (
    <main className="min-h-screen bg-[#080d18] px-4 py-8 text-white md:px-8">
      <div className="mx-auto max-w-6xl">
        <header className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <a href="/" className="text-xl font-black">
            KRIKBUZZ <span className="text-emerald-400">LIVE</span>
          </a>
          <div className="flex gap-3">
            <a href="/login" className="text-sm text-slate-300">Log in</a>
            <a href="/register" className="rounded-lg bg-emerald-500 px-4 py-2 text-sm font-bold text-black">
              Sign up
            </a>
          </div>
        </header>

        <div className="mb-6">
          <p className="text-xs font-bold tracking-widest text-emerald-400">
            LIVE MATCH CENTRE
          </p>
          <h1 className="mt-2 text-3xl font-black md:text-4xl">
            India vs Australia
          </h1>
          <p className="mt-2 text-sm text-slate-400">
            Krikbuzz Demo Stadium · Always-live demo match
          </p>
        </div>

        {loading ? (
          <p className="py-10 text-slate-400">Loading live match...</p>
        ) : !match ? (
          <p className="rounded-xl bg-red-500/10 p-5 text-red-300">
            Match unavailable. Please check the backend.
          </p>
        ) : (
          <>
            <section className="rounded-2xl border border-emerald-400/20 bg-gradient-to-br from-[#122b2a] to-[#111b2b] p-6 md:p-9">
              <div className="flex items-center justify-between">
                <span className="rounded-full bg-red-500/15 px-3 py-1 text-xs font-bold text-red-400">
                  ● {match.status}
                </span>
                <span className="text-xs text-slate-400">MATCH ID: demo</span>
              </div>

              <div className="mt-8 grid grid-cols-2 gap-5">
                <div>
                  <p className="text-sm text-slate-400">Batting team</p>
                  <h2 className="mt-2 text-xl font-bold">
                    {currentInnings?.battingTeam ?? match.teamA}
                  </h2>
                  <p className="mt-2 text-4xl font-black md:text-6xl">
                    {currentInnings
                      ? `${currentInnings.totalRuns}/${currentInnings.wickets}`
                      : "Yet to bat"}
                  </p>
                  <p className="mt-2 text-sm text-slate-400">
                    Overs: {currentOver}.{currentBall}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-sm text-slate-400">Opposition</p>
                  <h2 className="mt-2 text-xl font-bold">
                    {match.teamB}
                  </h2>
                  <p className="mt-3 text-3xl font-black text-slate-300">
                    {runRate}
                  </p>
                  <p className="mt-2 text-sm text-slate-400">Run rate</p>
                </div>
              </div>

              <div className="mt-7 border-t border-white/10 pt-5 text-sm text-slate-300">
                Total extras: {currentInnings?.totalExtras ?? 0}
                <span className="mx-3 text-slate-600">|</span>
                Legal balls: {legalBalls}
              </div>
            </section>

            {notice && (
              <p role="status" className="mt-4 rounded-lg bg-slate-800 p-3 text-sm text-emerald-300">
                {notice}
              </p>
            )}

            <div className="mt-8 grid gap-6 lg:grid-cols-2">
              <section className="rounded-2xl border border-white/10 bg-[#111b2b] p-5">
                <h2 className="text-xl font-bold">Ball-by-ball feed</h2>
                <p className="mb-5 mt-1 text-xs text-slate-500">
                  Live deliveries · Automatically reconnects and catches up
                </p>

                <div className="max-h-[440px] space-y-3 overflow-y-auto">
                  {balls.length === 0 ? (
                    <p className="text-sm text-slate-400">Waiting for deliveries...</p>
                  ) : (
                    balls.map((ball) => (
                      <article key={ball.seq} className="rounded-xl bg-[#182538] p-4">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-emerald-400">
                            Over {ball.overNumber + 1}.{ball.ballNumber}
                          </span>
                          <span className="text-sm font-black">
                            {ball.isWicket ? "WICKET" : `+${ball.runs + ball.extras} RUNS`}
                          </span>
                        </div>
                        <p className="mt-2 text-sm text-slate-200">
                          {ball.commentary}
                        </p>
                        <p className="mt-2 text-xs text-slate-500">
                          {ball.batsman ?? "Batter"} · {ball.bowler ?? "Bowler"} · Seq {ball.seq}
                        </p>
                      </article>
                    ))
                  )}
                </div>
              </section>

              <div className="space-y-6">
                <section className="rounded-2xl border border-white/10 bg-[#111b2b] p-5">
                  <h2 className="text-xl font-bold">Predict the next over</h2>
                  <p className="mt-1 text-sm text-slate-400">
                    Earn 10 points for an exact bucket or 3 for an adjacent bucket.
                  </p>

                  <div className="mt-4 grid grid-cols-3 gap-2">
                    {["0-5", "6-10", "11+"].map((value) => (
                      <button
                        key={value}
                        onClick={() => setBucket(value)}
                        className={`rounded-lg border p-3 font-bold ${
                          bucket === value
                            ? "border-emerald-400 bg-emerald-500 text-black"
                            : "border-white/10 bg-[#182538] text-white"
                        }`}
                      >
                        {value}
                      </button>
                    ))}
                  </div>

                  <p className="mt-3 text-xs text-slate-400">
                    Innings {innings} · Over {nextPredictionOver + 1}
                  </p>

                  <button
                    onClick={submitPrediction}
                    disabled={submitting}
                    className="mt-4 w-full rounded-lg bg-emerald-500 p-3 font-bold text-black disabled:opacity-50"
                  >
                    {submitting ? "Submitting..." : "Submit prediction"}
                  </button>
                </section>

                <section className="rounded-2xl border border-white/10 bg-[#111b2b] p-5">
                  <h2 className="text-xl font-bold">Leaderboard</h2>
                  <div className="mt-4 space-y-3">
                    {leaderboard.length === 0 ? (
                      <p className="text-sm text-slate-400">
                        No predictions scored yet. Be the first!
                      </p>
                    ) : (
                      leaderboard.map((entry) => (
                        <div key={entry.rank} className="flex justify-between rounded-lg bg-[#182538] p-3">
                          <span>#{entry.rank} {entry.name}</span>
                          <span className="font-bold text-emerald-400">
                            {entry.points} pts
                          </span>
                        </div>
                      ))
                    )}
                  </div>
                </section>
              </div>

              <section className="rounded-2xl border border-white/10 bg-[#111b2b] p-5">
                <h2 className="text-xl font-bold">Fan chat</h2>
                <div className="my-4 max-h-64 space-y-3 overflow-y-auto">
                  {chat.length === 0 ? (
                    <p className="text-sm text-slate-400">No messages yet. Start the conversation!</p>
                  ) : (
                    chat.map((item) => (
                      <div key={item.id} className="rounded-lg bg-[#182538] p-3">
                        <p className="text-xs font-bold text-emerald-400">
                          {item.user.name}
                        </p>
                        <p className="mt-1 text-sm">{item.message}</p>
                      </div>
                    ))
                  )}
                </div>

                <form onSubmit={sendChat} className="flex gap-2">
                  <input
                    value={chatText}
                    onChange={(event) => setChatText(event.target.value)}
                    maxLength={500}
                    placeholder="Share your thoughts..."
                    className="min-w-0 flex-1 rounded-lg border border-white/10 bg-[#182538] px-3 py-3 text-sm outline-none focus:border-emerald-400"
                  />
                  <button disabled={submitting} className="rounded-lg bg-emerald-500 px-4 font-bold text-black">
                    Send
                  </button>
                </form>
              </section>

              <section className="rounded-2xl border border-white/10 bg-[#111b2b] p-5">
                <h2 className="text-xl font-bold">Ask the match</h2>
                <p className="mt-1 text-sm text-slate-400">
                  Ask questions about stored match information.
                </p>
                <form onSubmit={askMatch} className="mt-4 space-y-3">
                  <input
                    value={question}
                    onChange={(event) => setQuestion(event.target.value)}
                    maxLength={300}
                    placeholder="What is the current score?"
                    className="w-full rounded-lg border border-white/10 bg-[#182538] px-3 py-3 text-sm outline-none focus:border-emerald-400"
                  />
                  <button className="w-full rounded-lg bg-emerald-500 p-3 font-bold text-black">
                    Ask question
                  </button>
                </form>
                {answer && (
                  <p aria-live="polite" className="mt-4 rounded-lg bg-[#182538] p-4 text-sm text-slate-200">
                    {answer}
                  </p>
                )}
              </section>
            </div>
          </>
        )}
      </div>
    </main>
  );
}
