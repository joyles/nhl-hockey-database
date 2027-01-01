// Nightly job: refreshes each active skater's "recent form" signal - points
// per game over their last 10 games versus their season-long points per
// game. Skaters only (see getSkaterGameLog in src/lib/nhl.ts for why).
// Usage: tsx scripts/sync-recent-form.ts
import "dotenv/config";
import { prisma } from "@/lib/prisma";
import { runJob, sleep } from "./lib/run-job";
import { getSkaterGameLog } from "@/lib/nhl";

async function main() {
  await runJob("sync-recent-form", async () => {
    const latest = await prisma.playerSeasonStat.findFirst({
      where: { gameTypeId: 2 },
      orderBy: { season: "desc" },
      select: { season: true },
    });
    if (!latest) throw new Error("No PlayerSeasonStat rows yet - run sync-player-details first");
    const season = latest.season;

    const players = await prisma.player.findMany({
      where: { isActive: true, position: { not: "G" } },
      select: {
        id: true,
        nhlPlayerId: true,
        seasonStats: {
          where: { season, gameTypeId: 2 },
          select: { gamesPlayed: true, points: true },
        },
      },
    });

    let updated = 0;
    let skipped = 0;
    let failed = 0;

    for (const p of players) {
      const seasonGamesPlayed = p.seasonStats.reduce((sum, s) => sum + (s.gamesPlayed ?? 0), 0);
      const seasonPoints = p.seasonStats.reduce((sum, s) => sum + (s.points ?? 0), 0);

      if (seasonGamesPlayed === 0) {
        skipped++;
        continue;
      }

      try {
        const { gameLog } = await getSkaterGameLog(p.nhlPlayerId, season, 2);
        const last10 = gameLog.slice(0, 10);
        const last10GamesPlayed = last10.length;
        const last10Points = last10.reduce((sum, g) => sum + (g.points ?? 0), 0);

        if (last10GamesPlayed === 0) {
          skipped++;
          continue;
        }

        const last10Ppg = last10Points / last10GamesPlayed;
        const seasonPpg = seasonPoints / seasonGamesPlayed;

        await prisma.playerRecentForm.upsert({
          where: { playerId: p.id },
          update: {
            last10GamesPlayed,
            last10Points,
            last10Ppg,
            seasonGamesPlayed,
            seasonPoints,
            seasonPpg,
            formDelta: last10Ppg - seasonPpg,
          },
          create: {
            playerId: p.id,
            last10GamesPlayed,
            last10Points,
            last10Ppg,
            seasonGamesPlayed,
            seasonPoints,
            seasonPpg,
            formDelta: last10Ppg - seasonPpg,
          },
        });
        updated++;
      } catch (err) {
        failed++;
        console.error(`player ${p.id} failed:`, err);
      }
      await sleep(150);
    }

    return `season ${season}: updated ${updated}, skipped ${skipped} (no games), ${failed} failed`;
  });
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
