// Static team metadata. The NHL's public endpoints don't expose a single
// "list all teams" call with conference/division, so this is seeded from
// /v1/standings/now and kept here rather than re-derived on every run.
// If a franchise relocates/renames (it happens - see UTA), update this list.
//
// primaryColor/secondaryColor were extracted directly from each team's
// official NHL logo SVG (assets.nhle.com/logos/nhl/svg/{ABBREV}_light.svg),
// not guessed or pulled from a third-party color-code site, then picked
// between when a logo had more than two colors. null secondaryColor means
// the logo is effectively monochrome (e.g. TOR, TBL, DET).
export interface TeamSeed {
  abbrev: string;
  name: string;
  conference: "Eastern" | "Western";
  division: string;
  primaryColor: string;
  secondaryColor: string | null;
}

export const TEAMS: TeamSeed[] = [
  { abbrev: "ANA", name: "Anaheim Ducks", conference: "Western", division: "Pacific", primaryColor: "#010101", secondaryColor: "#cf4520" },
  { abbrev: "BOS", name: "Boston Bruins", conference: "Eastern", division: "Atlantic", primaryColor: "#010101", secondaryColor: "#ffb81c" },
  { abbrev: "BUF", name: "Buffalo Sabres", conference: "Eastern", division: "Atlantic", primaryColor: "#003087", secondaryColor: "#ffb81c" },
  { abbrev: "CGY", name: "Calgary Flames", conference: "Western", division: "Pacific", primaryColor: "#c8102e", secondaryColor: "#f1be48" },
  { abbrev: "CAR", name: "Carolina Hurricanes", conference: "Eastern", division: "Metropolitan", primaryColor: "#cd001a", secondaryColor: "#010101" },
  { abbrev: "CHI", name: "Chicago Blackhawks", conference: "Western", division: "Central", primaryColor: "#c8102e", secondaryColor: "#010101" },
  { abbrev: "COL", name: "Colorado Avalanche", conference: "Western", division: "Central", primaryColor: "#862633", secondaryColor: "#236192" },
  { abbrev: "CBJ", name: "Columbus Blue Jackets", conference: "Eastern", division: "Metropolitan", primaryColor: "#041e42", secondaryColor: "#c8102e" },
  { abbrev: "DAL", name: "Dallas Stars", conference: "Western", division: "Central", primaryColor: "#00843d", secondaryColor: "#010101" },
  { abbrev: "DET", name: "Detroit Red Wings", conference: "Eastern", division: "Atlantic", primaryColor: "#c8102e", secondaryColor: null },
  { abbrev: "EDM", name: "Edmonton Oilers", conference: "Western", division: "Pacific", primaryColor: "#00205b", secondaryColor: "#cf4520" },
  { abbrev: "FLA", name: "Florida Panthers", conference: "Eastern", division: "Atlantic", primaryColor: "#c8102e", secondaryColor: "#041e42" },
  { abbrev: "LAK", name: "Los Angeles Kings", conference: "Western", division: "Pacific", primaryColor: "#010101", secondaryColor: "#a2aaad" },
  { abbrev: "MIN", name: "Minnesota Wild", conference: "Western", division: "Central", primaryColor: "#154734", secondaryColor: "#eaaa00" },
  { abbrev: "MTL", name: "Montréal Canadiens", conference: "Eastern", division: "Atlantic", primaryColor: "#a6192e", secondaryColor: "#001e62" },
  { abbrev: "NSH", name: "Nashville Predators", conference: "Western", division: "Central", primaryColor: "#041e42", secondaryColor: "#ffb81c" },
  { abbrev: "NJD", name: "New Jersey Devils", conference: "Eastern", division: "Metropolitan", primaryColor: "#cd001a", secondaryColor: "#010101" },
  { abbrev: "NYI", name: "New York Islanders", conference: "Eastern", division: "Metropolitan", primaryColor: "#003087", secondaryColor: "#fc4c02" },
  { abbrev: "NYR", name: "New York Rangers", conference: "Eastern", division: "Metropolitan", primaryColor: "#0033a0", secondaryColor: "#c8102e" },
  { abbrev: "OTT", name: "Ottawa Senators", conference: "Eastern", division: "Atlantic", primaryColor: "#c8102e", secondaryColor: "#010101" },
  { abbrev: "PHI", name: "Philadelphia Flyers", conference: "Eastern", division: "Metropolitan", primaryColor: "#dc4405", secondaryColor: "#010101" },
  { abbrev: "PIT", name: "Pittsburgh Penguins", conference: "Eastern", division: "Metropolitan", primaryColor: "#010101", secondaryColor: "#ffb81c" },
  { abbrev: "SJS", name: "San Jose Sharks", conference: "Western", division: "Pacific", primaryColor: "#00778b", secondaryColor: "#010101" },
  { abbrev: "SEA", name: "Seattle Kraken", conference: "Western", division: "Pacific", primaryColor: "#041c2c", secondaryColor: "#9cdbd9" },
  { abbrev: "STL", name: "St. Louis Blues", conference: "Western", division: "Central", primaryColor: "#006ac6", secondaryColor: "#ffb81c" },
  { abbrev: "TBL", name: "Tampa Bay Lightning", conference: "Eastern", division: "Atlantic", primaryColor: "#00205b", secondaryColor: null },
  { abbrev: "TOR", name: "Toronto Maple Leafs", conference: "Eastern", division: "Atlantic", primaryColor: "#00205b", secondaryColor: null },
  { abbrev: "UTA", name: "Utah Mammoth", conference: "Western", division: "Central", primaryColor: "#010101", secondaryColor: "#6cace4" },
  { abbrev: "VAN", name: "Vancouver Canucks", conference: "Western", division: "Pacific", primaryColor: "#00205b", secondaryColor: "#97999b" },
  { abbrev: "VGK", name: "Vegas Golden Knights", conference: "Western", division: "Pacific", primaryColor: "#b9975b", secondaryColor: "#010101" },
  { abbrev: "WSH", name: "Washington Capitals", conference: "Eastern", division: "Metropolitan", primaryColor: "#c8102e", secondaryColor: "#041e42" },
  { abbrev: "WPG", name: "Winnipeg Jets", conference: "Western", division: "Central", primaryColor: "#041e42", secondaryColor: "#a6192e" },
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
