import "dotenv/config";
import { prisma } from "@/lib/prisma";
import { runJob, sleep } from "./lib/run-job";
import { getPlayerLanding, toiToSeconds } from "@/lib/nhl";

async function main() {
  await runJob("sync-player-details", async () => {
    const players = await prisma.player.findMany({
      select: { id: true, nhlPlayerId: true, currentTeamId: true },
    });
    const teams = await prisma.team.findMany();
    const teamIdByAbbrev = new Map(teams.map((t) => [t.abbrev, t.id]));
    const teamIdByName = new Map(teams.map((t) => [t.name.toLowerCase(), t.id]));

    let updated = 0;
    let failed = 0;

    for (const player of players) {
      try {
        const landing = await getPlayerLanding(player.nhlPlayerId);

        const draftTeamId = landing.draftDetails?.teamAbbrev
          ? teamIdByAbbrev.get(landing.draftDetails.teamAbbrev) ?? null
          : null;
        const currentTeamId = landing.currentTeamAbbrev
          ? teamIdByAbbrev.get(landing.currentTeamAbbrev) ?? null
          : null;

        await prisma.player.update({
          where: { id: player.id },
          data: {
            isActive: landing.isActive ?? true,
            position: landing.position ?? undefined,
            shoots: landing.shootsCatches ?? undefined,
            sweaterNumber: landing.sweaterNumber ?? undefined,
            heightIn: landing.heightInInches ?? undefined,
            weightLb: landing.weightInPounds ?? undefined,
            birthDate: landing.birthDate ? new Date(landing.birthDate) : undefined,
            birthCity: landing.birthCity?.default ?? undefined,
            birthCountry: landing.birthCountry ?? undefined,
            headshotUrl: landing.headshot ?? undefined,
            ...(currentTeamId ? { currentTeamId } : {}),
            draftYear: landing.draftDetails?.year ?? undefined,
            draftRound: landing.draftDetails?.round ?? undefined,
            draftOverall: landing.draftDetails?.overallPick ?? undefined,
            ...(draftTeamId ? { draftTeamId } : {}),
          },
        });

        // Backfill the numeric team id the roster endpoint doesn't expose.
        if (landing.currentTeamAbbrev && landing.currentTeamId) {
          await prisma.team.updateMany({
            where: { abbrev: landing.currentTeamAbbrev, nhlTeamId: null },
            data: { nhlTeamId: landing.currentTeamId },
          });
        }

        // sync-rosters polls every 30 minutes and is the usual place a trade
        // gets logged, but a player who drops off every team's active roster
        // for a stretch (paperwork, IR, taxi squad) is invisible to it. This
        // nightly full-detail sync reaches everyone by player id regardless,
        // so it's the backstop: catch any team change it still finds.
        if (currentTeamId && player.currentTeamId && player.currentTeamId !== currentTeamId) {
          await prisma.transaction.create({
            data: {
              playerId: player.id,
              fromTeamId: player.currentTeamId,
              toTeamId: currentTeamId,
            },
          });
        }

        for (const season of landing.seasonTotals ?? []) {
          if (season.leagueAbbrev !== "NHL") continue;
          const teamName =
            (season as unknown as { teamName?: { default?: string } }).teamName?.default ??
            "Unknown";
          const teamId = teamIdByName.get(teamName.toLowerCase()) ?? null;

          await prisma.playerSeasonStat.upsert({
            where: {
              playerId_season_gameTypeId_teamName: {
                playerId: player.id,
                season: season.season,
                gameTypeId: season.gameTypeId,
                teamName,
              },
            },
            update: {
              teamId,
              gamesPlayed: season.gamesPlayed ?? null,
              goals: season.goals ?? null,
              assists: season.assists ?? null,
              points: season.points ?? null,
              plusMinus: season.plusMinus ?? null,
              pim: season.pim ?? null,
              avgToiSeconds: toiToSeconds(season.avgToi),
              ppGoals: season.powerPlayGoals ?? null,
              ppPoints: season.powerPlayPoints ?? null,
              shGoals: season.shorthandedGoals ?? null,
              shPoints: season.shorthandedPoints ?? null,
              shots: season.shots ?? null,
              shootingPct: season.shootingPctg ?? null,
              faceoffPct: season.faceoffWinningPctg ?? null,
              gameWinningGoals: season.gameWinningGoals ?? null,
            },
            create: {
              playerId: player.id,
              season: season.season,
              gameTypeId: season.gameTypeId,
              teamName,
              teamId,
              gamesPlayed: season.gamesPlayed ?? null,
              goals: season.goals ?? null,
              assists: season.assists ?? null,
              points: season.points ?? null,
              plusMinus: season.plusMinus ?? null,
              pim: season.pim ?? null,
              avgToiSeconds: toiToSeconds(season.avgToi),
              ppGoals: season.powerPlayGoals ?? null,
              ppPoints: season.powerPlayPoints ?? null,
              shGoals: season.shorthandedGoals ?? null,
              shPoints: season.shorthandedPoints ?? null,
              shots: season.shots ?? null,
              shootingPct: season.shootingPctg ?? null,
              faceoffPct: season.faceoffWinningPctg ?? null,
              gameWinningGoals: season.gameWinningGoals ?? null,
            },
          });
        }

        updated++;
      } catch (err) {
        failed++;
        console.error(`player ${player.nhlPlayerId} failed:`, err);
      }

      await sleep(150);
    }

    return `updated ${updated} players, ${failed} failed`;
  });
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
