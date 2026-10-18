import "dotenv/config";
import { prisma } from "@/lib/prisma";
import { runJob, sleep } from "./lib/run-job";
import { TEAMS, dailyFaceoffSlug } from "./data/teams";
import { parseLineCombinations, normalizeName } from "./lib/dailyfaceoff-scraper";

async function main() {
  await runJob("sync-lines", async () => {
    const teams = await prisma.team.findMany();
    const teamIdByAbbrev = new Map(teams.map((t) => [t.abbrev, t.id]));

    let assignmentsWritten = 0;
    let unmatched = 0;

    for (const team of TEAMS) {
      const teamId = teamIdByAbbrev.get(team.abbrev);
      if (!teamId) continue;

      const slug = dailyFaceoffSlug(team);
      const url = `https://www.dailyfaceoff.com/teams/${slug}/line-combinations`;
      const res = await fetch(url, {
        headers: { "User-Agent": "Mozilla/5.0 (compatible; nhl-hockey-database/1.0)" },
      });
      if (!res.ok) {
        console.warn(`${team.abbrev}: fetch ${url} -> ${res.status}`);
        await sleep(500);
        continue;
      }
      const html = await res.text();
      const assignments = parseLineCombinations(html);

      const roster = await prisma.player.findMany({
        where: { currentTeamId: teamId },
        select: { id: true, firstName: true, lastName: true },
      });
      const byName = new Map(
        roster.map((p) => [normalizeName(`${p.firstName} ${p.lastName}`), p.id])
      );

      const scrapedAt = new Date();
      for (const a of assignments) {
        const playerId = byName.get(normalizeName(a.playerName));
        if (!playerId) {
          unmatched++;
          console.warn(`${team.abbrev}: couldn't match "${a.playerName}" to a roster player`);
          continue;
        }
        await prisma.lineAssignment.create({
          data: { teamId, playerId, unitType: a.unitType, scrapedAt },
        });
        assignmentsWritten++;
      }

      await sleep(500);
    }

    return `wrote ${assignmentsWritten} line assignments across ${TEAMS.length} teams, ${unmatched} names unmatched`;
  });
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
