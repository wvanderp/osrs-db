import { EquipmentItem } from "../Equipment/Equipment.schema";
import ammoRules from "./data/weaponAmmo.json";
import { WeaponAmmo } from "./WeaponAmmo.schema";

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
