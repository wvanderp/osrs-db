import Tool from "../../collect/Tool";
import { cyan } from "../../common/colors";
import { readDataFile, writeDataFile } from "../../common/dataFile";
import EquipmentSchema from "../Equipment/Equipment.schema";
import { buildWeaponAmmo } from "./buildWeaponAmmo";
import lintWeaponAmmo from "./WeaponAmmo.linter";
import WeaponAmmoSchema from "./WeaponAmmo.schema";

const prefix = cyan("[WeaponAmmo]");

export const WeaponAmmoTool: Tool = {
  name: "WeaponAmmo",
  description: "Resolves which ammo each ranged weapon can fire",
  version: "1.0.0",
  needs: ["Equipment"],

  async run() {
    const equipment = readDataFile("equipment", EquipmentSchema);
    writeDataFile("weaponAmmo", WeaponAmmoSchema, buildWeaponAmmo(equipment), prefix);
  },

  async lint() {
    lintWeaponAmmo();
  },
};
