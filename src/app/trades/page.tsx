import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { accentColor } from "@/lib/teamColor";

export const revalidate = 60;

export default async function TradesPage({
  searchParams,
}: {
  searchParams: Promise<{ team?: string }>;
}) {
  const { team } = await searchParams;

  const teams = await prisma.team.findMany({ orderBy: { abbrev: "asc" } });

  const transactions = await prisma.transaction.findMany({
    where: team
      ? {
          OR: [{ fromTeam: { abbrev: team } }, { toTeam: { abbrev: team } }],
        }
      : {},
    orderBy: { detectedAt: "desc" },
    take: 150,
    include: { player: true, fromTeam: true, toTeam: true },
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
            className="flex items-center justify-between gap-4 rounded border border-neutral-800 border-l-4 bg-neutral-900 px-4 py-3"
            style={accentColor(t.toTeam) ? { borderLeftColor: accentColor(t.toTeam)! } : undefined}
          >
            <div>
              <Link href={`/players/${t.player.slug}`} className="font-medium hover:underline">
                {t.player.firstName} {t.player.lastName}
              </Link>
              <span className="ml-2 text-neutral-400">
                {t.fromTeam?.abbrev ?? "FA"} &rarr; {t.toTeam?.abbrev ?? "?"}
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
