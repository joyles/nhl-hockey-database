// Backfills the stats that live only in the NHL's Stats REST API, not the
// Web API player landing endpoint: hits/blockedShots for skaters, and raw
// saves/wins/losses for goalies. These are the categories Yahoo/ESPN default
// fantasy scoring uses that our other sync jobs don't already capture.
// Usage: tsx scripts/sync-fantasy-stats.ts [season] [gameTypeId]
// Defaults to the most recent regular season already in PlayerSeasonStat.
import "dotenv/config";
import { prisma } from "@/lib/prisma";
import { runJob } from "./lib/run-job";
import { getSkaterRealtimeStats, getGoalieSummaryStats } from "@/lib/nhl";

async function main() {
  await runJob("sync-fantasy-stats", async () => {
    let season = process.argv[2] ? Number(process.argv[2]) : undefined;
    const gameTypeId = process.argv[3] ? Number(process.argv[3]) : 2;

    if (!season) {
      const latest = await prisma.playerSeasonStat.findFirst({
        where: { gameTypeId },
        orderBy: { season: "desc" },
        select: { season: true },
      });
      if (!latest) throw new Error("No PlayerSeasonStat rows yet - run sync-player-details first");
      season = latest.season;
    }

    const players = await prisma.player.findMany({ select: { id: true, nhlPlayerId: true } });
    const playerIdByNhlId = new Map(players.map((p) => [p.nhlPlayerId, p.id]));

    const [skaterStats, goalieStats] = await Promise.all([
      getSkaterRealtimeStats(season, gameTypeId),
      getGoalieSummaryStats(season, gameTypeId),
    ]);

    let skaterUpdates = 0;
    for (const s of skaterStats) {
      const playerId = playerIdByNhlId.get(s.playerId);
      if (!playerId) continue;
      const result = await prisma.playerSeasonStat.updateMany({
        where: { playerId, season, gameTypeId },
        data: { hits: s.hits ?? null, blockedShots: s.blockedShots ?? null },
      });
      skaterUpdates += result.count;
    }

    let goalieUpdates = 0;
    for (const g of goalieStats) {
      const playerId = playerIdByNhlId.get(g.playerId);
      if (!playerId) continue;
      const result = await prisma.playerSeasonStat.updateMany({
        where: { playerId, season, gameTypeId },
        data: {
          gamesStarted: g.gamesStarted ?? null,
          wins: g.wins ?? null,
          losses: g.losses ?? null,
          otLosses: g.otLosses ?? null,
          goalsAgainst: g.goalsAgainst ?? null,
          goalsAgainstAvg: g.goalsAgainstAverage ?? null,
          savePct: g.savePct ?? null,
          saves: g.saves ?? null,
          shutouts: g.shutouts ?? null,
        },
      });
      goalieUpdates += result.count;
    }

    return `season ${season}: updated ${skaterUpdates} skater rows, ${goalieUpdates} goalie rows`;
  });
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
