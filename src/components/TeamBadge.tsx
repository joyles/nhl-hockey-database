import Image from "next/image";

export function TeamBadge({ team }: { team: { logoUrl: string | null } | null | undefined }) {
  if (!team) return null;
  return team.logoUrl ? (
    <Image
      src={team.logoUrl}
      alt=""
      width={16}
      height={16}
      className="size-4 shrink-0"
      unoptimized
    />
  ) : (
    <span className="size-4 shrink-0 rounded-full bg-neutral-800" />
  );
}
