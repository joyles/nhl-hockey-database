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
      select: { id: true },
    });

    let updated = 0;
    let failed = 0;

    for (const { id } of players) {
      try {
        await generateSummaryForPlayer(id, lineupSlotMap);
        updated++;
      } catch (err) {
        failed++;
        console.error(`player ${id} failed:`, err);
      }
      await sleep(150);
    }

    return `generated ${updated} summaries, ${failed} failed`;
  });
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
