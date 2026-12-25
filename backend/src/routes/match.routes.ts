import { Router, Request, Response } from "express";
import { Server } from "socket.io";
import { ExtraType, DismissalType } from "@prisma/client";
import { prisma } from "../lib/prisma";
import { recordBall } from "../services/scoring.service";

export default function createMatchRoutes(io: Server) {
  const router = Router();

  // CREATE A MATCH
  router.post("/", async (req: Request, res: Response) => {
    try {
      const { title, teamA, teamB, venue, startTime } = req.body;

      if (!title?.trim() || !teamA?.trim() || !teamB?.trim() || !startTime) {
        return res.status(400).json({
          message: "Title, both teams and start time are required.",
        });
      }

      if (teamA.trim() === teamB.trim()) {
        return res.status(400).json({
          message: "The two teams must be different.",
        });
      }

      const parsedStartTime = new Date(startTime);

      if (Number.isNaN(parsedStartTime.getTime())) {
        return res.status(400).json({
          message: "Please provide a valid start time.",
        });
      }

      const match = await prisma.match.create({
        data: {
          title: title.trim(),
          teamA: teamA.trim(),
          teamB: teamB.trim(),
          venue: venue?.trim() || null,
          startTime: parsedStartTime,
        },
      });

      return res.status(201).json({
        message: "Match created successfully.",
        match,
      });
    } catch (error) {
      console.error("Create match error:", error);
      return res.status(500).json({ message: "Could not create match." });
    }
  });

  // GET ALL MATCHES
  router.get("/", async (_req: Request, res: Response) => {
    try {
      const matches = await prisma.match.findMany({
        orderBy: { startTime: "asc" },
      });

      return res.json({ matches });
    } catch (error) {
      console.error("Get matches error:", error);
      return res.status(500).json({ message: "Could not fetch matches." });
    }
  });

  // GET ONE MATCH WITH ITS INNINGS AND BALLS
  router.get("/:matchId", async (req: Request, res: Response) => {
    try {
      const matchId = String(req.params.matchId);

      const match = await prisma.match.findUnique({
        where: { id: matchId },
        include: {
          innings: {
            orderBy: { inningsNumber: "asc" },
            include: {
              balls: { orderBy: { createdAt: "asc" } },
            },
          },
        },
      });

      if (!match) {
        return res.status(404).json({ message: "Match not found." });
      }

      return res.json({ match });
    } catch (error) {
      console.error("Get match error:", error);
      return res.status(500).json({ message: "Could not fetch match." });
    }
  });

  // START MATCH AND CREATE FIRST INNINGS
  router.post("/:matchId/start", async (req: Request, res: Response) => {
    try {
      const matchId = String(req.params.matchId);
      const { battingTeam } = req.body;

      const result = await prisma.$transaction(async (tx) => {
        const match = await tx.match.findUnique({
          where: { id: matchId },
        });

        if (!match) {
          throw new Error("MATCH_NOT_FOUND");
        }

        if (match.status !== "UPCOMING") {
          throw new Error("MATCH_ALREADY_STARTED");
        }

        if (battingTeam !== match.teamA && battingTeam !== match.teamB) {
          throw new Error("INVALID_BATTING_TEAM");
        }

        const innings = await tx.innings.create({
          data: {
            matchId,
            inningsNumber: 1,
            battingTeam,
          },
        });

        const updatedMatch = await tx.match.update({
          where: { id: matchId },
          data: {
            status: "LIVE",
            currentInnings: 1,
            currentOver: 0,
            currentBall: 0,
          },
        });

        return { match: updatedMatch, innings };
      });

      io.to(matchId).emit("match:started", result);

      return res.json({
        message: "Match started successfully.",
        ...result,
      });
    } catch (error) {
      if (error instanceof Error) {
        if (error.message === "MATCH_NOT_FOUND") {
          return res.status(404).json({ message: "Match not found." });
        }

        if (error.message === "MATCH_ALREADY_STARTED") {
          return res.status(409).json({ message: "Match has already started." });
        }

        if (error.message === "INVALID_BATTING_TEAM") {
          return res.status(400).json({
            message: "Batting team must be one of the two match teams.",
          });
        }
      }

      console.error("Start match error:", error);
      return res.status(500).json({ message: "Could not start match." });
    }
  });

  // RECORD A BALL
  router.post(
    "/:matchId/innings/:inningsNumber/balls",
    async (req: Request, res: Response) => {
      try {
        const matchId = String(req.params.matchId);
        const inningsNumber = Number(req.params.inningsNumber);

        const {
          batsman,
          bowler,
          runs,
          extras,
          extraType,
          isWicket,
          dismissalType,
          wicketPlayer,
          commentary,
        } = req.body;

        if (!Number.isInteger(inningsNumber) || inningsNumber < 1) {
          return res.status(400).json({ message: "Invalid innings number." });
        }

        if (
          extraType !== undefined &&
          !Object.values(ExtraType).includes(extraType)
        ) {
          return res.status(400).json({ message: "Invalid extra type." });
        }

        if (
          dismissalType !== undefined &&
          dismissalType !== null &&
          !Object.values(DismissalType).includes(dismissalType)
        ) {
          return res.status(400).json({ message: "Invalid dismissal type." });
        }

        const result = await recordBall({
          matchId,
          inningsNumber,
          batsman,
          bowler,
          runs,
          extras,
          extraType: extraType ?? ExtraType.NONE,
          isWicket,
          dismissalType: dismissalType ?? undefined,
          wicketPlayer,
          commentary,
        });

        // Notify viewers who joined this match's Socket.IO room.
        io.to(matchId).emit("score:update", result);

        return res.status(201).json({
          message: "Ball recorded successfully.",
          ...result,
        });
      } catch (error) {
        const message =
          error instanceof Error ? error.message : "Could not record ball.";

        console.error("Record ball error:", error);

        if (message === "Match not found." || message === "Innings not found. Create the innings first.") {
          return res.status(404).json({ message });
        }

        if (message === "Only live matches can receive score updates.") {
          return res.status(409).json({ message });
        }

        return res.status(400).json({ message });
      }
    }
  );

  return router;
}