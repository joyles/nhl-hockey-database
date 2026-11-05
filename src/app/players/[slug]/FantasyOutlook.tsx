"use client";

import { useState, useTransition } from "react";
import { regenerateFantasySummary } from "./actions";

export function FantasyOutlook({
  slug,
  summary,
}: {
  slug: string;
  // generatedAt is a pre-formatted string, not a Date - formatting it here
  // instead (client-side) caused a hydration mismatch, since the dev
  // server's locale/timezone defaults don't match the browser's.
  summary: { content: string; generatedAt: string; model: string } | null;
}) {
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function onRegenerate() {
    setError(null);
    startTransition(async () => {
      try {
        await regenerateFantasySummary(slug);
      } catch {
        setError("Couldn't regenerate right now - try again in a bit.");
      }
    });
  }

  return (
    <section>
      <div className="mb-2 flex items-center justify-between">
        <h2 className="text-lg font-semibold">Fantasy Outlook</h2>
        <button
          onClick={onRegenerate}
          disabled={isPending}
          className="rounded bg-neutral-800 px-2 py-1 text-xs font-medium text-neutral-300 hover:bg-neutral-700 disabled:opacity-50"
        >
          {isPending ? "Generating..." : "Regenerate"}
        </button>
      </div>

      {summary ? (
        <>
          <p className="text-sm leading-relaxed text-neutral-200">{summary.content}</p>
          <p className="mt-2 text-xs text-neutral-500">Generated {summary.generatedAt}</p>
        </>
      ) : (
        <p className="text-neutral-400">
          {isPending ? "Generating..." : "No outlook generated yet - click Regenerate."}
        </p>
      )}

      {error && <p className="mt-2 text-xs text-red-400">{error}</p>}
    </section>
  );
}
