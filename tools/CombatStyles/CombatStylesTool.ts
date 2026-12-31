import Tool from "../../collect/Tool";
import { cyan } from "../../common/colors";
import { writeDataFile } from "../../common/dataFile";
import combatStyles from "./data/combatStyles.json";
import lintCombatStyles from "./CombatStyles.linter";
import CombatStylesSchema from "./CombatStyles.schema";

const prefix = cyan("[CombatStyles]");

export const CombatStylesTool: Tool = {
  name: "CombatStyles",
  description: "Provides the combat styles of each weapon category",
  version: "1.0.0",
  needs: [],

  async run() {
    writeDataFile("combatStyles", CombatStylesSchema, combatStyles, prefix);
  },

  async lint() {
    lintCombatStyles();
  },
};
