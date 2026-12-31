import { cyan } from "../../common/colors";
import { findDuplicates, lintDataFile, readDataFile } from "../../common/dataFile";
import EquipmentSchema, { EquipmentItem } from "../Equipment/Equipment.schema";
import { isRangedWeapon } from "./buildWeaponAmmo";
import WeaponAmmoSchema, { WeaponAmmo } from "./WeaponAmmo.schema";

const prefix = cyan("[WeaponAmmo]");

export function findProblems(weaponAmmo: WeaponAmmo, equipment: EquipmentItem[]): string[] {
  const problems = findDuplicates("weapon", weaponAmmo.map(({ weaponId }) => weaponId));
  const items = new Map(equipment.map((item) => [item.id, item]));
  const withAmmo = new Set(weaponAmmo.map(({ weaponId }) => weaponId));
  for (const item of equipment) {
    if (isRangedWeapon(item) && !withAmmo.has(item.id)) problems.push(`${item.name} (${item.id}) has no ammo entry`);
  }
  for (const { weaponId, ammoIds } of weaponAmmo) {
    if (!items.has(weaponId)) problems.push(`Unknown weapon ${weaponId}`);
    problems.push(...findDuplicates(`ammo of weapon ${weaponId}`, ammoIds));
    for (const ammoId of ammoIds) {
      if (items.get(ammoId)?.slot !== "Ammunition") problems.push(`Ammo ${ammoId} of ${weaponId} is not an ammo item`);
    }
  }
  return problems;
}

export default function lintWeaponAmmo(): void {
  lintDataFile("weaponAmmo", WeaponAmmoSchema, prefix, (weaponAmmo) =>
    findProblems(weaponAmmo, readDataFile("equipment", EquipmentSchema)),
  );
}
