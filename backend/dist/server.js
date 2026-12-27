"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const cors_1 = __importDefault(require("cors"));
const dotenv_1 = __importDefault(require("dotenv"));
const http_1 = require("http");
const socket_io_1 = require("socket.io");
const ws_1 = require("ws");
const auth_routes_1 = __importDefault(require("./routes/auth.routes"));
const match_routes_1 = __importDefault(require("./routes/match.routes"));
const prisma_1 = require("./lib/prisma");
const live_events_1 = require("./lib/live-events");
const demo_simulator_1 = require("./services/demo-simulator");
dotenv_1.default.config();
const app = (0, express_1.default)();
const httpServer = (0, http_1.createServer)(app);
const CLIENT_URL = process.env.CLIENT_URL || "http://localhost:3000";
app.use((0, cors_1.default)({ origin: CLIENT_URL }));
app.use(express_1.default.json({ limit: "10kb" }));
const io = new socket_io_1.Server(httpServer, {
    cors: {
        origin: CLIENT_URL,
        methods: ["GET", "POST"],
    },
});
// Required health endpoint
app.get("/api/health", async (_req, res) => {
    try {
        await prisma_1.prisma.$queryRaw `SELECT 1`;
        return res.json({ status: "ok" });
    }
    catch {
        return res.status(503).json({ status: "unavailable" });
    }
});
app.get("/", (_req, res) => {
    res.json({
        message: "Welcome to Krikbuzz Live API!",
        status: "running",
    });
});
app.use("/api/auth", auth_routes_1.default);
app.use("/api/matches", (0, match_routes_1.default)(io));
// Native WebSocket server at /ws
const wss = new ws_1.WebSocketServer({
    noServer: true,
});
const clientStates = new WeakMap();
// Send one ball to a connected client
function sendBall(socket, state, ball) {
    if (socket.readyState !== ws_1.WebSocket.OPEN)
        return;
    if (ball.seq <= state.lastSeq)
        return;
    socket.send(JSON.stringify({
        type: "ball",
        ...ball,
    }));
    state.lastSeq = ball.seq;
}
// Publish newly committed balls to connected clients
live_events_1.liveFeed.on("ball", (ball) => {
    console.log("BROADCASTING BALL:", ball.seq, "MATCH:", ball.matchId);
    io.to(ball.matchId).emit("score:update", { ball });
    wss.clients.forEach((socket) => {
        const state = clientStates.get(socket);
        if (!state || state.matchId !== ball.matchId)
            return;
        if (state.buffering) {
            state.pending.push(ball);
        }
        else {
            sendBall(socket, state, ball);
        }
    });
});
// Upgrade only requests targeting /ws
httpServer.on("upgrade", (request, socket, head) => {
    const url = new URL(request.url || "/", "http://localhost");
    if (url.pathname !== "/ws") {
        return;
    }
    wss.handleUpgrade(request, socket, head, (webSocket) => {
        wss.emit("connection", webSocket, request);
    });
});
// Handle WebSocket connections and replay
wss.on("connection", async (socket, request) => {
    const url = new URL(request.url || "/", "http://localhost");
    const matchId = url.searchParams.get("matchId");
    const since = Number(url.searchParams.get("since") ?? 0);
    if (!matchId ||
        !Number.isSafeInteger(since) ||
        since < 0) {
        socket.close(1008, "Invalid matchId or since parameter");
        return;
    }
    const state = {
        matchId,
        lastSeq: since,
        buffering: true,
        pending: [],
    };
    // Subscribe before querying history to avoid missing new balls.
    clientStates.set(socket, state);
    try {
        const match = await prisma_1.prisma.match.findUnique({
            where: { id: matchId },
            select: { id: true },
        });
        if (!match) {
            socket.close(1008, "Match not found");
            return;
        }
        const historicalBalls = await prisma_1.prisma.ball.findMany({
            where: {
                matchId,
                seq: { gt: since },
            },
            orderBy: {
                seq: "asc",
            },
        });
        // Send historical deliveries first.
        for (const ball of historicalBalls) {
            sendBall(socket, state, ball);
        }
        // Send deliveries received while history was loading.
        state.pending.sort((a, b) => a.seq - b.seq);
        for (const ball of state.pending) {
            sendBall(socket, state, ball);
        }
        state.pending = [];
        state.buffering = false;
        console.log(`WebSocket connected: match=${matchId}, lastSeq=${state.lastSeq}`);
    }
    catch (error) {
        console.error("WebSocket replay error:", error);
        socket.close(1011, "Could not load ball history");
    }
});
// Keep existing Socket.IO support
io.on("connection", (socket) => {
    console.log("Socket.IO connected:", socket.id);
    socket.on("join-match", (matchId) => {
        if (typeof matchId !== "string" || !matchId.trim())
            return;
        socket.join(matchId);
    });
    socket.on("leave-match", (matchId) => {
        if (typeof matchId !== "string" || !matchId.trim())
            return;
        socket.leave(matchId);
    });
    socket.on("disconnect", () => {
        console.log("Socket.IO disconnected:", socket.id);
    });
});
const PORT = Number(process.env.PORT) || 5000;
httpServer.listen(PORT, () => {
    console.log(`Krikbuzz API running at http://localhost:${PORT}`);
    console.log(`WebSocket endpoint: ws://localhost:${PORT}/ws`);
    (0, demo_simulator_1.startDemoSimulator)().catch((error) => {
        console.error("Could not start demo simulator:", error);
    });
});
process.on("SIGINT", async () => {
    wss.close();
    io.close();
    await prisma_1.prisma.$disconnect();
    process.exit(0);
});
