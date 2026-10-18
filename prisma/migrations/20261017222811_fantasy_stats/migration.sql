-- AlterTable
ALTER TABLE "PlayerSeasonStat" ADD COLUMN     "blockedShots" INTEGER,
ADD COLUMN     "gameWinningGoals" INTEGER,
ADD COLUMN     "gamesStarted" INTEGER,
ADD COLUMN     "goalsAgainst" INTEGER,
ADD COLUMN     "goalsAgainstAvg" DOUBLE PRECISION,
ADD COLUMN     "hits" INTEGER,
ADD COLUMN     "losses" INTEGER,
ADD COLUMN     "otLosses" INTEGER,
ADD COLUMN     "savePct" DOUBLE PRECISION,
ADD COLUMN     "saves" INTEGER,
ADD COLUMN     "shutouts" INTEGER,
ADD COLUMN     "wins" INTEGER;
