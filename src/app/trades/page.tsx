import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { TeamBadge } from "@/components/TeamBadge";
import {
  calculateSkaterFantasyScore,
  calculateGoalieFantasyScore,
  calculateYahooSkaterFantasyScore,
  calculateYahooGoalieFantasyScore,
} from "@/lib/fantasyScore";

export const revalidate = 60;

export default async function TradesPage({
  searchParams,
}: {
  searchParams: Promise<{ team?: string }>;
}) {
  const { team } = await searchParams;

  const teams = await prisma.team.findMany({ orderBy: { abbrev: "asc" } });

  const latestSeason = await prisma.playerSeasonStat.findFirst({
    where: { gameTypeId: 2 },
    orderBy: { season: "desc" },
    select: { season: true },
  });

  const rawTransactions = await prisma.transaction.findMany({
    where: team
      ? {
          OR: [{ fromTeam: { abbrev: team } }, { toTeam: { abbrev: team } }],
        }
      : {},
    orderBy: { detectedAt: "desc" },
    take: 150,
    include: {
      player: {
        include: {
          seasonStats: latestSeason
            ? {
                where: { season: latestSeason.season, gameTypeId: 2 },
                select: {
                  gamesPlayed: true,
                  goals: true,
                  assists: true,
                  plusMinus: true,
                  pim: true,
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
                },
              }
            : false,
        },
      },
      fromTeam: true,
      toTeam: true,
    },
  });

  const transactions = rawTransactions.map((t) => {
    const isGoalie = t.player.position === "G";
    const sum = (key: "gamesPlayed" | "goals" | "assists" | "plusMinus" | "pim" | "ppPoints" | "shPoints" | "shots" | "hits" | "blockedShots" | "wins" | "otLosses" | "shutouts" | "saves" | "goalsAgainst") =>
      t.player.seasonStats?.reduce((total, s) => total + (s[key] ?? 0), 0) ?? 0;
    const gamesPlayed = sum("gamesPlayed");
    const espnScore = isGoalie
      ? calculateGoalieFantasyScore({
          wins: sum("wins"),
          otLosses: sum("otLosses"),
          shutouts: sum("shutouts"),
          saves: sum("saves"),
          goalsAgainst: sum("goalsAgainst"),
        })
      : calculateSkaterFantasyScore({
          goals: sum("goals"),
          assists: sum("assists"),
          ppPoints: sum("ppPoints"),
          shPoints: sum("shPoints"),
          shots: sum("shots"),
          hits: sum("hits"),
          blockedShots: sum("blockedShots"),
        });
    const yahooScore = isGoalie
      ? calculateYahooGoalieFantasyScore({
          wins: sum("wins"),
          saves: sum("saves"),
          goalsAgainst: sum("goalsAgainst"),
          shutouts: sum("shutouts"),
        })
      : calculateYahooSkaterFantasyScore({
          goals: sum("goals"),
          assists: sum("assists"),
          plusMinus: sum("plusMinus"),
          pim: sum("pim"),
          ppPoints: sum("ppPoints"),
          shots: sum("shots"),
        });
    return {
      ...t,
      espnPpg: gamesPlayed > 0 ? espnScore / gamesPlayed : null,
      yahooPpg: gamesPlayed > 0 ? yahooScore / gamesPlayed : null,
    };
  });

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-semibold">Trade log</h1>

      <form className="flex gap-3 text-sm">
        <select
          name="team"
          defaultValue={team ?? ""}
          className="rounded border border-neutral-700 bg-neutral-900 px-3 py-1.5 text-neutral-100"
        >
          <option value="">All teams</option>
          {teams.map((t) => (
            <option key={t.abbrev} value={t.abbrev}>
              {t.abbrev}
            </option>
          ))}
        </select>
        <button className="rounded bg-blue-600 px-3 py-1.5 font-medium hover:bg-blue-500">
          Filter
        </button>
      </form>

      <ul className="flex flex-col gap-2">
        {transactions.map((t) => (
          <li
            key={t.id}
            className="flex items-center justify-between gap-4 rounded border border-neutral-800 bg-neutral-900 px-4 py-3"
          >
            <div>
              <Link href={`/players/${t.player.slug}`} className="font-medium hover:underline">
                {t.player.firstName} {t.player.lastName}
              </Link>
              <span className="ml-2 inline-flex items-center gap-1.5 text-neutral-400">
                <TeamBadge team={t.fromTeam} />
                {t.fromTeam?.abbrev ?? "FA"} &rarr; <TeamBadge team={t.toTeam} />
                {t.toTeam?.abbrev ?? "?"}
              </span>
              <span className="ml-2 text-xs text-neutral-500">
                ESPN {t.espnPpg != null ? `${t.espnPpg.toFixed(2)}/gm` : "-"} &middot; Yahoo{" "}
                {t.yahooPpg != null ? `${t.yahooPpg.toFixed(2)}/gm` : "-"}
              </span>
              {t.description && <p className="text-sm text-neutral-500">{t.description}</p>}
              {t.sourceUrl && (
                <a
                  href={t.sourceUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="text-xs text-blue-400 hover:underline"
                >
                  {t.sourceName ?? "source"}
                </a>
              )}
            </div>
            <time className="shrink-0 text-xs text-neutral-500" dateTime={t.detectedAt.toISOString()}>
              {t.detectedAt.toLocaleString()}
            </time>
          </li>
        ))}
      </ul>
      {transactions.length === 0 && (
        <p className="text-neutral-400">No transactions logged yet.</p>
      )}
    </div>
  );
}
