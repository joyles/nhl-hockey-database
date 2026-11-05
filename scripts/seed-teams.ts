import "dotenv/config";
import { prisma } from "@/lib/prisma";
import { runJob } from "./lib/run-job";
import { TEAMS, teamLogoUrl } from "./data/teams";

async function main() {
  await runJob("seed-teams", async () => {
    for (const team of TEAMS) {
      await prisma.team.upsert({
        where: { abbrev: team.abbrev },
        update: {
          name: team.name,
          conference: team.conference,
          division: team.division,
          logoUrl: teamLogoUrl(team.abbrev),
          primaryColor: team.primaryColor,
          secondaryColor: team.secondaryColor,
        },
        create: {
          abbrev: team.abbrev,
          name: team.name,
          conference: team.conference,
          division: team.division,
          logoUrl: teamLogoUrl(team.abbrev),
          primaryColor: team.primaryColor,
          secondaryColor: team.secondaryColor,
        },
      });
    }
    return `upserted ${TEAMS.length} teams`;
  });
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
