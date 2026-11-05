// Several teams' primary color is a very dark navy/black (NSH, WPG, SEA,
// ANA, LAK, ...) that's nearly invisible as a thin accent/border against our
// dark theme, even though it's correct for a larger header wash. For small
// accents, prefer the brighter secondary color and only fall back to
// primary when there isn't one.
export function accentColor(team: { primaryColor: string | null; secondaryColor: string | null } | null | undefined): string | null {
  if (!team) return null;
  return team.secondaryColor ?? team.primaryColor;
}
