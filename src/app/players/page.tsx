import Image from "next/image";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { calculateAge } from "@/lib/format";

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
            select: { points: true, goals: true, assists: true, gamesPlayed: true },
          }
        : false,
    },
  });

  // Default sort: top points for the current season first (summed across any
  // mid-season trade splits), ties broken alphabetically.
  const playersByPoints = players
    .map((p) => ({
      ...p,
      seasonPoints: p.seasonStats?.reduce((sum, s) => sum + (s.points ?? 0), 0) ?? 0,
      seasonGoals: p.seasonStats?.reduce((sum, s) => sum + (s.goals ?? 0), 0) ?? 0,
      seasonAssists: p.seasonStats?.reduce((sum, s) => sum + (s.assists ?? 0), 0) ?? 0,
      seasonGamesPlayed: p.seasonStats?.reduce((sum, s) => sum + (s.gamesPlayed ?? 0), 0) ?? 0,
    }))
    .sort(
      (a, b) =>
        b.seasonPoints - a.seasonPoints ||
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

      <table className="w-full text-left text-sm">
        <thead className="text-xs font-semibold uppercase tracking-wide text-neutral-500">
          <tr>
            <th className="py-2">Name</th>
            <th>Team</th>
            <th>Pos</th>
            <th>GP</th>
            <th>G</th>
            <th>A</th>
            <th>Pts</th>
            <th>Age</th>
            <th>#</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-neutral-800">
          {playersByPoints.map((p) => (
            <tr key={p.id}>
              <td className="py-2">
                <Link href={`/players/${p.slug}`} className="hover:underline">
                  {p.firstName} {p.lastName}
                </Link>
              </td>
              <td>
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
              <td>{p.position ?? "-"}</td>
              <td>{p.seasonGamesPlayed}</td>
              <td>{p.seasonGoals}</td>
              <td>{p.seasonAssists}</td>
              <td>{p.seasonPoints}</td>
              <td>{calculateAge(p.birthDate) ?? "-"}</td>
              <td>{p.sweaterNumber ?? "-"}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {playersByPoints.length === 0 && (
        <p className="text-neutral-400">No players match those filters yet.</p>
      )}
    </div>
  );
}
