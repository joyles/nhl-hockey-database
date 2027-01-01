"use client";

import { useState } from "react";
import { secondsToToi, formatSeason, formatGameType } from "@/lib/format";
import {
  calculateSkaterFantasyScore,
  calculateGoalieFantasyScore,
  calculateYahooSkaterFantasyScore,
  calculateYahooGoalieFantasyScore,
} from "@/lib/fantasyScore";

type SeasonStat = {
  id: number;
  season: number;
  gameTypeId: number;
  teamName: string;
  team: { abbrev: string } | null;
  gamesPlayed: number | null;
  goals: number | null;
  assists: number | null;
  points: number | null;
  plusMinus: number | null;
  pim: number | null;
  avgToiSeconds: number | null;
  ppPoints: number | null;
  shPoints: number | null;
  shots: number | null;
  hits: number | null;
  blockedShots: number | null;
  gamesStarted: number | null;
  wins: number | null;
  losses: number | null;
  otLosses: number | null;
  goalsAgainst: number | null;
  goalsAgainstAvg: number | null;
  savePct: number | null;
  saves: number | null;
  shutouts: number | null;
};

const VIEWS = ["Standard", "Yahoo", "ESPN"] as const;
type View = (typeof VIEWS)[number];

const dash = (v: number | null | undefined) => (v == null ? "-" : v);
const pct = (v: number | null | undefined) => (v == null ? "-" : v.toFixed(3));
const avg = (v: number | null | undefined) => (v == null ? "-" : v.toFixed(2));
const pts = (n: number) => n.toFixed(1);
const fantasyPpg = (score: number, gamesPlayed: number | null) =>
  gamesPlayed ? (score / gamesPlayed).toFixed(2) : "-";

interface Column {
  header: string;
  render: (s: SeasonStat) => React.ReactNode;
}

// Yahoo's default head-to-head categories: skaters G/A/+-/PPP/SOG/HIT, goalies W/GAA/SV%/SO.
// ESPN's default points-league categories: skaters G/A/PPP/SHP/SOG/HIT/BLK, goalies W/OTL/SO/SV/GA.
const SKATER_COLUMNS: Record<View, Column[]> = {
  Standard: [
    { header: "PPG", render: (s) => fantasyPpg(calculateSkaterFantasyScore(s), s.gamesPlayed) },
    { header: "Pts", render: (s) => pts(calculateSkaterFantasyScore(s)) },
    { header: "GP", render: (s) => dash(s.gamesPlayed) },
    { header: "G", render: (s) => dash(s.goals) },
    { header: "A", render: (s) => dash(s.assists) },
    { header: "P", render: (s) => dash(s.points) },
    { header: "+/-", render: (s) => dash(s.plusMinus) },
    { header: "PIM", render: (s) => dash(s.pim) },
    { header: "TOI/G", render: (s) => secondsToToi(s.avgToiSeconds) },
  ],
  Yahoo: [
    { header: "PPG", render: (s) => fantasyPpg(calculateYahooSkaterFantasyScore(s), s.gamesPlayed) },
    { header: "Pts", render: (s) => pts(calculateYahooSkaterFantasyScore(s)) },
    { header: "G", render: (s) => dash(s.goals) },
    { header: "A", render: (s) => dash(s.assists) },
    { header: "+/-", render: (s) => dash(s.plusMinus) },
    { header: "PPP", render: (s) => dash(s.ppPoints) },
    { header: "SOG", render: (s) => dash(s.shots) },
    { header: "HIT", render: (s) => dash(s.hits) },
  ],
  ESPN: [
    { header: "PPG", render: (s) => fantasyPpg(calculateSkaterFantasyScore(s), s.gamesPlayed) },
    { header: "Pts", render: (s) => pts(calculateSkaterFantasyScore(s)) },
    { header: "G", render: (s) => dash(s.goals) },
    { header: "A", render: (s) => dash(s.assists) },
    { header: "PPP", render: (s) => dash(s.ppPoints) },
    { header: "SHP", render: (s) => dash(s.shPoints) },
    { header: "SOG", render: (s) => dash(s.shots) },
    { header: "HIT", render: (s) => dash(s.hits) },
    { header: "BLK", render: (s) => dash(s.blockedShots) },
  ],
};

const GOALIE_COLUMNS: Record<View, Column[]> = {
  Standard: [
    { header: "PPG", render: (s) => fantasyPpg(calculateGoalieFantasyScore(s), s.gamesPlayed) },
    { header: "Pts", render: (s) => pts(calculateGoalieFantasyScore(s)) },
    { header: "GP", render: (s) => dash(s.gamesPlayed) },
    { header: "W", render: (s) => dash(s.wins) },
    { header: "L", render: (s) => dash(s.losses) },
    { header: "OTL", render: (s) => dash(s.otLosses) },
    { header: "GAA", render: (s) => avg(s.goalsAgainstAvg) },
    { header: "SV%", render: (s) => pct(s.savePct) },
    { header: "SO", render: (s) => dash(s.shutouts) },
  ],
  Yahoo: [
    { header: "PPG", render: (s) => fantasyPpg(calculateYahooGoalieFantasyScore(s), s.gamesPlayed) },
    { header: "Pts", render: (s) => pts(calculateYahooGoalieFantasyScore(s)) },
    { header: "W", render: (s) => dash(s.wins) },
    { header: "GAA", render: (s) => avg(s.goalsAgainstAvg) },
    { header: "SV%", render: (s) => pct(s.savePct) },
    { header: "SO", render: (s) => dash(s.shutouts) },
  ],
  ESPN: [
    { header: "PPG", render: (s) => fantasyPpg(calculateGoalieFantasyScore(s), s.gamesPlayed) },
    { header: "Pts", render: (s) => pts(calculateGoalieFantasyScore(s)) },
    { header: "W", render: (s) => dash(s.wins) },
    { header: "OTL", render: (s) => dash(s.otLosses) },
    { header: "SO", render: (s) => dash(s.shutouts) },
    { header: "SV", render: (s) => dash(s.saves) },
    { header: "GA", render: (s) => dash(s.goalsAgainst) },
  ],
};

const VISIBLE_SEASONS = 4;

export function SeasonStatsTable({
  seasonStats,
  isGoalie,
}: {
  seasonStats: SeasonStat[];
  isGoalie: boolean;
}) {
  const [view, setView] = useState<View>("Standard");
  const [expanded, setExpanded] = useState(false);
  const columns = (isGoalie ? GOALIE_COLUMNS : SKATER_COLUMNS)[view];

  const seasons = [...new Set(seasonStats.map((s) => s.season))];
  const visibleSeasons = new Set(seasons.slice(0, VISIBLE_SEASONS));
  const rows = expanded
    ? seasonStats
    : seasonStats.filter((s) => visibleSeasons.has(s.season) && s.gameTypeId !== 3);
  const hasMore = seasonStats.length > rows.length;

  return (
    <section>
      <div className="mb-2 flex items-center justify-between">
        <h2 className="text-lg font-semibold">Season by season</h2>
        <div className="flex gap-1 text-xs">
          {VIEWS.map((v) => (
            <button
              key={v}
              onClick={() => setView(v)}
              className={`rounded px-2 py-1 font-medium ${
                v === view ? "bg-blue-600 text-white" : "bg-neutral-800 text-neutral-300 hover:bg-neutral-700"
              }`}
            >
              {v}
            </button>
          ))}
        </div>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="text-neutral-400">
            <tr>
              <th className="py-2 pr-4">Season</th>
              <th className="pr-4">Type</th>
              <th className="pr-4">Team</th>
              {columns.map((c, i) => (
                <th key={c.header} className={i < columns.length - 1 ? "pr-4" : undefined}>
                  {c.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-800">
            {rows.map((s) => (
              <tr key={s.id}>
                <td className="whitespace-nowrap py-2 pr-4">{formatSeason(s.season)}</td>
                <td className="whitespace-nowrap pr-4">{formatGameType(s.gameTypeId)}</td>
                <td className="whitespace-nowrap pr-4">{s.team?.abbrev ?? s.teamName}</td>
                {columns.map((c, i) => (
                  <td key={c.header} className={i < columns.length - 1 ? "pr-4" : undefined}>
                    {c.render(s)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {hasMore && (
        <button
          onClick={() => setExpanded((e) => !e)}
          className="mt-2 text-xs font-medium text-blue-400 hover:text-blue-300"
        >
          {expanded ? "Show fewer seasons" : "Show full history"}
        </button>
      )}
      {seasonStats.length === 0 && <p className="text-neutral-400">No season stats yet.</p>}
    </section>
  );
}
