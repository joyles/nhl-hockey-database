import Image from "next/image";
import Link from "next/link";
import { prisma } from "@/lib/prisma";

// Same reason as the home page: Vercel's Sensitive env vars (DATABASE_URL)
// aren't available during the build step, only at request time, so this
// can't be statically prerendered.
export const dynamic = "force-dynamic";

export default async function TeamsPage() {
  const teams = await prisma.team.findMany({
    orderBy: [{ conference: "asc" }, { division: "asc" }, { name: "asc" }],
  });

  const byConference = new Map<string, typeof teams>();
  for (const t of teams) {
    const key = t.conference ?? "Other";
    byConference.set(key, [...(byConference.get(key) ?? []), t]);
  }

  return (
    <div className="flex flex-col gap-8">
      <h1 className="text-2xl font-semibold">Teams</h1>
      {[...byConference.entries()].map(([conference, confTeams]) => {
        const byDivision = new Map<string, typeof teams>();
        for (const t of confTeams) {
          const key = t.division ?? "Other";
          byDivision.set(key, [...(byDivision.get(key) ?? []), t]);
        }
        return (
          <section key={conference}>
            <h2 className="mb-3 text-lg font-semibold text-neutral-300">{conference}</h2>
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
              {[...byDivision.entries()].map(([division, divTeams]) => (
                <div key={division}>
                  <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-neutral-500">
                    {division}
                  </h3>
                  <ul className="flex flex-col divide-y divide-neutral-800">
                    {divTeams.map((t) => (
                      <li key={t.abbrev}>
                        <Link
                          href={`/teams/${t.abbrev}`}
                          className="flex items-center justify-between py-2 text-sm hover:text-white"
                        >
                          <span className="flex items-center gap-2">
                            {t.logoUrl ? (
                              <Image
                                src={t.logoUrl}
                                alt=""
                                width={20}
                                height={20}
                                className="size-5 shrink-0"
                                unoptimized
                              />
                            ) : (
                              <span className="size-5 shrink-0 rounded-full bg-neutral-800" />
                            )}
                            {t.name}
                          </span>
                          <span className="text-neutral-500">{t.abbrev}</span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </section>
        );
      })}
    </div>
  );
}
