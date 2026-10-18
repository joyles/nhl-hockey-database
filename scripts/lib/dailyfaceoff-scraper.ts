import * as cheerio from "cheerio";

export interface ScrapedAssignment {
  playerName: string;
  unitType: string;
}

const HEADINGS = {
  forwards: "Forwards",
  defense: "Defensive Pairings",
  pp1: "1st Powerplay Unit",
  pp2: "2nd Powerplay Unit",
  pk1: "1st Penalty Kill Unit",
  pk2: "2nd Penalty Kill Unit",
} as const;

const KNOWN_HEADINGS: Set<string> = new Set(Object.values(HEADINGS));
const FORWARD_SLOTS = ["LW", "C", "RW"];

// Daily Faceoff wraps each line/pair in its own sibling div rather than one
// flat grid per section, so sibling-walking undercounts. Instead, walk every
// heading and player-link node in document order and bucket player links
// under whichever heading came most recently - that's robust to however the
// rows are wrapped. Player IDs in the href are Daily Faceoff's own and don't
// correspond to NHL player IDs, so the caller matches names against our
// Player table (scoped to the team being scraped).
export function parseLineCombinations(html: string): ScrapedAssignment[] {
  const $ = cheerio.load(html);
  const results: ScrapedAssignment[] = [];

  let currentHeading: string | null = null;
  const counters: Record<string, number> = {};

  const nodes = $('span.text-3xl, a[href*="/players/news/"]').toArray();
  for (const node of nodes) {
    const $node = $(node);

    if (node.tagName === "span") {
      const text = $node.text().trim();
      currentHeading = KNOWN_HEADINGS.has(text) ? text : null;
      continue;
    }

    if (!currentHeading) continue;
    const alt = $node.find("img[alt]").attr("alt")?.trim();
    if (!alt) continue;

    const i = counters[currentHeading] ?? 0;
    counters[currentHeading] = i + 1;

    switch (currentHeading) {
      case HEADINGS.forwards: {
        const line = Math.floor(i / 3) + 1;
        const slot = FORWARD_SLOTS[i % 3];
        results.push({ playerName: alt, unitType: `F${line}-${slot}` });
        break;
      }
      case HEADINGS.defense: {
        const pair = Math.floor(i / 2) + 1;
        const slot = i % 2 === 0 ? "L" : "R";
        results.push({ playerName: alt, unitType: `D${pair}-${slot}` });
        break;
      }
      case HEADINGS.pp1:
        results.push({ playerName: alt, unitType: "PP1" });
        break;
      case HEADINGS.pp2:
        results.push({ playerName: alt, unitType: "PP2" });
        break;
      case HEADINGS.pk1:
        results.push({ playerName: alt, unitType: "PK1" });
        break;
      case HEADINGS.pk2:
        results.push({ playerName: alt, unitType: "PK2" });
        break;
    }
  }

  return results;
}

export function normalizeName(name: string): string {
  return name
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "") // strip accents
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}
