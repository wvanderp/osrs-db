import { Availability } from "./Equipment.schema";
import { fetchPagesInCategory } from "../../common/wikiBucket";
import rules from "./data/availability.json";

const matchesAny = (value: string, patterns: string[]) =>
  patterns.some((pattern) => new RegExp(pattern, "i").test(value));

export interface AvailabilityInput {
  name: string;
  version: string;
  removed: boolean;
}

/**
 * Build a function that tells where an item can be used.
 *
 * Wiki categories are the main signal. Categories that mix rewards with activity-only
 * items are narrowed down by the page name lists in data/availability.json.
 */
export async function createAvailabilityResolver(
  prefix: string,
): Promise<(item: AvailabilityInput) => Availability> {
  const pagesOf = async (categories: string[]) => {
    const pages = new Set<string>();
    for (const category of categories) {
      for (const page of await fetchPagesInCategory("infobox_item", category, prefix)) pages.add(page);
    }
    return pages;
  };

  const beta = await pagesOf(rules.beta.categories);
  const league = await pagesOf(rules.league.categories);
  const deadman = await pagesOf(rules.deadman.categories);
  const discontinued = await pagesOf(rules.discontinued.categories);
  const gauntlet = await pagesOf(rules.gauntlet.categories);
  const minigame = await pagesOf(rules.minigame.categories);

  // The order matters: an item of a past league is both a league item and discontinued.
  return ({ name, version, removed }) => {
    if (beta.has(name) || matchesAny(name, rules.beta.pages)) return "beta";
    if (league.has(name) && !matchesAny(name, rules.league.rewardPages)) return "league";
    if (deadman.has(name) || version === "Deadman Mode") return "deadman";
    if (matchesAny(name, rules.bountyHunter.pages)) return "bountyHunter";
    if (discontinued.has(name) || removed) return "discontinued";
    if (matchesAny(name, rules.raid.pages)) return "raid";
    if (gauntlet.has(name) && !matchesAny(name, rules.gauntlet.rewardPages)) return "minigame";
    if (minigame.has(name) || matchesAny(name, rules.minigame.pages)) return "minigame";
    return "standard";
  };
}
