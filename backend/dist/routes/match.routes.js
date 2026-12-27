"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = createMatchRoutes;
const express_1 = require("express");
const client_1 = require("@prisma/client");
const prisma_1 = require("../lib/prisma");
const scoring_service_1 = require("../services/scoring.service");
const gemini_service_1 = require("../services/gemini.service");
const auth_middleware_1 = require("../middleware/auth.middleware");
function createMatchRoutes(io) {
    const router = (0, express_1.Router)();
    // CREATE A MATCH
    router.post("/", async (req, res) => {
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
            const match = await prisma_1.prisma.match.create({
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
        }
        catch (error) {
            console.error("Create match error:", error);
            return res.status(500).json({ message: "Could not create match." });
        }
    });
    // GET ALL MATCHES
    router.get("/", async (_req, res) => {
        try {
            const matches = await prisma_1.prisma.match.findMany({
                orderBy: { startTime: "asc" },
            });
            return res.json({ matches });
        }
        catch (error) {
            console.error("Get matches error:", error);
            return res.status(500).json({ message: "Could not fetch matches." });
        }
    });
    // GET BALLS AFTER A SEQUENCE NUMBER (RECONNECT SUPPORT)
    router.get("/:matchId/balls", async (req, res) => {
        try {
            const matchId = String(req.params.matchId);
            const since = Number(req.query.since ?? 0);
            if (!Number.isSafeInteger(since) || since < 0) {
                return res.status(400).json({
                    message: "The since parameter must be a non-negative integer.",
                });
            }
            const match = await prisma_1.prisma.match.findUnique({
                where: { id: matchId },
                select: { id: true },
            });
            if (!match) {
                return res.status(404).json({ message: "Match not found." });
            }
            const balls = await prisma_1.prisma.ball.findMany({
                where: {
                    matchId,
                    seq: { gt: since },
                },
                orderBy: { seq: "asc" },
            });
            return res.json({ balls });
        }
        catch (error) {
            console.error("Get ball history error:", error);
            return res.status(500).json({
                message: "Could not fetch ball history.",
            });
        }
    });
    // GET ONE MATCH WITH ITS INNINGS AND BALLS
    router.get("/:matchId", async (req, res) => {
        try {
            const matchId = String(req.params.matchId);
            const match = await prisma_1.prisma.match.findUnique({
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
        }
        catch (error) {
            console.error("Get match error:", error);
            return res.status(500).json({ message: "Could not fetch match." });
        }
    });
    // START MATCH AND CREATE FIRST INNINGS
    router.post("/:matchId/start", async (req, res) => {
        try {
            const matchId = String(req.params.matchId);
            const { battingTeam } = req.body;
            const result = await prisma_1.prisma.$transaction(async (tx) => {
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
        }
        catch (error) {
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
    router.post("/:matchId/innings/:inningsNumber/balls", async (req, res) => {
        try {
            const matchId = String(req.params.matchId);
            const inningsNumber = Number(req.params.inningsNumber);
            const { batsman, bowler, runs, extras, extraType, isWicket, dismissalType, wicketPlayer, commentary, } = req.body;
            if (!Number.isInteger(inningsNumber) || inningsNumber < 1) {
                return res.status(400).json({ message: "Invalid innings number." });
            }
            if (extraType !== undefined &&
                !Object.values(client_1.ExtraType).includes(extraType)) {
                return res.status(400).json({ message: "Invalid extra type." });
            }
            if (dismissalType !== undefined &&
                dismissalType !== null &&
                !Object.values(client_1.DismissalType).includes(dismissalType)) {
                return res.status(400).json({ message: "Invalid dismissal type." });
            }
            const result = await (0, scoring_service_1.recordBall)({
                matchId,
                inningsNumber,
                batsman,
                bowler,
                runs,
                extras,
                extraType: extraType ?? client_1.ExtraType.NONE,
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
        }
        catch (error) {
            const message = error instanceof Error ? error.message : "Could not record ball.";
            console.error("Record ball error:", error);
            if (message === "Match not found." || message === "Innings not found. Create the innings first.") {
                return res.status(404).json({ message });
            }
            if (message === "Only live matches can receive score updates.") {
                return res.status(409).json({ message });
            }
            return res.status(400).json({ message });
        }
    });
    // SUBMIT A PREDICTION
    router.post("/:matchId/predictions", auth_middleware_1.authenticate, async (req, res) => {
        try {
            const matchId = String(req.params.matchId);
            const userId = req.user.id;
            const { innings, over, bucket } = req.body;
            const validBuckets = ["0-5", "6-10", "11+"];
            if (!Number.isInteger(innings) ||
                innings < 1 ||
                innings > 4 ||
                !Number.isInteger(over) ||
                over < 0 ||
                !validBuckets.includes(bucket)) {
                return res.status(400).json({
                    message: "Provide valid innings, over and prediction bucket.",
                });
            }
            const match = await prisma_1.prisma.match.findUnique({
                where: { id: matchId },
            });
            if (!match) {
                return res.status(404).json({ message: "Match not found." });
            }
            const inningsRecord = await prisma_1.prisma.innings.findUnique({
                where: {
                    matchId_inningsNumber: { matchId, inningsNumber: innings },
                },
            });
            if (!inningsRecord) {
                return res.status(404).json({ message: "Innings not found." });
            }
            const ballsInOver = await prisma_1.prisma.ball.count({
                where: {
                    matchId,
                    inningsNumber: innings,
                    overNumber: over,
                },
            });
            if (ballsInOver > 0) {
                return res.status(409).json({
                    message: "Predictions are locked because this over has started.",
                });
            }
            if (match.status !== "LIVE") {
                return res.status(409).json({
                    message: "Predictions are only available for live matches.",
                });
            }
            const prediction = await prisma_1.prisma.prediction.create({
                data: {
                    userId,
                    matchId,
                    innings,
                    over,
                    bucket,
                },
            });
            return res.status(201).json({
                message: "Prediction submitted successfully.",
                prediction,
            });
        }
        catch (error) {
            if (error.code === "P2002") {
                return res.status(409).json({
                    message: "You have already predicted this over.",
                });
            }
            console.error("Prediction error:", error);
            return res.status(500).json({
                message: "Could not submit prediction.",
            });
        }
    });
    // GET MATCH LEADERBOARD
    router.get("/:matchId/leaderboard", async (req, res) => {
        try {
            const matchId = String(req.params.matchId);
            const predictions = await prisma_1.prisma.prediction.findMany({
                where: { matchId },
                select: {
                    userId: true,
                    points: true,
                    user: {
                        select: {
                            name: true,
                        },
                    },
                },
            });
            const totals = new Map();
            for (const prediction of predictions) {
                const current = totals.get(prediction.userId);
                if (current) {
                    current.points += prediction.points;
                }
                else {
                    totals.set(prediction.userId, {
                        userId: prediction.userId,
                        name: prediction.user.name,
                        points: prediction.points,
                    });
                }
            }
            const leaderboard = Array.from(totals.values())
                .sort((a, b) => b.points - a.points)
                .map((entry, index) => ({
                rank: index + 1,
                ...entry,
            }));
            return res.json({ leaderboard });
        }
        catch (error) {
            console.error("Leaderboard error:", error);
            return res.status(500).json({
                message: "Could not fetch leaderboard.",
            });
        }
    });
    // CHAT RATE LIMIT: maximum 5 messages per user per 10 seconds.
    const chatRateLimits = new Map();
    // SEND CHAT MESSAGE
    router.post("/:matchId/chat", auth_middleware_1.authenticate, async (req, res) => {
        try {
            const matchId = String(req.params.matchId);
            const userId = req.user.id;
            const text = req.body.text;
            if (typeof text !== "string" || !text.trim() || text.length > 500) {
                return res.status(400).json({
                    message: "Message must contain 1–500 characters.",
                });
            }
            const match = await prisma_1.prisma.match.findUnique({
                where: { id: matchId },
            });
            if (!match) {
                return res.status(404).json({ message: "Match not found." });
            }
            const key = `${matchId}:${userId}`;
            const now = Date.now();
            const recent = (chatRateLimits.get(key) || []).filter((time) => now - time < 10000);
            if (recent.length >= 5) {
                return res.status(429).json({
                    message: "Chat limit reached. Try again in a few seconds.",
                });
            }
            // Basic rule-based moderation (not AI moderation).
            const blockedTerms = [
                "kill yourself",
                "racial slur",
                "threaten to kill",
                "idiot",
                "stupid",
                "moron",
                "dumbass",
                "shut up",
                "hate you",
                "go die",
            ];
            // AI chat moderation using Gemini
            const aiModeration = await (0, gemini_service_1.moderateChatMessage)(text.trim());
            if (aiModeration === false) {
                return res.status(422).json({
                    message: "Your message was blocked by AI chat moderation.",
                });
            }
            const normalizedText = text.toLowerCase();
            if (blockedTerms.some((term) => normalizedText.includes(term))) {
                return res.status(422).json({
                    message: "Your message was blocked by chat moderation.",
                });
            }
            recent.push(now);
            chatRateLimits.set(key, recent);
            const message = await prisma_1.prisma.chatMessage.create({
                data: {
                    matchId,
                    userId,
                    message: text.trim(),
                },
                include: {
                    user: {
                        select: { id: true, name: true },
                    },
                },
            });
            io.to(matchId).emit("chat:message", message);
            return res.status(201).json({
                message: "Chat message sent.",
                data: message,
            });
        }
        catch (error) {
            console.error("Chat error:", error);
            return res.status(500).json({
                message: "Could not send chat message.",
            });
        }
    });
    // GET CHAT HISTORY
    router.get("/:matchId/chat", async (req, res) => {
        try {
            const matchId = String(req.params.matchId);
            const messages = await prisma_1.prisma.chatMessage.findMany({
                where: { matchId },
                orderBy: { createdAt: "desc" },
                take: 50,
                include: {
                    user: {
                        select: { id: true, name: true },
                    },
                },
            });
            return res.json({ messages: messages.reverse() });
        }
        catch (error) {
            console.error("Chat history error:", error);
            return res.status(500).json({
                message: "Could not fetch chat history.",
            });
        }
    });
    // ASK THE MATCH — answers using stored match data only.
    // ASK THE MATCH — Gemini answers using stored match data only.
    router.post("/:matchId/ask", async (req, res) => {
        try {
            const matchId = String(req.params.matchId);
            const question = req.body.question;
            if (typeof question !== "string" ||
                !question.trim() ||
                question.length > 300) {
                return res.status(400).json({
                    message: "Enter a question of up to 300 characters.",
                });
            }
            const match = await prisma_1.prisma.match.findUnique({
                where: { id: matchId },
                include: {
                    innings: {
                        orderBy: { inningsNumber: "asc" },
                        include: {
                            balls: {
                                orderBy: { seq: "desc" },
                                take: 30,
                            },
                        },
                    },
                },
            });
            if (!match) {
                return res.status(404).json({
                    message: "Match not found.",
                });
            }
            const matchData = {
                match: {
                    teamA: match.teamA,
                    teamB: match.teamB,
                    status: match.status,
                    teamAScore: match.teamAScore,
                    teamAWickets: match.teamAWickets,
                    teamAOvers: match.teamAOvers,
                    teamBScore: match.teamBScore,
                    teamBWickets: match.teamBWickets,
                    teamBOvers: match.teamBOvers,
                },
                innings: match.innings.map((inn) => ({
                    inningsNumber: inn.inningsNumber,
                    battingTeam: inn.battingTeam,
                    totalRuns: inn.totalRuns,
                    wickets: inn.wickets,
                    legalBalls: inn.legalBalls,
                    overs: `${Math.floor(inn.legalBalls / 6)}.${inn.legalBalls % 6}`,
                    recentDeliveries: inn.balls.map((ball) => ({
                        sequence: ball.seq,
                        over: ball.overNumber,
                        ball: ball.ballNumber,
                        batsman: ball.batsman,
                        bowler: ball.bowler,
                        runs: ball.runs,
                        extras: ball.extras,
                        wicket: ball.isWicket,
                        commentary: ball.commentary,
                    })),
                })),
            };
            const answer = await (0, gemini_service_1.generateMatchAnswer)(question.trim(), matchData);
            return res.json({
                answer: answer ||
                    "I can't verify that from the match data currently available.",
            });
        }
        catch (error) {
            console.error("Ask match error:", error);
            return res.status(500).json({
                message: "Could not answer your question.",
            });
        }
    });
    // ADMIN-ONLY MATCH SIMULATION
    router.post("/:matchId/simulate", auth_middleware_1.authenticate, auth_middleware_1.requireAdmin, async (req, res) => {
        try {
            const matchId = String(req.params.matchId);
            const match = await prisma_1.prisma.match.findUnique({
                where: { id: matchId },
            });
            if (!match) {
                return res.status(404).json({ message: "Match not found." });
            }
            if (match.status !== "LIVE") {
                return res.status(409).json({
                    message: "Only live matches can be simulated.",
                });
            }
            const inningsNumber = Number(req.body.innings ?? 1);
            const runs = Number(req.body.runs ?? 1);
            if (!Number.isInteger(inningsNumber) ||
                inningsNumber < 1 ||
                inningsNumber > 4 ||
                !Number.isInteger(runs) ||
                runs < 0 ||
                runs > 6) {
                return res.status(400).json({
                    message: "Invalid innings or runs value.",
                });
            }
            const result = await (0, scoring_service_1.recordBall)({
                matchId,
                inningsNumber,
                batsman: "Demo Batter",
                bowler: "Demo Bowler",
                runs,
                extras: 0,
                extraType: client_1.ExtraType.NONE,
                isWicket: false,
                commentary: `${runs} run${runs === 1 ? "" : "s"} scored in the simulated delivery.`,
            });
            io.to(matchId).emit("score:update", result.score);
            return res.status(201).json({
                message: "Simulation delivery recorded.",
                ball: result.ball,
                score: result.score,
            });
        }
        catch (error) {
            console.error("Simulation error:", error);
            return res.status(500).json({
                message: "Could not simulate delivery.",
            });
        }
    });
    return router;
}
