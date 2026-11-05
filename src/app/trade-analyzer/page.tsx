import { prisma } from "@/lib/prisma";
import { TradeAnalyzer } from "./TradeAnalyzer";

// Reads the DB to build the picker list, and the Analyze action hits the
// AI Gateway - same reason as the home page, can't be statically prerendered.
export const dynamic = "force-dynamic";

export default async function TradeAnalyzerPage() {
  const players = await prisma.player.findMany({
    where: { isActive: true },
    select: {
      id: true,
      firstName: true,
      lastName: true,
      position: true,
      currentTeam: { select: { abbrev: true } },
    },
    orderBy: [{ lastName: "asc" }, { firstName: "asc" }],
  });

  const options = players.map((p) => ({
    id: p.id,
    name: `${p.firstName} ${p.lastName}`,
    position: p.position ?? "?",
    team: p.currentTeam?.abbrev ?? null,
  }));

  return <TradeAnalyzer players={options} />;
}
