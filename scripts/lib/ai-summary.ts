// Shared logic for generating a single player's cached AI fantasy summary.
// No top-level execution here on purpose - this gets imported both by the
// nightly batch script (sync-ai-summaries.ts) and inline from sync-rosters.ts
// right after a trade, and importing a module must never have side effects.
import { prisma } from "@/lib/prisma";
import { generatePlayerFantasySummary, AI_MODEL, type PlayerSummaryInput } from "@/lib/ai";
import { calculateAge } from "@/lib/format";

export async function buildLineupSlotMap(): Promise<Map<number, string>> {
  const teams = await prisma.team.findMany({ select: { id: true } });
  const map = new Map<number, string>();

  for (const team of teams) {
    const latest = await prisma.lineAssignment.findFirst({
      where: { teamId: team.id },
      orderBy: { scrapedAt: "desc" },
      select: { scrapedAt: true },
    });
    if (!latest) continue;

    const assignments = await prisma.lineAssignment.findMany({
      where: { teamId: team.id, scrapedAt: latest.scrapedAt },
      select: { playerId: true, unitType: true },
    });
    for (const a of assignments) {
      const existing = map.get(a.playerId);
      map.set(a.playerId, existing ? `${existing}, ${a.unitType}` : a.unitType);
    }
  }

  return map;
}

export async function generateSummaryForPlayer(
  playerId: number,
  lineupSlotMap: Map<number, string>
): Promise<void> {
  const player = await prisma.player.findUniqueOrThrow({
    where: { id: playerId },
    include: {
      currentTeam: true,
      seasonStats: {
        where: { gameTypeId: 2 },
        orderBy: { season: "desc" },
        take: 2,
      },
    },
  });

  const isGoalie = player.position === "G";
  const base = {
    firstName: player.firstName,
    lastName: player.lastName,
    position: player.position ?? "?",
    age: calculateAge(player.birthDate),
    team: player.currentTeam?.abbrev ?? null,
    lineupSlot: lineupSlotMap.get(player.id) ?? null,
  };

  const input: PlayerSummaryInput = isGoalie
    ? {
        ...base,
        kind: "goalie",
        seasons: player.seasonStats.map((s) => ({
          season: s.season,
          gamesPlayed: s.gamesPlayed,
          wins: s.wins,
          losses: s.losses,
          otLosses: s.otLosses,
          goalsAgainstAvg: s.goalsAgainstAvg,
          savePct: s.savePct,
          shutouts: s.shutouts,
        })),
      }
    : {
        ...base,
        kind: "skater",
        seasons: player.seasonStats.map((s) => ({
          season: s.season,
          gamesPlayed: s.gamesPlayed,
          goals: s.goals,
          assists: s.assists,
          points: s.points,
          ppPoints: s.ppPoints,
          shots: s.shots,
          hits: s.hits,
          blockedShots: s.blockedShots,
          avgToiSeconds: s.avgToiSeconds,
        })),
      };

  const content = await generatePlayerFantasySummary(input);

  await prisma.playerAiSummary.upsert({
    where: { playerId: player.id },
    update: { content, model: AI_MODEL, generatedAt: new Date() },
    create: { playerId: player.id, content, model: AI_MODEL },
  });
}
