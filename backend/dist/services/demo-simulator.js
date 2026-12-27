"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.startDemoSimulator = startDemoSimulator;
const client_1 = require("@prisma/client");
const prisma_1 = require("../lib/prisma");
const scoring_service_1 = require("./scoring.service");
const DEMO_MATCH_ID = "demo";
const runSequence = [0, 1, 2, 4, 0, 1, 3, 0, 6, 1, 0, 2];
let simulatorStarted = false;
async function startDemoSimulator() {
    if (simulatorStarted)
        return;
    // Create the permanent demo match if it doesn't exist.
    await prisma_1.prisma.match.upsert({
        where: { id: DEMO_MATCH_ID },
        create: {
            id: DEMO_MATCH_ID,
            title: "Krikbuzz Live Demo",
            teamA: "India",
            teamB: "Australia",
            venue: "Krikbuzz Demo Stadium",
            startTime: new Date(),
            status: "LIVE",
        },
        update: {
            status: "LIVE",
        },
    });
    // Ensure the first innings exists.
    await prisma_1.prisma.innings.upsert({
        where: {
            matchId_inningsNumber: {
                matchId: DEMO_MATCH_ID,
                inningsNumber: 1,
            },
        },
        create: {
            matchId: DEMO_MATCH_ID,
            inningsNumber: 1,
            battingTeam: "India",
        },
        update: {},
    });
    simulatorStarted = true;
    console.log("Demo match is ready: /api/matches/demo");
    let deliveryNumber = 0;
    // Record one delivery every 2.5 seconds.
    setInterval(async () => {
        try {
            const runs = runSequence[deliveryNumber % runSequence.length];
            await (0, scoring_service_1.recordBall)({
                matchId: DEMO_MATCH_ID,
                inningsNumber: 1,
                batsman: deliveryNumber % 2 === 0 ? "Rohit Sharma" : "Virat Kohli",
                bowler: "Pat Cummins",
                runs,
                extras: 0,
                extraType: client_1.ExtraType.NONE,
                isWicket: false,
                commentary: runs === 0
                    ? "A dot ball. The bowler keeps the batter quiet."
                    : `${runs} run${runs === 1 ? "" : "s"} scored. The batting side keeps the innings moving.`,
            });
            deliveryNumber++;
            console.log(`Demo delivery recorded: ${deliveryNumber}`);
        }
        catch (error) {
            console.error("Demo simulator error:", error);
        }
    }, 2500);
}
