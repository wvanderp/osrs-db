import fs from "fs";
import path from "path";
import { z } from "zod";
import { cyan, green, red } from "../../common/colors";
import lintWithZod from "../../common/lintWithZod";
import { dataPath } from "../../common/paths";
import BoostsSchema from "./Boosts.schema";
import { isRangedWeapon } from "./buildRules";
import CombatStylesSchema from "./CombatStyles.schema";
import EquipmentSchema from "./Equipment.schema";
import MonstersSchema from "./Monsters.schema";
import MonsterTraitsSchema, { TRAITS } from "./MonsterTraits.schema";
import PrayersSchema from "./Prayers.schema";
import SpellsSchema from "./Spells.schema";
import WeaponAmmoSchema from "./WeaponAmmo.schema";

const prefix = cyan("[Combat]");

const SCHEMAS = {
  equipment: EquipmentSchema,
  monsters: MonstersSchema,
  spells: SpellsSchema,
  combatStyles: CombatStylesSchema,
  prayers: PrayersSchema,
  boosts: BoostsSchema,
  weaponAmmo: WeaponAmmoSchema,
  monsterTraits: MonsterTraitsSchema,
};

type Outputs = { [K in keyof typeof SCHEMAS]: z.infer<(typeof SCHEMAS)[K]> };

const fileOf = (name: string) => path.join(dataPath, `${name}.g.json`);

function duplicates(values: (string | number)[]): (string | number)[] {
  const seen = new Set<string | number>();
  return values.filter((value) => seen.size === seen.add(value).size);
}

/** Checks between and within the files that a schema cannot express. */
export function findProblems(data: Outputs): string[] {
  const problems: string[] = [];
  const unique = (what: string, values: (string | number)[]) => {
    for (const value of duplicates(values)) problems.push(`Duplicate ${what}: ${value}`);
  };

  unique("equipment id", data.equipment.map(({ id }) => id));
  unique("monster", data.monsters.map(({ id, name, version }) => `${id} ${name}#${version}`));
  unique("spell", data.spells.map(({ name }) => name));
  unique("combat style category", data.combatStyles.map(({ category }) => category));
  unique("prayer", data.prayers.map(({ name }) => name));
  unique("boost", data.boosts.map(({ name }) => name));
  unique("weapon in weaponAmmo", data.weaponAmmo.map(({ weaponId }) => weaponId));
  unique("trait", data.monsterTraits.map(({ trait }) => trait));

  const items = new Map(data.equipment.map((item) => [item.id, item]));
  const categories = new Set(data.combatStyles.map(({ category }) => category));
  for (const { id, name, slot, category, speed, variantOf } of data.equipment) {
    if (variantOf !== null) {
      const base = items.get(variantOf);
      if (!base) problems.push(`${name} (${id}) is a variant of unknown item ${variantOf}`);
      else if (base.variantOf !== null) problems.push(`${name} (${id}) is a variant of variant ${variantOf}`);
      if (variantOf === id) problems.push(`${name} (${id}) is a variant of itself`);
    }
    if (category !== null && !categories.has(category)) {
      problems.push(`${name} (${id}) has unknown category ${category}`);
    }
    if (slot !== "Weapon" && slot !== "Two-handed" && (category !== null || speed !== null)) {
      problems.push(`${name} (${id}) is not a weapon but has a category or speed`);
    }
  }

  const withAmmo = new Set(data.weaponAmmo.map(({ weaponId }) => weaponId));
  for (const item of data.equipment) {
    if (isRangedWeapon(item) && !withAmmo.has(item.id)) problems.push(`${item.name} (${item.id}) has no ammo entry`);
  }
  for (const { weaponId, ammoIds } of data.weaponAmmo) {
    if (!items.has(weaponId)) problems.push(`weaponAmmo has unknown weapon ${weaponId}`);
    unique(`ammo of weapon ${weaponId}`, ammoIds);
    for (const ammoId of ammoIds) {
      if (items.get(ammoId)?.slot !== "Ammunition") problems.push(`Ammo ${ammoId} of ${weaponId} is not an ammo item`);
    }
  }

  const monsterIds = new Set(data.monsters.flatMap(({ ids }) => ids));
  for (const { id, ids, name } of data.monsters) {
    if (ids[0] !== id) problems.push(`${name}: id ${id} is not the first of its ids`);
    unique(`id of ${name}`, ids);
  }
  for (const { trait, monsterIds: ids } of data.monsterTraits) {
    unique(`monster of ${trait}`, ids);
    for (const id of ids) if (!monsterIds.has(id)) problems.push(`Trait ${trait} has unknown monster ${id}`);
  }
  const present = new Set(data.monsterTraits.map(({ trait }) => trait));
  for (const trait of TRAITS) if (!present.has(trait)) problems.push(`Trait ${trait} is missing`);

  return problems;
}

/** Returns whether all files are valid. */
export default function lintCombat(): boolean {
  const valid = Object.entries(SCHEMAS).map(([name, schema]) => lintWithZod(fileOf(name), schema, { prefix }));
  if (valid.includes(false)) return false;

  const data = Object.fromEntries(
    Object.keys(SCHEMAS).map((name) => [name, JSON.parse(fs.readFileSync(fileOf(name), "utf8"))]),
  ) as Outputs;
  const problems = findProblems(data);
  for (const problem of problems) console.error(prefix, red(problem));
  if (problems.length === 0) console.log(prefix, green("All combat data is valid"));
  return problems.length === 0;
}
