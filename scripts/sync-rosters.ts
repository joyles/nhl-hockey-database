import "dotenv/config";
import { prisma } from "@/lib/prisma";
import { runJob, sleep } from "./lib/run-job";
import { TEAMS } from "./data/teams";
import { getTeamRoster, type RosterPlayer } from "@/lib/nhl";
import { generateSummaryForPlayer, buildLineupSlotMap } from "./lib/ai-summary";

function slugify(player: RosterPlayer) {
  const base = `${player.firstName.default}-${player.lastName.default}`
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return `${base}-${player.id}`;
}

async function main() {
  await runJob("sync-rosters", async () => {
    const teams = await prisma.team.findMany();
    const teamIdByAbbrev = new Map(teams.map((t) => [t.abbrev, t.id]));

    let playersSeen = 0;
    let transactionsCreated = 0;
    const tradedPlayerIds: number[] = [];

    for (const team of TEAMS) {
      const teamId = teamIdByAbbrev.get(team.abbrev);
      if (!teamId) {
        console.warn(`Skipping ${team.abbrev}: not seeded in Team table yet`);
        continue;
      }

      const roster = await getTeamRoster(team.abbrev);
      const players = [...roster.forwards, ...roster.defensemen, ...roster.goalies];

      for (const p of players) {
        playersSeen++;
        const existing = await prisma.player.findUnique({
          where: { nhlPlayerId: p.id },
          select: { id: true, currentTeamId: true },
        });

        const data = {
          firstName: p.firstName.default,
          lastName: p.lastName.default,
          position: p.positionCode ?? null,
          shoots: p.shootsCatches ?? null,
          sweaterNumber: p.sweaterNumber ?? null,
          heightIn: p.heightInInches ?? null,
          weightLb: p.weightInPounds ?? null,
          birthDate: p.birthDate ? new Date(p.birthDate) : null,
          birthCity: p.birthCity?.default ?? null,
          birthCountry: p.birthCountry ?? null,
          headshotUrl: p.headshot ?? null,
          currentTeamId: teamId,
          isActive: true,
        };

        if (!existing) {
          await prisma.player.create({
            data: { nhlPlayerId: p.id, slug: slugify(p), ...data },
          });
          // New to our DB (just entered the league, or first-ever run) -
          // not a trade, so no Transaction row.
          continue;
        }

        await prisma.player.update({ where: { id: existing.id }, data });

        if (existing.currentTeamId && existing.currentTeamId !== teamId) {
          await prisma.transaction.create({
            data: {
              playerId: existing.id,
              fromTeamId: existing.currentTeamId,
              toTeamId: teamId,
            },
          });
          transactionsCreated++;
          tradedPlayerIds.push(existing.id);
        }
      }

      // Be polite to an unauthenticated public endpoint.
      await sleep(250);
    }

    // Refresh the AI fantasy summary same-day for anyone actually traded,
    // rather than waiting for the nightly batch. A failure here shouldn't
    // fail the roster sync itself - the nightly job will catch it anyway.
    if (tradedPlayerIds.length > 0) {
      const lineupSlotMap = await buildLineupSlotMap();
      for (const playerId of tradedPlayerIds) {
        try {
          await generateSummaryForPlayer(playerId, lineupSlotMap);
        } catch (err) {
          console.error(`AI summary refresh failed for player ${playerId}:`, err);
        }
      }
    }

    return `checked ${playersSeen} roster slots across ${TEAMS.length} teams, logged ${transactionsCreated} team changes`;
  });
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
