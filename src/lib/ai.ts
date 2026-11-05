import { generateText } from "ai";
import { formatSeason, secondsToToi } from "./format";

// The free-tier model (nvidia/nemotron-3.5-lightning-free) fabricated a
// stat it was never given in testing - not acceptable for a stats site, so
// this waits on AI Gateway credits before generating anything for real.
// ~$0.10/$0.50 per 1M tokens; this job runs in a nightly batch, not per
// page view, so cost stays well under the $10/mo cap on the API key.
export const AI_MODEL = "anthropic/claude-haiku-5.5";

// The site's analyst voice: Biznasty's brash, plugged-in energy crossed with
// Don Cherry's old-school bluntness and strong opinions - minus Cherry's
// baggage. The personality is garnish; the takes underneath have to be
// genuinely sound and grounded in the actual numbers given, not generic.
const PERSONA = `You write the fantasy hockey analysis for an NHL stats site. Your voice is a mashup of Biznasty (Paul Bissonnette) - brash, funny, plugged-in locker-room energy - and Don Cherry's old-school bluntness and willingness to have a strong opinion, without the outdated baggage. Be punchy, confident, and entertaining, but every claim has to be actually defensible from the stats you're given - no generic filler, no hedging, no disclaimers. Have a real take. 3-5 sentences.`;

export interface SkaterSummaryInput {
  kind: "skater";
  firstName: string;
  lastName: string;
  position: string;
  age: number | null;
  team: string | null;
  lineupSlot: string | null;
  seasons: {
    season: number;
    gamesPlayed: number | null;
    goals: number | null;
    assists: number | null;
    points: number | null;
    ppPoints: number | null;
    shots: number | null;
    hits: number | null;
    blockedShots: number | null;
    avgToiSeconds: number | null;
  }[];
}

export interface GoalieSummaryInput {
  kind: "goalie";
  firstName: string;
  lastName: string;
  position: string;
  age: number | null;
  team: string | null;
  lineupSlot: string | null;
  seasons: {
    season: number;
    gamesPlayed: number | null;
    wins: number | null;
    losses: number | null;
    otLosses: number | null;
    goalsAgainstAvg: number | null;
    savePct: number | null;
    shutouts: number | null;
  }[];
}

export type PlayerSummaryInput = SkaterSummaryInput | GoalieSummaryInput;

function formatSkaterStatLines(input: SkaterSummaryInput): string {
  return input.seasons
    .map(
      (s) =>
        `${formatSeason(s.season)}: ${s.gamesPlayed ?? "-"}GP, ${s.goals ?? "-"}G ${s.assists ?? "-"}A ${s.points ?? "-"}P, PPP ${s.ppPoints ?? "-"}, SOG ${s.shots ?? "-"}, HIT ${s.hits ?? "-"}, BLK ${s.blockedShots ?? "-"}, TOI/G ${secondsToToi(s.avgToiSeconds)}`
    )
    .join("\n");
}

function formatGoalieStatLines(input: GoalieSummaryInput): string {
  return input.seasons
    .map(
      (s) =>
        `${formatSeason(s.season)}: ${s.gamesPlayed ?? "-"}GP, ${s.wins ?? "-"}W-${s.losses ?? "-"}L-${s.otLosses ?? "-"}OTL, GAA ${s.goalsAgainstAvg?.toFixed(2) ?? "-"}, SV% ${s.savePct?.toFixed(3) ?? "-"}, SO ${s.shutouts ?? "-"}`
    )
    .join("\n");
}

export async function generatePlayerFantasySummary(input: PlayerSummaryInput): Promise<string> {
  const header = `${input.firstName} ${input.lastName}, ${input.position}, age ${input.age ?? "unknown"}, team: ${input.team ?? "free agent"}, lineup: ${input.lineupSlot ?? "not confirmed"}`;
  const stats = input.kind === "skater" ? formatSkaterStatLines(input) : formatGoalieStatLines(input);

  const { text } = await generateText({
    model: AI_MODEL,
    system: PERSONA,
    prompt: `Give this player's fantasy hockey outlook based only on the stats below (most recent season first). Don't invent stats or injuries you weren't told about.\n\n${header}\n\n${stats}`,
  });

  return text.trim();
}

export interface TradeSideSummary {
  label: string;
  players: { id: number; name: string; position: string; team: string | null; score: number }[];
  totalScore: number;
}

export async function generateTradeVerdict(
  sideA: TradeSideSummary,
  sideB: TradeSideSummary
): Promise<string> {
  const describe = (side: TradeSideSummary) =>
    `${side.label} (total fantasy score ${side.totalScore.toFixed(1)}):\n` +
    side.players.map((p) => `- ${p.name} (${p.position}, ${p.team ?? "FA"}): ${p.score.toFixed(1)} pts`).join("\n");

  const { text } = await generateText({
    model: AI_MODEL,
    system: PERSONA,
    prompt: `Judge this fantasy hockey trade. Scores are a points-league estimate (higher = more fantasy value) from real season stats - use them, don't ignore them, but also weigh things like age, role, and upside they don't capture. Say plainly who wins the trade and why, in 3-5 sentences.\n\n${describe(sideA)}\n\n${describe(sideB)}`,
  });

  return text.trim();
}
