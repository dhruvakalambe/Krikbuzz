/*
  Warnings:

  - A unique constraint covering the columns `[seq]` on the table `Ball` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[userId,matchId,innings,over]` on the table `Prediction` will be added. If there are existing duplicate values, this will fail.

*/
-- DropIndex
DROP INDEX "Ball_matchId_createdAt_idx";

-- DropIndex
DROP INDEX "Prediction_userId_matchId_key";

-- AlterTable
ALTER TABLE "Ball" ADD COLUMN     "seq" SERIAL NOT NULL;

-- AlterTable
ALTER TABLE "Prediction" ADD COLUMN     "bucket" TEXT NOT NULL DEFAULT '0-5',
ADD COLUMN     "innings" INTEGER NOT NULL DEFAULT 1,
ADD COLUMN     "over" INTEGER NOT NULL DEFAULT 0,
ALTER COLUMN "predictedWinner" DROP NOT NULL;

-- CreateIndex
CREATE UNIQUE INDEX "Ball_seq_key" ON "Ball"("seq");

-- CreateIndex
CREATE INDEX "Ball_matchId_seq_idx" ON "Ball"("matchId", "seq");

-- CreateIndex
CREATE INDEX "Prediction_matchId_innings_over_idx" ON "Prediction"("matchId", "innings", "over");

-- CreateIndex
CREATE UNIQUE INDEX "Prediction_userId_matchId_innings_over_key" ON "Prediction"("userId", "matchId", "innings", "over");
