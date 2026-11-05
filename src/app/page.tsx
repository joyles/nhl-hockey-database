import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { accentColor } from "@/lib/teamColor";

// Force dynamic (request-time) rendering rather than build-time static
// generation: this is a live feed, and Vercel's "Sensitive" env vars (where
// DATABASE_URL lives) aren't available during the build step anyway.
export const dynamic = "force-dynamic";

export default async function Home() {
  const transactions = await prisma.transaction.findMany({
    orderBy: { detectedAt: "desc" },
    take: 15,
    include: { player: true, fromTeam: true, toTeam: true },
  });

  return (
    <div className="flex flex-col gap-6">
      <div>
        <span className="text-xs font-semibold uppercase tracking-wide text-neutral-500">
          Live feed
        </span>
        <h1 className="text-2xl font-semibold">What changed</h1>
      </div>
      {transactions.length === 0 ? (
        <p className="text-neutral-400">
          No transactions logged yet - they show up here once the roster sync job runs.
        </p>
      ) : (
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
              </div>
              <time className="shrink-0 text-xs text-neutral-500" dateTime={t.detectedAt.toISOString()}>
                {t.detectedAt.toLocaleString()}
              </time>
            </li>
          ))}
        </ul>
      )}
      <Link href="/trades" className="text-sm text-blue-400 hover:underline">
        View full trade log &rarr;
      </Link>
    </div>
  );
}
