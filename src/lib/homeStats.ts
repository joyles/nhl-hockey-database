import { prisma } from "@/lib/prisma";
import { calculateSkaterFantasyScore, calculateGoalieFantasyScore } from "@/lib/fantasyScore";

const STAT_FIELDS = {
  gamesPlayed: true,
  goals: true,
  assists: true,
  points: true,
  ppPoints: true,
  shPoints: true,
  shots: true,
  hits: true,
  blockedShots: true,
  wins: true,
  otLosses: true,
  shutouts: true,
  saves: true,
  goalsAgainst: true,
} as const;

type StatRow = {
  gamesPlayed: number | null;
  goals: number | null;
  assists: number | null;
  points: number | null;
  ppPoints: number | null;
  shPoints: number | null;
  shots: number | null;
  hits: number | null;
  blockedShots: number | null;
  wins: number | null;
  otLosses: number | null;
  shutouts: number | null;
  saves: number | null;
  goalsAgainst: number | null;
};

const ZERO: StatRow = {
  gamesPlayed: 0,
  goals: 0,
  assists: 0,
  points: 0,
  ppPoints: 0,
  shPoints: 0,
  shots: 0,
  hits: 0,
  blockedShots: 0,
  wins: 0,
  otLosses: 0,
  shutouts: 0,
  saves: 0,
  goalsAgainst: 0,
};

function sumRows(rows: StatRow[]): StatRow {
  return rows.reduce(
    (sum, r) => ({
      gamesPlayed: (sum.gamesPlayed ?? 0) + (r.gamesPlayed ?? 0),
      goals: (sum.goals ?? 0) + (r.goals ?? 0),
      assists: (sum.assists ?? 0) + (r.assists ?? 0),
      points: (sum.points ?? 0) + (r.points ?? 0),
      ppPoints: (sum.ppPoints ?? 0) + (r.ppPoints ?? 0),
      shPoints: (sum.shPoints ?? 0) + (r.shPoints ?? 0),
      shots: (sum.shots ?? 0) + (r.shots ?? 0),
      hits: (sum.hits ?? 0) + (r.hits ?? 0),
      blockedShots: (sum.blockedShots ?? 0) + (r.blockedShots ?? 0),
      wins: (sum.wins ?? 0) + (r.wins ?? 0),
      otLosses: (sum.otLosses ?? 0) + (r.otLosses ?? 0),
      shutouts: (sum.shutouts ?? 0) + (r.shutouts ?? 0),
      saves: (sum.saves ?? 0) + (r.saves ?? 0),
      goalsAgainst: (sum.goalsAgainst ?? 0) + (r.goalsAgainst ?? 0),
    }),
    { ...ZERO }
  );
}

function fantasyScore(isGoalie: boolean, row: StatRow): number {
  return isGoalie ? calculateGoalieFantasyScore(row) : calculateSkaterFantasyScore(row);
}

export interface HomePlayerStat {
  id: number;
  slug: string;
  firstName: string;
  lastName: string;
  position: string | null;
  team: { abbrev: string; logoUrl: string | null } | null;
  gamesPlayed: number;
  points: number;
  score: number;
}

export interface HotPick extends HomePlayerStat {
  currentPace: number;
  priorPace: number;
  paceDelta: number;
}

export async function getHomeStats(): Promise<{ hotPicks: HotPick[]; topPerformers: HomePlayerStat[] }> {
  const seasons = await prisma.playerSeasonStat.findMany({
    where: { gameTypeId: 2 },
    distinct: ["season"],
    orderBy: { season: "desc" },
    select: { season: true },
    take: 2,
  });
  const currentSeason = seasons[0]?.season;
  const priorSeason = seasons[1]?.season;

  if (!currentSeason) return { hotPicks: [], topPerformers: [] };

  const players = await prisma.player.findMany({
    where: { isActive: true, seasonStats: { some: { season: currentSeason, gameTypeId: 2 } } },
    select: {
      id: true,
      slug: true,
      firstName: true,
      lastName: true,
      position: true,
      currentTeam: { select: { abbrev: true, logoUrl: true } },
      seasonStats: {
        where: {
          gameTypeId: 2,
          season: priorSeason ? { in: [currentSeason, priorSeason] } : currentSeason,
        },
        select: { season: true, ...STAT_FIELDS },
      },
    },
  });

  const topPerformers: HomePlayerStat[] = [];
  const hotPicks: HotPick[] = [];

  for (const p of players) {
    const isGoalie = p.position === "G";
    const currentRows = p.seasonStats.filter((s) => s.season === currentSeason);
    const currentAgg = sumRows(currentRows);
    const currentScore = fantasyScore(isGoalie, currentAgg);

    topPerformers.push({
      id: p.id,
      slug: p.slug,
      firstName: p.firstName,
      lastName: p.lastName,
      position: p.position,
      team: p.currentTeam,
      gamesPlayed: currentAgg.gamesPlayed ?? 0,
      points: currentAgg.points ?? 0,
      score: currentScore,
    });

    if (!priorSeason) continue;
    const priorRows = p.seasonStats.filter((s) => s.season === priorSeason);
    const priorAgg = sumRows(priorRows);
    const currentGp = currentAgg.gamesPlayed ?? 0;
    const priorGp = priorAgg.gamesPlayed ?? 0;
    // Require a meaningful sample on both sides so a handful of hot games
    // (or a barely-played prior season) doesn't produce a noisy spike.
    if (currentGp < 10 || priorGp < 20) continue;

    const priorScore = fantasyScore(isGoalie, priorAgg);
    const currentPace = currentScore / currentGp;
    const priorPace = priorScore / priorGp;

    hotPicks.push({
      id: p.id,
      slug: p.slug,
      firstName: p.firstName,
      lastName: p.lastName,
      position: p.position,
      team: p.currentTeam,
      gamesPlayed: currentGp,
      points: currentAgg.points ?? 0,
      score: currentScore,
      currentPace,
      priorPace,
      paceDelta: currentPace - priorPace,
    });
  }

  topPerformers.sort((a, b) => b.score - a.score);

  // Goalie fantasy scores run on a much larger scale than skaters' (heavily
  // weighted by raw save counts), so ranking pace delta globally just
  // surfaces goalies every time. Pick from each pool separately instead.
  const isGoaliePick = (p: HotPick) => p.position === "G";
  const hotSkaters = hotPicks.filter((p) => !isGoaliePick(p)).sort((a, b) => b.paceDelta - a.paceDelta);
  const hotGoalies = hotPicks.filter(isGoaliePick).sort((a, b) => b.paceDelta - a.paceDelta);
  const blendedHotPicks = [...hotSkaters.slice(0, 3), ...hotGoalies.slice(0, 2)].sort(
    (a, b) => b.paceDelta - a.paceDelta
  );

  return {
    hotPicks: blendedHotPicks,
    topPerformers: topPerformers.slice(0, 10),
  };
}

export interface TrendingPlayer {
  id: number;
  slug: string;
  firstName: string;
  lastName: string;
  position: string | null;
  team: { abbrev: string; logoUrl: string | null } | null;
  last10GamesPlayed: number;
  last10Ppg: number;
  seasonPpg: number;
  formDelta: number;
}

// Skaters whose points-per-game over their last 10 games is running well
// ahead of their season-long rate - cached nightly by sync-recent-form.ts,
// so this is a cheap indexed read, no live API calls.
export async function getTrendingUp(limit = 5): Promise<TrendingPlayer[]> {
  const rows = await prisma.playerRecentForm.findMany({
    where: { last10GamesPlayed: { gte: 5 }, seasonGamesPlayed: { gte: 10 }, formDelta: { gt: 0 } },
    orderBy: { formDelta: "desc" },
    take: limit,
    select: {
      last10GamesPlayed: true,
      last10Ppg: true,
      seasonPpg: true,
      formDelta: true,
      player: {
        select: {
          id: true,
          slug: true,
          firstName: true,
          lastName: true,
          position: true,
          currentTeam: { select: { abbrev: true, logoUrl: true } },
        },
      },
    },
  });

  return rows.map((r) => ({
    id: r.player.id,
    slug: r.player.slug,
    firstName: r.player.firstName,
    lastName: r.player.lastName,
    position: r.player.position,
    team: r.player.currentTeam,
    last10GamesPlayed: r.last10GamesPlayed,
    last10Ppg: r.last10Ppg,
    seasonPpg: r.seasonPpg,
    formDelta: r.formDelta,
  }));
}
