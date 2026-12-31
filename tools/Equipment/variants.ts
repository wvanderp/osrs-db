import { EquipmentItem } from "./Equipment.schema";
import rules from "./data/variants.json";

/** Wiki versions that change how an item works even when its bonuses stay the same. */
const FUNCTIONAL_VERSION =
  /poison|charged|activ|broken|empty|full|lit$|inert|recoil|focused|enchanted|deadman|inside|outside/i;

/** Versions to prefer as the base item, best first. */
const BASE_VERSIONS = ["", "Normal", "Undamaged", "Regular", "Restored", "Nightmare Zone", "New", "Untrimmed"];

const chargesOf = (version: string): number | null => {
  const match = /^\(?i?t?(\d+)\)?(?:\/\d+)?$/.exec(version);
  return match ? Number(match[1]) : null;
};

/** Everything a combat calculator reads. Items only count as variants when all of it is equal. */
const statKey = (item: EquipmentItem): string => {
  const { id, name, version, members, variantOf, availability, ...stats } = item;
  return JSON.stringify(stats);
};

/** The version on the same page that the given version is a cosmetic or degraded form of. */
function baseVersion(item: EquipmentItem, page: EquipmentItem[]): EquipmentItem | undefined {
  const find = (version: string) => page.find((other) => other.version === version);
  const { name, version } = item;

  // Some pages repeat a version for every place the item can be imbued.
  const first = find(version)!;
  if (first !== item) return first;
  if (find("Undamaged")) return find("Undamaged");
  // The combat bonus of a black mask does not need charges.
  if (/^Black mask/.test(name) && find("(10)")) return find("(10)");
  if (/locked/i.test(version)) {
    if (/uncharged/i.test(version)) return find("Uncharged");
    if (/charged/i.test(version)) return find("Charged");
    return find("Normal") ?? find("");
  }
  if (rules.teleportJewellery.includes(name) && find("Uncharged")) return find("Uncharged");
  if (chargesOf(version) !== null) {
    return page
      .filter((other) => chargesOf(other.version) !== null)
      .sort((a, b) => chargesOf(b.version)! - chargesOf(a.version)!)[0];
  }
  if (FUNCTIONAL_VERSION.test(version)) return undefined;
  for (const preferred of BASE_VERSIONS) {
    const base = find(preferred);
    if (base) return base;
  }
  return page.find((other) => !FUNCTIONAL_VERSION.test(other.version) && chargesOf(other.version) === null);
}

/** Set variantOf on every item that is functionally identical to a base item. */
export function assignVariants(items: EquipmentItem[]): void {
  const pages = new Map<string, EquipmentItem[]>();
  for (const item of items) {
    const key = item.name.toLowerCase();
    pages.set(key, [...(pages.get(key) ?? []), item]);
  }

  const isVariantOf = (item: EquipmentItem, base: EquipmentItem | undefined): base is EquipmentItem =>
    base !== undefined &&
    base !== item &&
    (base.availability === "standard" || base.availability === item.availability) &&
    statKey(base) === statKey(item);

  const findBase = (item: EquipmentItem): EquipmentItem | undefined => {
    const samePage = baseVersion(item, pages.get(item.name.toLowerCase())!);
    if (isVariantOf(item, samePage)) return samePage;

    for (const [pattern, replacement] of rules.recolours) {
      const regex = new RegExp(pattern, "i");
      if (!regex.test(item.name)) continue;
      const page = pages.get(item.name.replace(regex, replacement).trim().toLowerCase());
      if (!page || page.includes(item)) continue;
      const sameVersion = page.find((other) => other.version === item.version);
      const candidates = [sameVersion, ...BASE_VERSIONS.map((v) => page.find((other) => other.version === v))];
      // A charged recolour is a variant of the charged base, never of the uncharged one.
      if (!sameVersion && !FUNCTIONAL_VERSION.test(item.version)) candidates.push(page[0]);
      const base = candidates.find((candidate) => isVariantOf(item, candidate));
      if (base) return base;
    }
    return undefined;
  };

  const bases = new Map(items.map((item) => [item, findBase(item)]));
  for (const item of items) {
    const seen = new Set([item]);
    let root = item;
    for (let next = bases.get(root); next; next = bases.get(next)) {
      if (seen.has(next)) throw new Error(`Variant loop at ${item.name}#${item.version}`);
      seen.add(next);
      root = next;
    }
    item.variantOf = root === item ? null : root.id;
  }
}
