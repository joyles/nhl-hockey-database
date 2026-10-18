// Static team metadata. The NHL's public endpoints don't expose a single
// "list all teams" call with conference/division, so this is seeded from
// /v1/standings/now and kept here rather than re-derived on every run.
// If a franchise relocates/renames (it happens - see UTA), update this list.
export interface TeamSeed {
  abbrev: string;
  name: string;
  conference: "Eastern" | "Western";
  division: string;
}

export const TEAMS: TeamSeed[] = [
  { abbrev: "ANA", name: "Anaheim Ducks", conference: "Western", division: "Pacific" },
  { abbrev: "BOS", name: "Boston Bruins", conference: "Eastern", division: "Atlantic" },
  { abbrev: "BUF", name: "Buffalo Sabres", conference: "Eastern", division: "Atlantic" },
  { abbrev: "CGY", name: "Calgary Flames", conference: "Western", division: "Pacific" },
  { abbrev: "CAR", name: "Carolina Hurricanes", conference: "Eastern", division: "Metropolitan" },
  { abbrev: "CHI", name: "Chicago Blackhawks", conference: "Western", division: "Central" },
  { abbrev: "COL", name: "Colorado Avalanche", conference: "Western", division: "Central" },
  { abbrev: "CBJ", name: "Columbus Blue Jackets", conference: "Eastern", division: "Metropolitan" },
  { abbrev: "DAL", name: "Dallas Stars", conference: "Western", division: "Central" },
  { abbrev: "DET", name: "Detroit Red Wings", conference: "Eastern", division: "Atlantic" },
  { abbrev: "EDM", name: "Edmonton Oilers", conference: "Western", division: "Pacific" },
  { abbrev: "FLA", name: "Florida Panthers", conference: "Eastern", division: "Atlantic" },
  { abbrev: "LAK", name: "Los Angeles Kings", conference: "Western", division: "Pacific" },
  { abbrev: "MIN", name: "Minnesota Wild", conference: "Western", division: "Central" },
  { abbrev: "MTL", name: "Montréal Canadiens", conference: "Eastern", division: "Atlantic" },
  { abbrev: "NSH", name: "Nashville Predators", conference: "Western", division: "Central" },
  { abbrev: "NJD", name: "New Jersey Devils", conference: "Eastern", division: "Metropolitan" },
  { abbrev: "NYI", name: "New York Islanders", conference: "Eastern", division: "Metropolitan" },
  { abbrev: "NYR", name: "New York Rangers", conference: "Eastern", division: "Metropolitan" },
  { abbrev: "OTT", name: "Ottawa Senators", conference: "Eastern", division: "Atlantic" },
  { abbrev: "PHI", name: "Philadelphia Flyers", conference: "Eastern", division: "Metropolitan" },
  { abbrev: "PIT", name: "Pittsburgh Penguins", conference: "Eastern", division: "Metropolitan" },
  { abbrev: "SJS", name: "San Jose Sharks", conference: "Western", division: "Pacific" },
  { abbrev: "SEA", name: "Seattle Kraken", conference: "Western", division: "Pacific" },
  { abbrev: "STL", name: "St. Louis Blues", conference: "Western", division: "Central" },
  { abbrev: "TBL", name: "Tampa Bay Lightning", conference: "Eastern", division: "Atlantic" },
  { abbrev: "TOR", name: "Toronto Maple Leafs", conference: "Eastern", division: "Atlantic" },
  { abbrev: "UTA", name: "Utah Mammoth", conference: "Western", division: "Central" },
  { abbrev: "VAN", name: "Vancouver Canucks", conference: "Western", division: "Pacific" },
  { abbrev: "VGK", name: "Vegas Golden Knights", conference: "Western", division: "Pacific" },
  { abbrev: "WSH", name: "Washington Capitals", conference: "Eastern", division: "Metropolitan" },
  { abbrev: "WPG", name: "Winnipeg Jets", conference: "Western", division: "Central" },
];

export function teamLogoUrl(abbrev: string): string {
  return `https://assets.nhle.com/logos/nhl/svg/${abbrev}_light.svg`;
}

// Best-effort slug for Daily Faceoff's /teams/{slug}/line-combinations URLs.
// Verified against the live site for a representative sample (TOR, MTL, STL,
// UTA, SEA, NJD, WSH, CAR, BUF, LAK, SJS, PIT). Override here if a team's
// slug ever doesn't follow the simple "lowercase, strip periods, hyphenate" rule.
const SLUG_OVERRIDES: Record<string, string> = {};

export function dailyFaceoffSlug(team: TeamSeed): string {
  if (SLUG_OVERRIDES[team.abbrev]) return SLUG_OVERRIDES[team.abbrev];
  return team.name
    .toLowerCase()
    .replace(/é/g, "e")
    .replace(/\./g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}
