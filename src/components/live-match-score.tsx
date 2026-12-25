
"use client";

import { useEffect, useState } from "react";
import { io, Socket } from "socket.io-client";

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

type MatchResponse = {
  match: Match;
};

type LiveMatchScoreProps = {
  matchId: string;
};

export default function LiveMatchScore({
  matchId,
}: LiveMatchScoreProps) {
  const [match, setMatch] = useState<Match | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const API_URL =
      process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

    let active = true;

    const fetchMatch = async () => {
      try {
        const response = await fetch(
          `${API_URL}/api/matches/${matchId}`
        );

        if (!response.ok) {
          throw new Error("Unable to fetch match details.");
        }

        const data: MatchResponse = await response.json();

        if (active) {
          setMatch(data.match);
          setError("");
        }
      } catch {
        if (active) {
          setError("Could not load live match details.");
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    const socket: Socket = io(API_URL);

    socket.on("connect", () => {
      socket.emit("join-match", matchId);
    });

    socket.on("score:update", () => {
      fetchMatch();
    });

    fetchMatch();

    return () => {
      active = false;
      socket.emit("leave-match", matchId);
      socket.disconnect();
    };
  }, [matchId]);

  if (loading) {
    return <p className="text-gray-400">Loading live score...</p>;
  }

  if (error || !match) {
    return (
      <p className="text-red-400">
        {error || "Match not found."}
      </p>
    );
  }

  return (
    <section className="rounded-2xl border border-white/10 bg-slate-900 p-6">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-xl font-bold text-white">
          {match.title}
        </h2>

        <span className="rounded-full bg-emerald-500/15 px-3 py-1 text-sm text-emerald-400">
          {match.status}
        </span>
      </div>

      {match.innings.map((innings) => {
        const overs = Math.floor(innings.legalBalls / 6);
        const balls = innings.legalBalls % 6;

        return (
          <div
            key={innings.id}
            className="mb-3 rounded-xl bg-slate-800 p-4"
          >
            <p className="text-sm text-gray-400">
              {innings.battingTeam} — Innings{" "}
              {innings.inningsNumber}
            </p>

            <p className="mt-1 text-3xl font-bold text-white">
              {innings.totalRuns}/{innings.wickets}
            </p>

            <p className="mt-1 text-sm text-gray-400">
              Overs: {overs}.{balls} | Extras:{" "}
              {innings.totalExtras}
            </p>
          </div>
        );
      })}

      {match.innings.length === 0 && (
        <p className="text-gray-400">
          No innings started yet.
        </p>
      )}
    </section>
  );
}
