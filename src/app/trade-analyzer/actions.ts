"use server";

import { prisma } from "@/lib/prisma";
import { calculateSkaterFantasyScore, calculateGoalieFantasyScore } from "@/lib/fantasyScore";
import { generateTradeVerdict, type TradeSideSummary } from "@/lib/ai";

async function scorePlayer(playerId: number) {
  const player = await prisma.player.findUniqueOrThrow({
    where: { id: playerId },
    include: {
      currentTeam: true,
      seasonStats: {
        where: { gameTypeId: 2 },
        orderBy: { season: "desc" },
        take: 1,
      },
    },
  });

  const latest = player.seasonStats[0];
  const isGoalie = player.position === "G";
  const score = !latest
    ? 0
    : isGoalie
      ? calculateGoalieFantasyScore(latest)
      : calculateSkaterFantasyScore(latest);

  return {
    id: player.id,
    name: `${player.firstName} ${player.lastName}`,
    position: player.position ?? "?",
    team: player.currentTeam?.abbrev ?? null,
    score,
  };
}

export async function getPlayerScore(playerId: number) {
  return scorePlayer(playerId);
}

export async function analyzeTrade(sideAIds: number[], sideBIds: number[]) {
  if (sideAIds.length === 0 || sideBIds.length === 0) {
    throw new Error("Both sides need at least one player");
  }

  const [sideAPlayers, sideBPlayers] = await Promise.all([
    Promise.all(sideAIds.map(scorePlayer)),
    Promise.all(sideBIds.map(scorePlayer)),
  ]);

  const sideA: TradeSideSummary = {
    label: "Giving",
    players: sideAPlayers,
    totalScore: sideAPlayers.reduce((sum, p) => sum + p.score, 0),
  };
  const sideB: TradeSideSummary = {
    label: "Getting",
    players: sideBPlayers,
    totalScore: sideBPlayers.reduce((sum, p) => sum + p.score, 0),
  };

  const verdict = await generateTradeVerdict(sideA, sideB);

  return { sideA, sideB, verdict };
}
