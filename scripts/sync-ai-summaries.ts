// Nightly batch job: generates/refreshes every active player's cached AI
// fantasy summary. Never triggered by a page view - see src/lib/ai.ts and
// the Fantasy Outlook section on the player page, which only ever reads
// the cached PlayerAiSummary row (or lets the user hit Regenerate).
import "dotenv/config";
import { prisma } from "@/lib/prisma";
import { runJob, sleep } from "./lib/run-job";
import { buildLineupSlotMap, generateSummaryForPlayer } from "./lib/ai-summary";

async function main() {
  await runJob("sync-ai-summaries", async () => {
    const lineupSlotMap = await buildLineupSlotMap();

    const players = await prisma.player.findMany({
      where: { isActive: true, seasonStats: { some: { gameTypeId: 2 } } },
      select: {
        id: true,
        aiSummary: { select: { generatedAt: true } },
        seasonStats: {
          where: { gameTypeId: 2 },
          orderBy: { updatedAt: "desc" },
          take: 1,
          select: { updatedAt: true },
        },
      },
    });

    // Skip anyone whose stats haven't changed since their cached summary was
    // last generated - most players don't play every night, so regenerating
    // all ~800 of them unconditionally was pure wasted AI Gateway spend.
    const dueForRefresh = players.filter(
      (p) => !p.aiSummary || !p.seasonStats[0] || p.seasonStats[0].updatedAt > p.aiSummary.generatedAt
    );

    let updated = 0;
    let failed = 0;

    for (const { id } of dueForRefresh) {
      try {
        await generateSummaryForPlayer(id, lineupSlotMap);
        updated++;
      } catch (err) {
        failed++;
        console.error(`player ${id} failed:`, err);
      }
      await sleep(150);
    }

    return `generated ${updated} summaries, ${failed} failed, ${players.length - dueForRefresh.length} skipped (unchanged)`;
  });
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
