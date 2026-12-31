import Tool from "../../collect/Tool";
import { cyan } from "../../common/colors";
import { readDataFile, writeDataFile } from "../../common/dataFile";
import CombatStylesSchema from "../CombatStyles/CombatStyles.schema";
import { collectEquipment } from "./collectEquipment";
import lintEquipment from "./Equipment.linter";
import EquipmentSchema from "./Equipment.schema";

const prefix = cyan("[Equipment]");

export const EquipmentTool: Tool = {
  name: "Equipment",
  description: "Collects the bonuses, variants and availability of equipment from the wiki",
  version: "1.0.0",
  needs: ["CombatStyles"],

  async run() {
    const combatStyles = readDataFile("combatStyles", CombatStylesSchema);
    writeDataFile("equipment", EquipmentSchema, await collectEquipment(combatStyles, prefix), prefix);
  },

  async lint() {
    lintEquipment();
  },
};
