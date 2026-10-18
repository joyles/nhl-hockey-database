// Backfills draft year/round/pick for players already in our DB (current
// rosters, from sync-rosters). This only updates existing Player rows by
// matching prospect.id to nhlPlayerId - it does not create rows for drafted
// players who never reached the NHL, since those are out of scope (this
// project tracks NHL players, not the full draft history of every prospect).
// For active players, sync-player-details already covers this via
// landing.draftDetails - this script mainly matters for a one-time backfill
// or to pick up a team mapping discrepancy.
import "dotenv/config";
import { prisma } from "@/lib/prisma";
import { runJob, sleep } from "./lib/run-job";
import { getDraftPicks } from "@/lib/nhl";

async function main() {
  const seasonArg = process.argv[2];
  if (!seasonArg) {
    console.error("Usage: tsx scripts/sync-draft.ts <startYear> [endYear]");
    process.exit(1);
  }
  const startYear = Number(seasonArg);
  const endYear = process.argv[3] ? Number(process.argv[3]) : startYear;

  await runJob("sync-draft", async () => {
    const teams = await prisma.team.findMany();
    const teamIdByAbbrev = new Map(teams.map((t) => [t.abbrev, t.id]));

    let matched = 0;

    for (let year = startYear; year <= endYear; year++) {
      const { picks } = await getDraftPicks(year);

      for (const pick of picks) {
        if (!pick.prospect?.id) continue;
        const draftTeamId = pick.teamAbbrev ? teamIdByAbbrev.get(pick.teamAbbrev) : undefined;

        const result = await prisma.player.updateMany({
          where: { nhlPlayerId: pick.prospect.id },
          data: {
            draftYear: pick.year,
            draftRound: pick.round,
            draftOverall: pick.overallPick,
            ...(draftTeamId ? { draftTeamId } : {}),
          },
        });
        matched += result.count;
      }

      await sleep(250);
    }

    return `matched draft info for ${matched} existing players across ${endYear - startYear + 1} draft year(s)`;
  });
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
