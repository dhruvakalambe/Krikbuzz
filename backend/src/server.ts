import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import { createServer } from "http";
import { Server } from "socket.io";

import authRoutes from "./routes/auth.routes";
import createMatchRoutes from "./routes/match.routes";
import { prisma } from "./lib/prisma";

dotenv.config();

const app = express();
const httpServer = createServer(app);

const CLIENT_URL = process.env.CLIENT_URL || "http://localhost:3000";

app.use(cors({ origin: CLIENT_URL }));
app.use(express.json({ limit: "10kb" }));

const io = new Server(httpServer, {
  cors: {
    origin: CLIENT_URL,
    methods: ["GET", "POST"],
  },
});

app.get("/", (_req, res) => {
  res.json({
    message: "Welcome to Krikbuzz Live API!",
    status: "running",
  });
});

app.get("/api/health", async (_req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;

    res.json({
      status: "healthy",
      database: "connected",
    });
  } catch {
    res.status(503).json({
      status: "unhealthy",
      database: "disconnected",
    });
  }
});

app.use("/api/auth", authRoutes);
app.use("/api/matches", createMatchRoutes(io));

// Socket.IO connections
io.on("connection", (socket) => {
  console.log("Socket connected:", socket.id);

  socket.on("join-match", (matchId: string) => {
    if (typeof matchId !== "string" || !matchId.trim()) return;

    socket.join(matchId);
    console.log(`${socket.id} joined match ${matchId}`);
  });

  socket.on("leave-match", (matchId: string) => {
    if (typeof matchId !== "string" || !matchId.trim()) return;

    socket.leave(matchId);
  });

  socket.on("disconnect", () => {
    console.log("Socket disconnected:", socket.id);
  });
});

const PORT = Number(process.env.PORT) || 5000;

httpServer.listen(PORT, () => {
  console.log(`Krikbuzz API running at http://localhost:${PORT}`);
});

process.on("SIGINT", async () => {
  await prisma.$disconnect();
  httpServer.close(() => process.exit(0));
});