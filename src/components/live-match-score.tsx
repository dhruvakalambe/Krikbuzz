
"use client";

import { useEffect, useState } from "react";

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

type LiveMatchScoreProps = {
  matchId: string;
};

export default function LiveMatchScore({
  matchId,
}: LiveMatchScoreProps) {
  const [match, setMatch] = useState<Match | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [connected, setConnected] = useState(false);

  useEffect(() => {
    const API_URL =
      process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

    const WS_URL = API_URL.replace(/^http/, "ws");

    let active = true;
    let socket: WebSocket | null = null;
    let reconnectTimer: ReturnType<typeof setTimeout>;
    let lastSeq = 0;
    let reconnectDelay = 1000;

    const fetchMatch = async () => {
      try {
        const response = await fetch(
          `${API_URL}/api/matches/${matchId}`
        );

        if (!response.ok) {
          throw new Error("Unable to fetch match.");
        }

        const data = await response.json();

        if (active) {
          setMatch(data.match);
          setError("");
        }
      } catch {
        if (active) {
          setError("Could not load live match details.");
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    const connectWebSocket = () => {
      if (!active) return;

      socket = new WebSocket(
        `${WS_URL}/ws?matchId=${encodeURIComponent(
          matchId
        )}&since=${lastSeq}`
      );

      socket.onopen = () => {
        if (!active) return;
        console.log("Krikbuzz WebSocket connected");
        setConnected(true);
        reconnectDelay = 1000;
      };

      socket.onmessage = (event) => {
        if (!active) return;

        try {
          const data = JSON.parse(event.data);

          if (data.type === "ball" && data.seq > lastSeq) {
            lastSeq = data.seq;
            console.log("New live ball:", data.seq);
            fetchMatch();
          }
        } catch (err) {
          console.error("Invalid WebSocket message:", err);
        }
      };

      socket.onclose = () => {
        if (!active) return;

        setConnected(false);
        console.log("WebSocket disconnected. Reconnecting...");

        reconnectTimer = setTimeout(() => {
          connectWebSocket();
        }, reconnectDelay);

        reconnectDelay = Math.min(reconnectDelay * 2, 10000);
      };

      socket.onerror = (err) => {
        console.error("Krikbuzz WebSocket error:", err);
        socket?.close();
      };
    };

    fetchMatch();
    connectWebSocket();

    return () => {
      active = false;
      clearTimeout(reconnectTimer);
      socket?.close();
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
          {connected ? "LIVE" : "RECONNECTING"}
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
              {innings.battingTeam} — Innings {innings.inningsNumber}
            </p>

            <p className="mt-1 text-3xl font-bold text-white">
              {innings.totalRuns}/{innings.wickets}
            </p>

            <p className="mt-1 text-sm text-gray-400">
              Overs: {overs}.{balls} | Extras: {innings.totalExtras}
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
