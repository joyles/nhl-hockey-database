export function calculateAge(birthDate: Date | null): number | null {
  if (!birthDate) return null;
  const now = new Date();
  let age = now.getFullYear() - birthDate.getFullYear();
  const hasHadBirthdayThisYear =
    now.getMonth() > birthDate.getMonth() ||
    (now.getMonth() === birthDate.getMonth() && now.getDate() >= birthDate.getDate());
  if (!hasHadBirthdayThisYear) age--;
  return age;
}

export function secondsToToi(seconds: number | null): string {
  if (seconds == null) return "-";
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${s.toString().padStart(2, "0")}`;
}

// 20242025 -> "2024-25"
export function formatSeason(season: number): string {
  const startYear = Math.floor(season / 10000);
  const endYear = season % 10000;
  return `${startYear}-${String(endYear).slice(2)}`;
}

export function formatGameType(gameTypeId: number): string {
  if (gameTypeId === 3) return "Playoffs";
  if (gameTypeId === 2) return "Regular Season";
  return "Other";
}

const FORWARD_SLOT_NAMES: Record<string, string> = {
  LW: "Left Wing",
  C: "Center",
  RW: "Right Wing",
};

const DEFENSE_SIDE_NAMES: Record<string, string> = {
  L: "Left",
  R: "Right",
};

// "F1-LW" -> "Line 1 - Left Wing", "D2-R" -> "Pairing 2 - Right Defense",
// "PP1" -> "Power Play 1", "PK2" -> "Penalty Kill 2"
export function formatLineupPosition(unitType: string): string {
  const forwardMatch = unitType.match(/^F(\d)-(LW|C|RW)$/);
  if (forwardMatch) {
    const [, line, slot] = forwardMatch;
    return `Line ${line} - ${FORWARD_SLOT_NAMES[slot]}`;
  }

  const defenseMatch = unitType.match(/^D(\d)-(L|R)$/);
  if (defenseMatch) {
    const [, pair, side] = defenseMatch;
    return `Pairing ${pair} - ${DEFENSE_SIDE_NAMES[side]} Defense`;
  }

  const ppMatch = unitType.match(/^PP(\d)$/);
  if (ppMatch) return `Power Play ${ppMatch[1]}`;

  const pkMatch = unitType.match(/^PK(\d)$/);
  if (pkMatch) return `Penalty Kill ${pkMatch[1]}`;

  return unitType;
}
