import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { calculateAge, formatLineupPosition } from "@/lib/format";
import { SeasonStatsTable } from "./SeasonStatsTable";
import { FantasyOutlook } from "./FantasyOutlook";

export const revalidate = 300;

export default async function PlayerPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  const player = await prisma.player.findUnique({
    where: { slug },
    include: {
      currentTeam: true,
      draftTeam: true,
      seasonStats: {
        orderBy: [{ season: "desc" }, { gameTypeId: "asc" }],
        include: { team: true },
      },
      transactions: {
        orderBy: { detectedAt: "desc" },
        include: { fromTeam: true, toTeam: true },
      },
      aiSummary: true,
    },
  });

  if (!player) notFound();

  const lines = player.currentTeamId
    ? await (async () => {
        const latest = await prisma.lineAssignment.findFirst({
          where: { teamId: player.currentTeamId! },
          orderBy: { scrapedAt: "desc" },
          select: { scrapedAt: true },
        });
        if (!latest) return [];
        return prisma.lineAssignment.findMany({
          where: { playerId: player.id, scrapedAt: latest.scrapedAt },
        });
      })()
    : [];

  return (
    <div className="flex flex-col gap-8">
      <div className="flex items-start gap-6">
        {player.headshotUrl && (
          <Image
            src={player.headshotUrl}
            alt={`${player.firstName} ${player.lastName}`}
            width={120}
            height={120}
            className="rounded bg-neutral-900"
            unoptimized
          />
        )}
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl font-semibold">
            {player.firstName} {player.lastName}
          </h1>
          <p className="text-neutral-400">
            {player.currentTeam ? (
              <Link href={`/teams/${player.currentTeam.abbrev}`} className="hover:underline">
                {player.currentTeam.name}
              </Link>
            ) : (
              "Free agent"
            )}
            {player.position && ` - ${player.position}`}
            {player.sweaterNumber && ` - #${player.sweaterNumber}`}
          </p>
          <p className="text-sm text-neutral-500">
            Age {calculateAge(player.birthDate) ?? "-"}
            {player.birthCity && ` - ${player.birthCity}, ${player.birthCountry ?? ""}`}
          </p>
          {player.draftYear && (
            <p className="text-sm text-neutral-500">
              Drafted {player.draftYear}
              {player.draftTeam && ` by ${player.draftTeam.abbrev}`}
              {player.draftRound && `, round ${player.draftRound}`}
              {player.draftOverall && ` (#${player.draftOverall} overall)`}
            </p>
          )}
          {lines.length > 0 && (
            <div className="mt-2 flex flex-col gap-1">
              <span className="text-xs font-semibold uppercase tracking-wide text-neutral-500">
                Lineup
              </span>
              <div className="flex flex-wrap gap-2">
                {lines.map((l) => (
                  <span
                    key={l.id}
                    className="rounded bg-neutral-800 px-2 py-0.5 text-xs font-medium text-neutral-200"
                  >
                    {formatLineupPosition(l.unitType)}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      <SeasonStatsTable seasonStats={player.seasonStats} isGoalie={player.position === "G"} />

      <FantasyOutlook slug={player.slug} summary={player.aiSummary} />

      {player.transactions.length > 0 && (
        <section>
          <h2 className="mb-2 text-lg font-semibold">Trade history</h2>
          <ul className="flex flex-col divide-y divide-neutral-800">
            {player.transactions.map((t) => (
              <li key={t.id} className="flex justify-between py-2 text-sm">
                <span>
                  {t.fromTeam?.abbrev ?? "FA"} &rarr; {t.toTeam?.abbrev ?? "?"}
                  {t.description && <span className="ml-2 text-neutral-500">{t.description}</span>}
                </span>
                <time className="text-neutral-500">{t.detectedAt.toLocaleDateString()}</time>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
