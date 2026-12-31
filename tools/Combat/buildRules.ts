import ammoRules from "./data/weaponAmmo.json";
import spellFacts from "./data/spells.json";
import traitRules from "./data/monsterTraits.json";
import { EquipmentItem } from "./Equipment.schema";
import { Monster } from "./Monsters.schema";
import { MonsterTraits, MonsterTraitsSchema } from "./MonsterTraits.schema";
import { Spells, SpellsSchema } from "./Spells.schema";
import { WeaponAmmo } from "./WeaponAmmo.schema";
import { fetchBucket, text } from "./wiki";

/** Combine the curated spell facts with the level and spellbook from the wiki. */
export async function buildSpells(prefix: string): Promise<Spells> {
  const rows = await fetchBucket("bucket('infobox_spell').select('page_name','json')", "page_name", prefix);
  const infoboxes = new Map(rows.map((row) => [text(row, "page_name"), JSON.parse(text(row, "json") || "{}")]));

  return SpellsSchema.parse(
    spellFacts.map(({ name, element, maxHit }) => {
      const infobox = infoboxes.get(name);
      if (!infobox) throw new Error(`Spell "${name}" is not on the wiki`);
      const spellbook = String(infobox.spellbook).toLowerCase();
      return {
        name,
        spellbook: spellbook === "normal" ? "standard" : spellbook,
        element,
        level: Number(infobox.level),
        maxHit,
      };
    }),
  );
}

const RANGED_CATEGORIES = new Set(["Bow", "Crossbow", "Salamander", ...ammoRules.noAmmoCategories]);

export const isRangedWeapon = (item: EquipmentItem) =>
  item.category !== null && RANGED_CATEGORIES.has(item.category);

const LAST_MAN_STANDING = " (Last Man Standing)";

/** Resolve the ammo rules, which use wiki page names, to item IDs. */
export function buildWeaponAmmo(equipment: EquipmentItem[]): WeaponAmmo {
  const idsByName = new Map<string, number[]>();
  for (const { name, id } of equipment) idsByName.set(name, [...(idsByName.get(name) ?? []), id]);

  const idsOf = (name: string): number[] => {
    const ids = idsByName.get(name);
    if (!ids) throw new Error(`Ammo "${name}" is not in the equipment data`);
    return [...ids, ...(idsByName.get(name + LAST_MAN_STANDING) ?? [])];
  };

  const ladders: Record<string, { tier: string; ammo: string[] }[]> = ammoRules.ladders;
  const rules = new Map<string, number[]>(ammoRules.noAmmoWeapons.map((name) => [name, []]));
  for (const rule of ammoRules.weapons) {
    if (rules.has(rule.weapon)) throw new Error(`"${rule.weapon}" has two ammo rules`);
    let names = rule.ammo;
    if (!names) {
      const ladder = ladders[rule.ladder!];
      const top = ladder.findIndex(({ tier }) => tier === rule.upTo);
      if (top === -1) throw new Error(`Unknown ammo tier "${rule.upTo}" for ${rule.weapon}`);
      names = ladder.slice(0, top + 1).flatMap(({ ammo }) => ammo);
    }
    rules.set(rule.weapon, names.flatMap(idsOf).sort((a, b) => a - b));
  }

  const weapons = equipment.filter(isRangedWeapon);
  return weapons.map((weapon) => {
    if (ammoRules.noAmmoCategories.includes(weapon.category!)) return { weaponId: weapon.id, ammoIds: [] };
    const ammoIds = rules.get(weapon.name) ?? rules.get(weapon.name.replace(LAST_MAN_STANDING, ""));
    if (!ammoIds) throw new Error(`No ammo rule for "${weapon.name}", add it to data/weaponAmmo.json`);
    return { weaponId: weapon.id, ammoIds };
  });
}

/** "Page" matches every version, "Page#Version" one version. "*" matches any text. */
function selectorToRegex(selector: string): RegExp {
  const pattern = selector.includes("#") || selector.includes("*") ? selector : `${selector}#*`;
  const escaped = pattern.split("*").map((part) => part.replace(/[.+?^${}()|[\]\\]/g, "\\$&"));
  return new RegExp(`^${escaped.join(".*")}$`);
}

/** Resolve the monster selectors of the traits to NPC IDs. */
export function buildMonsterTraits(monsters: Monster[]): MonsterTraits {
  const known = new Set(monsters.flatMap(({ ids }) => ids));

  return MonsterTraitsSchema.parse(
    traitRules.map(({ trait, description, monsters: selectors = [], ids = [], phases }) => {
      const excluded = selectors.filter((s) => s.startsWith("!")).map((s) => selectorToRegex(s.slice(1)));
      const found = new Set<number>(ids);
      for (const id of ids) if (!known.has(id)) throw new Error(`Trait ${trait}: unknown monster ID ${id}`);

      for (const selector of selectors.filter((s) => !s.startsWith("!"))) {
        const regex = selectorToRegex(selector);
        const matches = monsters.filter(({ name, version }) => regex.test(`${name}#${version}`));
        if (matches.length === 0) throw new Error(`Trait ${trait}: "${selector}" matches no monster`);
        for (const { name, version, ids: monsterIds } of matches) {
          if (excluded.some((exclude) => exclude.test(`${name}#${version}`))) continue;
          monsterIds.forEach((id) => found.add(id));
        }
      }
      return { trait, description, monsterIds: [...found].sort((a, b) => a - b), ...(phases && { phases }) };
    }),
  );
}
