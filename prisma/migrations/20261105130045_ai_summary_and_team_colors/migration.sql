-- AlterTable
ALTER TABLE "Team" ADD COLUMN     "primaryColor" TEXT,
ADD COLUMN     "secondaryColor" TEXT;

-- CreateTable
CREATE TABLE "PlayerAiSummary" (
    "id" SERIAL NOT NULL,
    "playerId" INTEGER NOT NULL,
    "content" TEXT NOT NULL,
    "model" TEXT NOT NULL,
    "generatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PlayerAiSummary_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "PlayerAiSummary_playerId_key" ON "PlayerAiSummary"("playerId");

-- AddForeignKey
ALTER TABLE "PlayerAiSummary" ADD CONSTRAINT "PlayerAiSummary_playerId_fkey" FOREIGN KEY ("playerId") REFERENCES "Player"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
