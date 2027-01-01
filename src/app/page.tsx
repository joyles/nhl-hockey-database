import Image from "next/image";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import {
  getHomeStats,
  getTrendingUp,
  type HomePlayerStat,
  type HotPick,
  type TrendingPlayer,
} from "@/lib/homeStats";

// Force dynamic (request-time) rendering rather than build-time static
// generation: this is a live feed, and Vercel's "Sensitive" env vars (where
// DATABASE_URL lives) aren't available during the build step anyway.
export const dynamic = "force-dynamic";

function TeamBadge({ team }: { team: HomePlayerStat["team"] }) {
  if (!team) return null;
  return team.logoUrl ? (
    <Image
      src={team.logoUrl}
      alt=""
      width={16}
      height={16}
      className="size-4 shrink-0"
      unoptimized
    />
  ) : (
    <span className="size-4 shrink-0 rounded-full bg-neutral-800" />
  );
}

export default async function Home() {
  const [transactions, { hotPicks, topPerformers }, trendingUp] = await Promise.all([
    prisma.transaction.findMany({
      orderBy: { detectedAt: "desc" },
      take: 15,
      include: { player: true, fromTeam: true, toTeam: true },
    }),
    getHomeStats(),
    getTrendingUp(),
  ]);

  return (
    <div className="flex flex-col gap-10">
      {hotPicks.length > 0 && (
        <section>
          <div className="mb-3">
            <span className="text-xs font-semibold uppercase tracking-wide text-neutral-500">
              Hot fantasy picks
            </span>
            <h1 className="text-2xl font-semibold">Outperforming their own pace</h1>
            <p className="text-sm text-neutral-500">
              Biggest jump in fantasy scoring pace versus last season, min. 10 games this season.
            </p>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
            {hotPicks.map((p: HotPick) => (
              <Link
                key={p.id}
                href={`/players/${p.slug}`}
                className="flex flex-col gap-2 rounded border border-neutral-800 bg-neutral-900 p-3 hover:border-neutral-600"
              >
                <div className="flex items-center gap-1.5 text-sm font-medium">
                  <TeamBadge team={p.team} />
                  {p.firstName} {p.lastName}
                </div>
                <div className="text-xs text-neutral-500">
                  {p.team?.abbrev ?? "FA"} - {p.position ?? "-"} - {p.gamesPlayed} GP
                </div>
                <div className="text-sm">
                  <span className="font-semibold text-emerald-400">
                    +{p.paceDelta.toFixed(1)}/gm
                  </span>
                  <span className="text-neutral-500"> vs last season</span>
                </div>
                <div className="text-xs text-neutral-500">
                  {p.currentPace.toFixed(1)}/gm now - {p.priorPace.toFixed(1)}/gm last season
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {topPerformers.length > 0 && (
        <section>
          <div className="mb-3">
            <span className="text-xs font-semibold uppercase tracking-wide text-neutral-500">
              Season leaders
            </span>
            <h2 className="text-xl font-semibold">Top 10 performing players</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="text-xs font-semibold uppercase tracking-wide text-neutral-500">
                <tr>
                  <th className="py-2 pr-4">#</th>
                  <th className="pr-4">Name</th>
                  <th className="pr-4">Team</th>
                  <th className="pr-4">Pos</th>
                  <th className="pr-4">PPG</th>
                  <th className="pr-4">Pts</th>
                  <th className="pr-4">GP</th>
                  <th>Fantasy score</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-800">
                {topPerformers.map((p, i) => (
                  <tr key={p.id}>
                    <td className="py-2 pr-4 text-neutral-500">{i + 1}</td>
                    <td className="whitespace-nowrap pr-4">
                      <Link href={`/players/${p.slug}`} className="hover:underline">
                        {p.firstName} {p.lastName}
                      </Link>
                    </td>
                    <td className="whitespace-nowrap pr-4">
                      <span className="inline-flex items-center gap-1.5">
                        <TeamBadge team={p.team} />
                        {p.team?.abbrev ?? "-"}
                      </span>
                    </td>
                    <td className="pr-4">{p.position ?? "-"}</td>
                    <td className="pr-4">
                      {p.gamesPlayed > 0 ? (p.points / p.gamesPlayed).toFixed(2) : "-"}
                    </td>
                    <td className="pr-4">{p.points}</td>
                    <td className="pr-4">{p.gamesPlayed}</td>
                    <td>{p.score.toFixed(1)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {trendingUp.length > 0 && (
        <section>
          <div className="mb-3">
            <span className="text-xs font-semibold uppercase tracking-wide text-neutral-500">
              Trending up
            </span>
            <h2 className="text-xl font-semibold">Improving over the last 10 games</h2>
            <p className="text-sm text-neutral-500">
              Points per game over each skater&apos;s last 10 games versus their season average.
            </p>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
            {trendingUp.map((p: TrendingPlayer) => (
              <Link
                key={p.id}
                href={`/players/${p.slug}`}
                className="flex flex-col gap-2 rounded border border-neutral-800 bg-neutral-900 p-3 hover:border-neutral-600"
              >
                <div className="flex items-center gap-1.5 text-sm font-medium">
                  <TeamBadge team={p.team} />
                  {p.firstName} {p.lastName}
                </div>
                <div className="text-xs text-neutral-500">
                  {p.team?.abbrev ?? "FA"} - {p.position ?? "-"} - last {p.last10GamesPlayed} GP
                </div>
                <div className="text-sm">
                  <span className="font-semibold text-emerald-400">+{p.formDelta.toFixed(2)} pts/gm</span>
                </div>
                <div className="text-xs text-neutral-500">
                  {p.last10Ppg.toFixed(2)} pts/gm last 10 - {p.seasonPpg.toFixed(2)} pts/gm season
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      <section>
        <div>
          <span className="text-xs font-semibold uppercase tracking-wide text-neutral-500">
            Live feed
          </span>
          <h2 className="text-xl font-semibold">What changed</h2>
        </div>
        {transactions.length === 0 ? (
          <p className="mt-3 text-neutral-400">
            No transactions logged yet - they show up here once the roster sync job runs.
          </p>
        ) : (
          <ul className="mt-3 flex flex-col gap-2">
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
                  {t.description && <p className="text-sm text-neutral-500">{t.description}</p>}
                </div>
                <time className="shrink-0 text-xs text-neutral-500" dateTime={t.detectedAt.toISOString()}>
                  {t.detectedAt.toLocaleString()}
                </time>
              </li>
            ))}
          </ul>
        )}
        <Link href="/trades" className="mt-3 inline-block text-sm text-blue-400 hover:underline">
          View full trade log &rarr;
        </Link>
      </section>
    </div>
  );
}
