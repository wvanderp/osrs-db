import { cyan } from "../../common/colors";
import { findDuplicates, lintDataFile, readDataFile } from "../../common/dataFile";
import CombatStylesSchema, { CombatStyles } from "../CombatStyles/CombatStyles.schema";
import EquipmentSchema, { EquipmentItem } from "./Equipment.schema";

const prefix = cyan("[Equipment]");

export function findProblems(equipment: EquipmentItem[], combatStyles: CombatStyles): string[] {
  const problems = findDuplicates("equipment id", equipment.map(({ id }) => id));
  const items = new Map(equipment.map((item) => [item.id, item]));
  const categories = new Set(combatStyles.map(({ category }) => category));
  for (const { id, name, slot, category, speed, variantOf } of equipment) {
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
  return problems;
}

export default function lintEquipment(): void {
  lintDataFile("equipment", EquipmentSchema, prefix, (equipment) =>
    findProblems(equipment, readDataFile("combatStyles", CombatStylesSchema)),
  );
}
