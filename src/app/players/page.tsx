import Image from "next/image";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { calculateAge } from "@/lib/format";
import { calculateSkaterFantasyScore, calculateGoalieFantasyScore } from "@/lib/fantasyScore";

export const revalidate = 300;

export default async function PlayersPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; team?: string; position?: string }>;
}) {
  const { q, team, position } = await searchParams;

  const teams = await prisma.team.findMany({ orderBy: { abbrev: "asc" } });

  const latestSeason = await prisma.playerSeasonStat.findFirst({
    where: { gameTypeId: 2 },
    orderBy: { season: "desc" },
    select: { season: true },
  });

  const players = await prisma.player.findMany({
    where: {
      isActive: true,
      ...(q
        ? {
            OR: [
              { firstName: { contains: q, mode: "insensitive" } },
              { lastName: { contains: q, mode: "insensitive" } },
            ],
          }
        : {}),
      ...(team ? { currentTeam: { abbrev: team } } : {}),
      ...(position ? { position } : {}),
    },
    include: {
      currentTeam: { select: { abbrev: true, logoUrl: true } },
      seasonStats: latestSeason
        ? {
            where: { season: latestSeason.season, gameTypeId: 2 },
            select: {
              points: true,
              goals: true,
              assists: true,
              gamesPlayed: true,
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
  });

  // Default sort: top fantasy score for the current season first (summed
  // across any mid-season trade splits), ties broken alphabetically. Fantasy
  // score - not real NHL points, which goalies don't meaningfully have - is
  // what actually ranks players fairly across positions.
  const playersByPoints = players
    .map((p) => {
      const isGoalie = p.position === "G";
      const sum = (key: "points" | "goals" | "assists" | "gamesPlayed" | "ppPoints" | "shPoints" | "shots" | "hits" | "blockedShots" | "wins" | "otLosses" | "shutouts" | "saves" | "goalsAgainst") =>
        p.seasonStats?.reduce((total, s) => total + (s[key] ?? 0), 0) ?? 0;
      const seasonGamesPlayed = sum("gamesPlayed");
      const fantasyScore = isGoalie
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
      return {
        ...p,
        seasonGoals: sum("goals"),
        seasonAssists: sum("assists"),
        seasonGamesPlayed,
        fantasyScore,
        fantasyPpg: seasonGamesPlayed > 0 ? fantasyScore / seasonGamesPlayed : 0,
      };
    })
    .sort(
      (a, b) =>
        b.fantasyScore - a.fantasyScore ||
        a.lastName.localeCompare(b.lastName) ||
        a.firstName.localeCompare(b.firstName)
    )
    .slice(0, 200);

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-semibold">Players</h1>

      <form className="flex flex-wrap gap-3 text-sm">
        <input
          type="text"
          name="q"
          defaultValue={q}
          placeholder="Search by name..."
          className="rounded border border-neutral-700 bg-neutral-900 px-3 py-1.5 text-neutral-100"
        />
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
        <select
          name="position"
          defaultValue={position ?? ""}
          className="rounded border border-neutral-700 bg-neutral-900 px-3 py-1.5 text-neutral-100"
        >
          <option value="">All positions</option>
          {["C", "L", "R", "D", "G"].map((p) => (
            <option key={p} value={p}>
              {p}
            </option>
          ))}
        </select>
        <button className="rounded bg-blue-600 px-3 py-1.5 font-medium hover:bg-blue-500">
          Filter
        </button>
      </form>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="text-xs font-semibold uppercase tracking-wide text-neutral-500">
            <tr>
              <th className="py-2 pr-4">Name</th>
              <th className="pr-4">Team</th>
              <th className="pr-4">Pos</th>
              <th className="pr-4">PPG</th>
              <th className="pr-4">Pts</th>
              <th className="pr-4">GP</th>
              <th className="pr-4">G</th>
              <th className="pr-4">A</th>
              <th className="pr-4">Age</th>
              <th>#</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-800">
            {playersByPoints.map((p) => (
              <tr key={p.id}>
                <td className="whitespace-nowrap py-2 pr-4">
                  <Link href={`/players/${p.slug}`} className="hover:underline">
                    {p.firstName} {p.lastName}
                  </Link>
                </td>
                <td className="whitespace-nowrap pr-4">
                  {p.currentTeam ? (
                    <span className="inline-flex items-center gap-1.5">
                      {p.currentTeam.logoUrl ? (
                        <Image
                          src={p.currentTeam.logoUrl}
                          alt=""
                          width={18}
                          height={18}
                          className="size-[18px] shrink-0"
                          unoptimized
                        />
                      ) : (
                        <span className="size-[18px] shrink-0 rounded-full bg-neutral-800" />
                      )}
                      {p.currentTeam.abbrev}
                    </span>
                  ) : (
                    "-"
                  )}
                </td>
                <td className="pr-4">{p.position ?? "-"}</td>
                <td className="pr-4">{p.seasonGamesPlayed > 0 ? p.fantasyPpg.toFixed(2) : "-"}</td>
                <td className="pr-4">{p.fantasyScore.toFixed(1)}</td>
                <td className="pr-4">{p.seasonGamesPlayed}</td>
                <td className="pr-4">{p.seasonGoals}</td>
                <td className="pr-4">{p.seasonAssists}</td>
                <td className="pr-4">{calculateAge(p.birthDate) ?? "-"}</td>
                <td>{p.sweaterNumber ?? "-"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {playersByPoints.length === 0 && (
        <p className="text-neutral-400">No players match those filters yet.</p>
      )}
    </div>
  );
}
