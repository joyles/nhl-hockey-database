"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { buildLineupSlotMap, generateSummaryForPlayer } from "@scripts/lib/ai-summary";

export async function regenerateFantasySummary(playerSlug: string) {
  const player = await prisma.player.findUniqueOrThrow({
    where: { slug: playerSlug },
    select: { id: true },
  });
  const lineupSlotMap = await buildLineupSlotMap();
  await generateSummaryForPlayer(player.id, lineupSlotMap);
  revalidatePath(`/players/${playerSlug}`);
}
