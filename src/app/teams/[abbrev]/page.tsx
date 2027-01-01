import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { calculateAge } from "@/lib/format";
import { accentColor } from "@/lib/teamColor";

export const revalidate = 300;

const FORWARD_LINES = [
  "F1-LW",
  "F1-C",
  "F1-RW",
  "F2-LW",
  "F2-C",
  "F2-RW",
  "F3-LW",
  "F3-C",
  "F3-RW",
  "F4-LW",
  "F4-C",
  "F4-RW",
];
const DEFENSE_PAIRS = ["D1-L", "D1-R", "D2-L", "D2-R", "D3-L", "D3-R"];
const SPECIAL_TEAMS = ["PP1", "PP2", "PK1", "PK2"];

export default async function TeamPage({
  params,
}: {
  params: Promise<{ abbrev: string }>;
}) {
  const { abbrev } = await params;

  const team = await prisma.team.findUnique({ where: { abbrev: abbrev.toUpperCase() } });
  if (!team) notFound();

  const roster = await prisma.player.findMany({
    where: { currentTeamId: team.id, isActive: true },
    orderBy: [{ position: "asc" }, { lastName: "asc" }],
  });

  const latestLines = await prisma.lineAssignment.findFirst({
    where: { teamId: team.id },
    orderBy: { scrapedAt: "desc" },
    select: { scrapedAt: true },
  });

  const lineAssignments = latestLines
    ? await prisma.lineAssignment.findMany({
        where: { teamId: team.id, scrapedAt: latestLines.scrapedAt },
        include: { player: true },
      })
    : [];

  const byUnit = new Map<string, (typeof lineAssignments)[number][]>();
  for (const la of lineAssignments) {
    byUnit.set(la.unitType, [...(byUnit.get(la.unitType) ?? []), la]);
  }
  const assignedPlayerIds = new Set(lineAssignments.map((la) => la.playerId));
  const unassigned = roster.filter((p) => !assignedPlayerIds.has(p.id));

  const primary = team.primaryColor ?? null;
  const secondary = team.secondaryColor ?? primary;
  const accent = accentColor(team);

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
          className="flex items-center gap-6 p-6"
          style={
            primary ? { backgroundImage: `linear-gradient(135deg, ${primary}26, transparent 65%)` } : undefined
          }
        >
          {team.logoUrl && (
            <Image src={team.logoUrl} alt={team.name} width={80} height={80} unoptimized />
          )}
          <div>
            <h1 className="text-2xl font-semibold">{team.name}</h1>
            <p className="text-neutral-400">
              {team.conference} Conference - {team.division} Division
            </p>
          </div>
        </div>
      </div>

      {lineAssignments.length > 0 ? (
        <section className="flex flex-col gap-6">
          <h2 className="text-lg font-semibold">Lines (as of {latestLines!.scrapedAt.toLocaleString()})</h2>

          {FORWARD_LINES.some((unit) => byUnit.has(unit)) && (
            <div className="grid grid-cols-3 gap-2 sm:gap-3">
              {FORWARD_LINES.filter((unit) => byUnit.has(unit)).map((unit) => (
                <UnitCard key={unit} unit={unit} players={byUnit.get(unit)!} accent={accent} />
              ))}
            </div>
          )}

          {DEFENSE_PAIRS.some((unit) => byUnit.has(unit)) && (
            <div className="grid grid-cols-2 gap-3">
              {DEFENSE_PAIRS.filter((unit) => byUnit.has(unit)).map((unit) => (
                <UnitCard key={unit} unit={unit} players={byUnit.get(unit)!} accent={accent} />
              ))}
            </div>
          )}

          {SPECIAL_TEAMS.some((unit) => byUnit.has(unit)) && (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {SPECIAL_TEAMS.filter((unit) => byUnit.has(unit)).map((unit) => (
                <UnitCard key={unit} unit={unit} players={byUnit.get(unit)!} accent={accent} />
              ))}
            </div>
          )}
        </section>
      ) : (
        <p className="text-neutral-400">No line data scraped yet.</p>
      )}

      <section>
        <h2 className="mb-2 text-lg font-semibold">
          {lineAssignments.length > 0 ? "Rest of roster" : "Roster"}
        </h2>
        <table className="w-full text-left text-sm">
          <thead className="text-neutral-400">
            <tr>
              <th className="py-2">Name</th>
              <th>Pos</th>
              <th>Age</th>
              <th>#</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-800">
            {(lineAssignments.length > 0 ? unassigned : roster).map((p) => (
              <tr key={p.id}>
                <td className="py-2">
                  <Link href={`/players/${p.slug}`} className="hover:underline">
                    {p.firstName} {p.lastName}
                  </Link>
                </td>
                <td>{p.position ?? "-"}</td>
                <td>{calculateAge(p.birthDate) ?? "-"}</td>
                <td>{p.sweaterNumber ?? "-"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  );
}

function UnitCard({
  unit,
  players,
  accent,
}: {
  unit: string;
  players: { id: number; player: { slug: string; firstName: string; lastName: string } }[];
  accent: string | null;
}) {
  return (
    <div
      className="rounded border border-neutral-800 border-t-2 bg-neutral-900 p-2 sm:p-3"
      style={accent ? { borderTopColor: accent } : undefined}
    >
      <div className="mb-1 text-[10px] font-semibold text-neutral-500 sm:text-xs">{unit}</div>
      {players.map((la) => (
        <Link
          key={la.id}
          href={`/players/${la.player.slug}`}
          className="block text-xs leading-tight hover:underline sm:text-sm"
        >
          {la.player.firstName} {la.player.lastName}
        </Link>
      ))}
    </div>
  );
}
