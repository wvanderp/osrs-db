import overrides from "./data/monsterOverrides.json";
import { Monster } from "./Monsters.schema";
import { BucketRow, fetchBucket, gameIds, list, number, text } from "../../common/wikiBucket";

const NUMBER_FIELDS = {
  attack: "attack_level",
  strength: "strength_level",
  defence: "defence_level",
  magic: "magic_level",
  ranged: "ranged_level",
  hitpoints: "hitpoints",
  attackBonus: "attack_bonus",
  strengthBonus: "strength_bonus",
  magicAttackBonus: "magic_attack_bonus",
  magicDamageBonus: "magic_damage_bonus",
  rangedAttackBonus: "range_attack_bonus",
  rangedStrengthBonus: "range_strength_bonus",
  stabDefence: "stab_defence_bonus",
  slashDefence: "slash_defence_bonus",
  crushDefence: "crush_defence_bonus",
  magicDefence: "magic_defence_bonus",
  lightRangedDefence: "light_range_defence_bonus",
  standardRangedDefence: "standard_range_defence_bonus",
  heavyRangedDefence: "heavy_range_defence_bonus",
  flatArmour: "flat_armour",
  magicResistance: "magic_resistance",
} as const;

const QUERY = (() => {
  const fields = [
    "page_name",
    "page_name_sub",
    "id",
    "combat_level",
    "size",
    "attack_speed",
    "attack_style",
    "max_hit",
    "attribute",
    "slayer_category",
    "slayer_experience",
    "elemental_weakness",
    "elemental_weakness_percent",
    "burn_immune",
    ...Object.values(NUMBER_FIELDS),
  ];
  return (
    `bucket('infobox_monster').select(${fields.map((field) => `'${field}'`).join(",")})` +
    `.where(bucket.Not('Category:Discontinued content'))`
  );
})();

/**
 * States that cannot be attacked, and Challenge Mode rows of the Chambers of Xeric. Those
 * repeat the IDs of the normal rows with scaled stats, so looking a monster up by ID would
 * give scaled stats and a calculator would scale them again.
 */
const SKIPPED_VERSIONS = /Challenge Mode|Asleep|Defeated|Spawn point/;
const SKIPPED_PAGES = /\((historical|PvM Arena)\)$|^(Strong|Weak|Medium|Overcharged) Barrier$|^RuneScape:/i;

const NO_STYLE = /^(none|n\/a|does not attack)$/i;
const ELEMENTS = ["air", "water", "earth", "fire"] as const;

function toMonster(row: BucketRow, ids: number[]): Monster {
  const numbers = Object.fromEntries(
    Object.entries(NUMBER_FIELDS).map(([key, field]) => [key, number(row, field)]),
  ) as Record<keyof typeof NUMBER_FIELDS, number>;

  const weakTo = text(row, "elemental_weakness").toLowerCase();
  const element = ELEMENTS.find((candidate) => candidate === weakTo);
  if (weakTo && weakTo !== "none" && !element) throw new Error(`Unknown element "${weakTo}"`);

  const burn = /weak|normal|strong/i.exec(text(row, "burn_immune"))?.[0].toLowerCase();
  const name = text(row, "page_name");

  const monster: Monster = {
    id: ids[0],
    ids,
    name,
    version: versionOf(row),
    combatLevel: number(row, "combat_level"),
    size: number(row, "size"),
    speed: Math.max(0, number(row, "attack_speed")),
    styles: list(row, "attack_style")
      .flatMap((style) => style.split(/\||<br\s*\/?>/))
      .map((style) => style.trim())
      .filter((style) => style && !NO_STYLE.test(style)),
    maxHit: list(row, "max_hit")[0] ?? null,
    ...numbers,
    attributes: list(row, "attribute"),
    weakness: element ? { element, severity: number(row, "elemental_weakness_percent") } : null,
    burnImmunity: burn === "weak" ? "Weak" : burn === "normal" ? "Normal" : burn === "strong" ? "Strong" : null,
    slayerCategories: list(row, "slayer_category").filter((category) => !/^(none|no)$/i.test(category)),
    slayerExperience: slayerExperienceOf(row),
  };
  const override = overrides.find((entry) => entry.name === name);
  return override ? { ...monster, ...override.values } : monster;
}

/**
 * Awakened bosses give experience, but slayer helmets and black masks do not work on them.
 */
const slayerExperienceOf = (row: BucketRow): number | null =>
  row.slayer_experience === undefined || /Awakened/.test(versionOf(row)) ? null : number(row, "slayer_experience");

const versionOf = (row: BucketRow) => text(row, "page_name_sub").split("#").slice(1).join("#");

export async function collectMonsters(prefix: string): Promise<Monster[]> {
  const rows = await fetchBucket(QUERY, "page_name_sub", prefix);
  const monsters: Monster[] = [];
  const seen = new Set<string>();
  let skipped = 0;

  for (const row of rows) {
    const ids = gameIds(row, "id");
    if (ids.length === 0 || SKIPPED_PAGES.test(text(row, "page_name")) || SKIPPED_VERSIONS.test(versionOf(row))) {
      skipped++;
      continue;
    }
    const monster = toMonster(row, ids);
    const key = JSON.stringify([monster.id, monster.name, monster.version]);
    if (monster.hitpoints === 0 || seen.has(key)) {
      skipped++;
      continue;
    }
    seen.add(key);
    monsters.push(monster);
  }

  console.log(prefix, `Collected ${monsters.length} monsters, skipped ${skipped} rows`);
  return monsters;
}
