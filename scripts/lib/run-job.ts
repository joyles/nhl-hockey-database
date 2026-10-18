import { prisma } from "@/lib/prisma";

// Wraps an ingestion job with a SyncLog row so failures are visible without
// digging through GitHub Actions logs, and runs so far are auditable.
export async function runJob(name: string, fn: () => Promise<string | void>) {
  const log = await prisma.syncLog.create({
    data: { job: name, status: "running" },
  });

  try {
    const detail = (await fn()) ?? undefined;
    await prisma.syncLog.update({
      where: { id: log.id },
      data: { status: "success", finishedAt: new Date(), detail },
    });
    console.log(`[${name}] success${detail ? ` - ${detail}` : ""}`);
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    await prisma.syncLog.update({
      where: { id: log.id },
      data: { status: "failed", finishedAt: new Date(), detail: message },
    });
    console.error(`[${name}] failed - ${message}`);
    throw err;
  }
}

export function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
