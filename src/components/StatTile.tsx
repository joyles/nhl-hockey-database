export function StatTile({
  label,
  value,
  accent,
}: {
  label: string;
  value: string | number;
  accent?: string | null;
}) {
  return (
    <div
      className="flex flex-col items-center justify-center gap-0.5 rounded-lg border border-neutral-800 bg-neutral-900 px-3 py-3"
      style={accent ? { borderTopColor: accent, borderTopWidth: 3 } : undefined}
    >
      <span className="text-2xl font-bold tabular-nums text-white">{value}</span>
      <span className="text-[10px] font-semibold uppercase tracking-wide text-neutral-500">
        {label}
      </span>
    </div>
  );
}
