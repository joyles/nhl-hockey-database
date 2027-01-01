// A single comparable "fantasy value" number per player, for the trade
// analyzer. Uses the same ESPN points-league weights already used for the
// Standard/Yahoo/ESPN toggle on player pages (see SeasonStatsTable.tsx).
export interface SkaterScoreInput {
  goals: number | null;
  assists: number | null;
  ppPoints: number | null;
  shPoints: number | null;
  shots: number | null;
  hits: number | null;
  blockedShots: number | null;
}

export interface GoalieScoreInput {
  wins: number | null;
  otLosses: number | null;
  shutouts: number | null;
  saves: number | null;
  goalsAgainst: number | null;
}

export function calculateSkaterFantasyScore(s: SkaterScoreInput): number {
  return (
    (s.goals ?? 0) * 2 +
    (s.assists ?? 0) * 1 +
    (s.ppPoints ?? 0) * 0.5 +
    (s.shPoints ?? 0) * 0.5 +
    (s.shots ?? 0) * 0.1 +
    (s.hits ?? 0) * 0.1 +
    (s.blockedShots ?? 0) * 0.5
  );
}

export function calculateGoalieFantasyScore(s: GoalieScoreInput): number {
  return (
    (s.wins ?? 0) * 4 +
    (s.otLosses ?? 0) * 1 +
    (s.shutouts ?? 0) * 3 +
    (s.saves ?? 0) * 0.2 +
    (s.goalsAgainst ?? 0) * -2
  );
}

// Yahoo's default "Season Points" league scoring, read off Yahoo's own
// express settings page (hockey.fantasysports.yahoo.com/hockey/express_settings?type=point).
// Notably doesn't score hits, blocked shots, or overtime losses.
export interface YahooSkaterScoreInput {
  goals: number | null;
  assists: number | null;
  plusMinus: number | null;
  pim: number | null;
  ppPoints: number | null;
  shots: number | null;
}

export interface YahooGoalieScoreInput {
  wins: number | null;
  saves: number | null;
  goalsAgainst: number | null;
  shutouts: number | null;
}

export function calculateYahooSkaterFantasyScore(s: YahooSkaterScoreInput): number {
  return (
    (s.goals ?? 0) * 3 +
    (s.assists ?? 0) * 2 +
    (s.plusMinus ?? 0) * 1 +
    (s.pim ?? 0) * 0.5 +
    (s.ppPoints ?? 0) * 1 +
    (s.shots ?? 0) * 0.4
  );
}

export function calculateYahooGoalieFantasyScore(s: YahooGoalieScoreInput): number {
  return (
    (s.wins ?? 0) * 4 +
    (s.goalsAgainst ?? 0) * -1 +
    (s.saves ?? 0) * 0.2 +
    (s.shutouts ?? 0) * 2
  );
}
