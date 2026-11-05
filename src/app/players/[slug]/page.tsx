import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { calculateAge, formatLineupPosition, secondsToToi } from "@/lib/format";
import { StatTile } from "@/components/StatTile";
import { accentColor } from "@/lib/teamColor";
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

  const isGoalie = player.position === "G";
  const latestStat = player.seasonStats.find((s) => s.gameTypeId === 2);
  const primary = player.currentTeam?.primaryColor ?? null;
  const secondary = player.currentTeam?.secondaryColor ?? primary;
  const accent = accentColor(player.currentTeam);

  return (
    <div className="flex flex-col gap-8">
      <div className="overflow-hidden rounded-lg border border-neutral-800 bg-neutral-900">
        <div
          className="h-1.5 w-full"
          style={
            primary ? { background: `linear-gradient(90deg, ${primary}, ${secondary})` } : undefined
          }
        />
        <div
          className="flex items-start gap-6 p-6"
          style={
            primary ? { backgroundImage: `linear-gradient(135deg, ${primary}26, transparent 65%)` } : undefined
          }
        >
          {player.headshotUrl && (
            <Image
              src={player.headshotUrl}
              alt={`${player.firstName} ${player.lastName}`}
              width={120}
              height={120}
              className="rounded bg-neutral-950"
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
      </div>

      {latestStat && (
        <div className="grid grid-cols-3 gap-3 sm:grid-cols-5">
          {isGoalie ? (
            <>
              <StatTile label="GP" value={latestStat.gamesPlayed ?? "-"} accent={accent} />
              <StatTile label="W" value={latestStat.wins ?? "-"} accent={accent} />
              <StatTile label="L" value={latestStat.losses ?? "-"} accent={accent} />
              <StatTile label="GAA" value={latestStat.goalsAgainstAvg?.toFixed(2) ?? "-"} accent={accent} />
              <StatTile label="SV%" value={latestStat.savePct?.toFixed(3) ?? "-"} accent={accent} />
            </>
          ) : (
            <>
              <StatTile label="GP" value={latestStat.gamesPlayed ?? "-"} accent={accent} />
              <StatTile label="G" value={latestStat.goals ?? "-"} accent={accent} />
              <StatTile label="A" value={latestStat.assists ?? "-"} accent={accent} />
              <StatTile label="P" value={latestStat.points ?? "-"} accent={accent} />
              <StatTile label="TOI/G" value={secondsToToi(latestStat.avgToiSeconds)} accent={accent} />
            </>
          )}
        </div>
      )}

      <SeasonStatsTable seasonStats={player.seasonStats} isGoalie={isGoalie} />

      <FantasyOutlook
        slug={player.slug}
        summary={
          player.aiSummary
            ? { ...player.aiSummary, generatedAt: player.aiSummary.generatedAt.toLocaleString() }
            : null
        }
      />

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
