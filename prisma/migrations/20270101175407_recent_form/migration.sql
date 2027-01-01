-- CreateTable
CREATE TABLE "PlayerRecentForm" (
    "id" SERIAL NOT NULL,
    "playerId" INTEGER NOT NULL,
    "last10GamesPlayed" INTEGER NOT NULL,
    "last10Points" INTEGER NOT NULL,
    "last10Ppg" DOUBLE PRECISION NOT NULL,
    "seasonGamesPlayed" INTEGER NOT NULL,
    "seasonPoints" INTEGER NOT NULL,
    "seasonPpg" DOUBLE PRECISION NOT NULL,
    "formDelta" DOUBLE PRECISION NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PlayerRecentForm_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "PlayerRecentForm_playerId_key" ON "PlayerRecentForm"("playerId");

-- CreateIndex
CREATE INDEX "PlayerRecentForm_formDelta_idx" ON "PlayerRecentForm"("formDelta");

-- AddForeignKey
ALTER TABLE "PlayerRecentForm" ADD CONSTRAINT "PlayerRecentForm_playerId_fkey" FOREIGN KEY ("playerId") REFERENCES "Player"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
