// Thin client for the NHL's public (unofficial, unauthenticated) web API.
// Base URL and shapes per https://github.com/Zmalski/NHL-API-Reference.
// These are community-documented, not an NHL contract - stay defensive
// about missing/renamed fields rather than assuming the shape is stable.

const BASE_URL = "https://api-web.nhle.com/v1";

async function getJson<T>(path: string): Promise<T> {
  const res = await fetchWithRetry(`${BASE_URL}${path}`, path);
  return res.json() as Promise<T>;
}

export interface RosterPlayer {
  id: number;
  firstName: { default: string };
  lastName: { default: string };
  sweaterNumber?: number;
  positionCode?: string; // C, L, R, D, G
  shootsCatches?: string;
  heightInInches?: number;
  weightInPounds?: number;
  birthDate?: string;
  birthCity?: { default: string };
  birthCountry?: string;
  headshot?: string;
}

export interface RosterResponse {
  forwards: RosterPlayer[];
  defensemen: RosterPlayer[];
  goalies: RosterPlayer[];
}

export function getTeamRoster(abbrev: string): Promise<RosterResponse> {
  return getJson(`/roster/${abbrev}/current`);
}

export interface SeasonTotal {
  season: number;
  gameTypeId: number;
  leagueAbbrev?: string;
  teamName?: { default: string };
  gamesPlayed?: number;
  goals?: number;
  assists?: number;
  points?: number;
  plusMinus?: number;
  pim?: number;
  avgToi?: string; // "MM:SS"
  powerPlayGoals?: number;
  powerPlayPoints?: number;
  shorthandedGoals?: number;
  shorthandedPoints?: number;
  shots?: number;
  shootingPctg?: number;
  faceoffWinningPctg?: number;
  gameWinningGoals?: number;
}

export interface PlayerLandingResponse {
  playerId: number;
  isActive: boolean;
  firstName: { default: string };
  lastName: { default: string };
  position?: string;
  shootsCatches?: string;
  sweaterNumber?: number;
  currentTeamId?: number;
  currentTeamAbbrev?: string;
  birthDate?: string;
  birthCity?: { default: string };
  birthCountry?: string;
  heightInInches?: number;
  weightInPounds?: number;
  headshot?: string;
  draftDetails?: {
    year: number;
    teamAbbrev?: string;
    round: number;
    pickInRound: number;
    overallPick: number;
  };
  seasonTotals?: SeasonTotal[];
}

export function getPlayerLanding(playerId: number): Promise<PlayerLandingResponse> {
  return getJson(`/player/${playerId}/landing`);
}

export interface DraftPick {
  year: number;
  round: number;
  pickInRound: number;
  overallPick: number;
  teamAbbrev?: string;
  prospect?: {
    id?: number;
    firstName?: { default: string };
    lastName?: { default: string };
  };
}

export function getDraftPicks(season: number): Promise<{ picks: DraftPick[] }> {
  return getJson(`/draft/picks/${season}/all`);
}

// Game-by-game log (newest first), used to spot recent form - see
// sync-recent-form.ts. Skaters only: goals/assists/points is all we need,
// and it's a simpler, more intuitive "trending" signal than pulling in the
// peripheral categories (hits, blocks) that only live in the Stats REST API.
export interface SkaterGameLogEntry {
  gameId: number;
  gameDate: string;
  goals: number;
  assists: number;
  points: number;
}

export function getSkaterGameLog(
  playerId: number,
  season: number,
  gameTypeId: number
): Promise<{ gameLog: SkaterGameLogEntry[] }> {
  return getJson(`/player/${playerId}/game-log/${season}/${gameTypeId}`);
}

// The NHL's Stats REST API (api.nhle.com/stats/rest), separate from the Web
// API above. Used only for season totals the Web API doesn't expose: hits,
// blockedShots, giveaways, takeaways (skater/realtime) and raw goalie saves
// (goalie/summary) - see sync-fantasy-stats.ts.
const STATS_BASE_URL = "https://api.nhle.com/stats/rest/en";

interface StatsRestResponse<T> {
  data: T[];
  total: number;
}

// Both NHL API surfaces occasionally throw a transient error (e.g. a bare
// 400) on an otherwise-valid request - seen in practice, self-resolving on
// retry.
async function fetchWithRetry(url: string, path: string, maxAttempts = 3): Promise<Response> {
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    let res: Response;
    try {
      res = await fetch(url, {
        headers: { "User-Agent": "nhl-hockey-database (personal project)" },
      });
    } catch (err) {
      if (attempt === maxAttempts) throw err;
      await sleep(500 * 2 ** (attempt - 1));
      continue;
    }
    if (res.ok) return res;
    if (attempt === maxAttempts) {
      throw new Error(`NHL API ${path} -> ${res.status} ${res.statusText}`);
    }
    await sleep(500 * 2 ** (attempt - 1));
  }
  throw new Error(`NHL API ${path} -> exhausted retries`);
}

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function getAllPages<T>(path: string, cayenneExp: string): Promise<T[]> {
  const pageSize = 100;
  const results: T[] = [];
  let start = 0;

  while (true) {
    const url = `${STATS_BASE_URL}${path}?limit=${pageSize}&start=${start}&cayenneExp=${encodeURIComponent(cayenneExp)}`;
    const res = await fetchWithRetry(url, path);
    const page = (await res.json()) as StatsRestResponse<T>;
    results.push(...page.data);
    start += pageSize;
    if (start >= page.total || page.data.length === 0) break;
  }

  return results;
}

export interface SkaterRealtimeStat {
  playerId: number;
  hits: number;
  blockedShots: number;
  giveaways: number;
  takeaways: number;
}

export function getSkaterRealtimeStats(season: number, gameTypeId: number) {
  return getAllPages<SkaterRealtimeStat>(
    "/skater/realtime",
    `seasonId=${season} and gameTypeId=${gameTypeId}`
  );
}

export interface GoalieSummaryStat {
  playerId: number;
  gamesPlayed: number;
  gamesStarted: number;
  wins: number;
  losses: number;
  otLosses: number | null;
  goalsAgainst: number;
  goalsAgainstAverage: number;
  savePct: number;
  saves: number;
  shutouts: number;
}

export function getGoalieSummaryStats(season: number, gameTypeId: number) {
  return getAllPages<GoalieSummaryStat>(
    "/goalie/summary",
    `seasonId=${season} and gameTypeId=${gameTypeId}`
  );
}

// "MM:SS" -> total seconds. Returns null for missing/unparseable input.
export function toiToSeconds(toi?: string | null): number | null {
  if (!toi) return null;
  const parts = toi.split(":");
  if (parts.length !== 2) return null;
  const [minutes, seconds] = parts.map(Number);
  if (Number.isNaN(minutes) || Number.isNaN(seconds)) return null;
  return minutes * 60 + seconds;
}
