"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.recordBall = recordBall;
const client_1 = require("@prisma/client");
const prisma_1 = require("../lib/prisma");
const gemini_service_1 = require("./gemini.service");
async function recordBall(input) {
    const { matchId, inningsNumber, batsman, bowler, runs = 0, extras = 0, extraType = client_1.ExtraType.NONE, isWicket = false, dismissalType, wicketPlayer, commentary, } = input;
    // Basic validation
    if (!matchId || !commentary?.trim()) {
        throw new Error("Match ID and commentary are required.");
    }
    if (!Number.isInteger(inningsNumber) || inningsNumber < 1 || inningsNumber > 4) {
        throw new Error("Innings number must be between 1 and 4.");
    }
    if (!Number.isInteger(runs) || runs < 0 || runs > 6) {
        throw new Error("Runs must be a whole number between 0 and 6.");
    }
    if (!Number.isInteger(extras) || extras < 0) {
        throw new Error("Extras must be a non-negative whole number.");
    }
    if ((extraType === client_1.ExtraType.WIDE || extraType === client_1.ExtraType.NO_BALL) &&
        extras < 1) {
        throw new Error("A wide or no-ball must include at least one extra run.");
    }
    if (isWicket && !dismissalType) {
        throw new Error("Please provide a dismissal type for a wicket.");
    }
    if (!isWicket && dismissalType) {
        throw new Error("Dismissal type cannot be provided without a wicket.");
    }
    if (isWicket && !wicketPlayer?.trim()) {
        throw new Error("Please provide the dismissed player's name.");
    }
    if (isWicket &&
        extraType === client_1.ExtraType.WIDE &&
        !(dismissalType === client_1.DismissalType.RUN_OUT ||
            dismissalType === client_1.DismissalType.STUMPED ||
            dismissalType === client_1.DismissalType.HIT_WICKET)) {
        throw new Error("This dismissal is not supported on a wide.");
    }
    if (isWicket &&
        extraType === client_1.ExtraType.NO_BALL &&
        !(dismissalType === client_1.DismissalType.RUN_OUT ||
            dismissalType === client_1.DismissalType.OBSTRUCTING_THE_FIELD ||
            dismissalType === client_1.DismissalType.HIT_THE_BALL_TWICE)) {
        throw new Error("This dismissal is not supported on a no-ball.");
    }
    // Wides and no-balls do not count as legal deliveries.
    const isLegalDelivery = extraType !== client_1.ExtraType.WIDE &&
        extraType !== client_1.ExtraType.NO_BALL;
    const result = await prisma_1.prisma.$transaction(async (tx) => {
        const match = await tx.match.findUnique({
            where: { id: matchId },
        });
        if (!match) {
            throw new Error("Match not found.");
        }
        if (match.status !== "LIVE") {
            throw new Error("Only live matches can receive score updates.");
        }
        const innings = await tx.innings.findUnique({
            where: {
                matchId_inningsNumber: {
                    matchId,
                    inningsNumber,
                },
            },
        });
        if (!innings) {
            throw new Error("Innings not found. Create the innings first.");
        }
        // Determine the current over from legal deliveries.
        const overNumber = Math.floor(innings.legalBalls / 6);
        // Illegal deliveries still occupy a delivery position.
        const deliveriesInOver = await tx.ball.count({
            where: {
                inningsId: innings.id,
                overNumber,
            },
        });
        const ballNumber = deliveriesInOver + 1;
        const totalRuns = runs + extras;
        // Save the delivery.
        const ball = await tx.ball.create({
            data: {
                matchId,
                inningsId: innings.id,
                inningsNumber,
                overNumber,
                ballNumber,
                batsman,
                bowler,
                runs,
                extras,
                extraType,
                isLegalDelivery,
                isWicket,
                dismissalType: isWicket ? dismissalType : null,
                wicketPlayer: isWicket ? wicketPlayer : null,
                commentary: commentary.trim(),
            },
        });
        // Update the innings totals atomically.
        const updatedInnings = await tx.innings.update({
            where: { id: innings.id },
            data: {
                totalRuns: { increment: totalRuns },
                wickets: { increment: isWicket ? 1 : 0 },
                legalBalls: { increment: isLegalDelivery ? 1 : 0 },
                totalExtras: { increment: extras },
            },
        });
        // Score predictions when six legal deliveries complete an over.
        if (isLegalDelivery &&
            updatedInnings.legalBalls > 0 &&
            updatedInnings.legalBalls % 6 === 0) {
            const completedOver = Math.floor((updatedInnings.legalBalls - 1) / 6);
            const overBalls = await tx.ball.findMany({
                where: {
                    inningsId: innings.id,
                    overNumber: completedOver,
                },
                select: {
                    runs: true,
                    extras: true,
                },
            });
            const overRuns = overBalls.reduce((total, ball) => total + ball.runs + ball.extras, 0);
            const actualBucket = overRuns <= 5 ? "0-5" : overRuns <= 10 ? "6-10" : "11+";
            const predictions = await tx.prediction.findMany({
                where: {
                    matchId,
                    innings: inningsNumber,
                    over: completedOver,
                },
            });
            for (const prediction of predictions) {
                const buckets = ["0-5", "6-10", "11+"];
                const predictedIndex = buckets.indexOf(prediction.bucket);
                const actualIndex = buckets.indexOf(actualBucket);
                const points = predictedIndex === actualIndex
                    ? 10
                    : Math.abs(predictedIndex - actualIndex) === 1
                        ? 3
                        : 0;
                await tx.prediction.update({
                    where: { id: prediction.id },
                    data: { points: { increment: points } },
                });
            }
        }
        // Keep the summary fields on Match in sync.
        const overs = `${Math.floor(updatedInnings.legalBalls / 6)}.${updatedInnings.legalBalls % 6}`;
        const scoreUpdate = innings.battingTeam === match.teamA
            ? {
                teamAScore: updatedInnings.totalRuns,
                teamAWickets: updatedInnings.wickets,
                teamAOvers: overs,
            }
            : innings.battingTeam === match.teamB
                ? {
                    teamBScore: updatedInnings.totalRuns,
                    teamBWickets: updatedInnings.wickets,
                    teamBOvers: overs,
                }
                : null;
        if (!scoreUpdate) {
            throw new Error("The innings batting team does not match either match team.");
        }
        await tx.match.update({
            where: { id: matchId },
            data: {
                ...scoreUpdate,
                currentInnings: inningsNumber,
                currentOver: Math.floor(updatedInnings.legalBalls / 6),
                currentBall: updatedInnings.legalBalls % 6,
            },
        });
        return {
            ball,
            score: {
                runs: updatedInnings.totalRuns,
                wickets: updatedInnings.wickets,
                overs,
                extras: updatedInnings.totalExtras,
                legalBalls: updatedInnings.legalBalls,
            },
        };
    }, {
        isolationLevel: client_1.Prisma.TransactionIsolationLevel.Serializable,
    });
    // Generate AI commentary in the background.
    // This never delays the score update response.
    // Generate AI commentary only for important deliveries.
    const isImportantDelivery = result.ball.isWicket ||
        result.ball.runs === 4 ||
        result.ball.runs === 6;
    if (isImportantDelivery) {
        void (0, gemini_service_1.generateBallCommentary)({
            innings: inningsNumber,
            over: result.ball.overNumber,
            ball: result.ball.ballNumber,
            batsman: result.ball.batsman,
            bowler: result.ball.bowler,
            runs: result.ball.runs,
            extras: result.ball.extras,
            extraType: result.ball.extraType,
            isWicket: result.ball.isWicket,
            dismissalType: result.ball.dismissalType,
            wicketPlayer: result.ball.wicketPlayer,
        })
            .then(async (aiCommentary) => {
            if (!aiCommentary)
                return;
            await prisma_1.prisma.ball.update({
                where: { id: result.ball.id },
                data: { commentary: aiCommentary },
            });
            console.log(`AI commentary generated for ball ${result.ball.seq}`);
        })
            .catch((error) => {
            console.error("Background commentary failed:", error);
        });
    }
    return result;
}
