/*
  Warnings:

  - You are about to drop the column `innings` on the `Ball` table. All the data in the column will be lost.
  - A unique constraint covering the columns `[matchId,inningsNumber,overNumber,ballNumber]` on the table `Ball` will be added. If there are existing duplicate values, this will fail.
  - Added the required column `inningsId` to the `Ball` table without a default value. This is not possible if the table is not empty.
  - Added the required column `inningsNumber` to the `Ball` table without a default value. This is not possible if the table is not empty.

*/
-- CreateEnum
CREATE TYPE "ExtraType" AS ENUM ('NONE', 'WIDE', 'NO_BALL', 'BYE', 'LEG_BYE', 'PENALTY');

-- CreateEnum
CREATE TYPE "DismissalType" AS ENUM ('BOWLED', 'CAUGHT', 'LBW', 'RUN_OUT', 'STUMPED', 'HIT_WICKET', 'RETIRED_HURT', 'RETIRED_OUT', 'OBSTRUCTING_THE_FIELD', 'HIT_THE_BALL_TWICE', 'TIMED_OUT');

-- DropIndex
DROP INDEX "Ball_matchId_innings_overNumber_ballNumber_key";

-- AlterTable
ALTER TABLE "Ball" DROP COLUMN "innings",
ADD COLUMN     "dismissalType" "DismissalType",
ADD COLUMN     "extraType" "ExtraType" NOT NULL DEFAULT 'NONE',
ADD COLUMN     "inningsId" TEXT NOT NULL,
ADD COLUMN     "inningsNumber" INTEGER NOT NULL,
ADD COLUMN     "isLegalDelivery" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "wicketPlayer" TEXT;

-- CreateTable
CREATE TABLE "Innings" (
    "id" TEXT NOT NULL,
    "matchId" TEXT NOT NULL,
    "inningsNumber" INTEGER NOT NULL,
    "battingTeam" TEXT NOT NULL,
    "totalRuns" INTEGER NOT NULL DEFAULT 0,
    "wickets" INTEGER NOT NULL DEFAULT 0,
    "legalBalls" INTEGER NOT NULL DEFAULT 0,
    "totalExtras" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Innings_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Innings_matchId_idx" ON "Innings"("matchId");

-- CreateIndex
CREATE UNIQUE INDEX "Innings_matchId_inningsNumber_key" ON "Innings"("matchId", "inningsNumber");

-- CreateIndex
CREATE INDEX "Ball_inningsId_idx" ON "Ball"("inningsId");

-- CreateIndex
CREATE UNIQUE INDEX "Ball_matchId_inningsNumber_overNumber_ballNumber_key" ON "Ball"("matchId", "inningsNumber", "overNumber", "ballNumber");

-- AddForeignKey
ALTER TABLE "Innings" ADD CONSTRAINT "Innings_matchId_fkey" FOREIGN KEY ("matchId") REFERENCES "Match"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Ball" ADD CONSTRAINT "Ball_inningsId_fkey" FOREIGN KEY ("inningsId") REFERENCES "Innings"("id") ON DELETE CASCADE ON UPDATE CASCADE;
