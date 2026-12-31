import { cyan } from "../../common/colors";
import { findDuplicates, lintDataFile } from "../../common/dataFile";
import CombatStylesSchema from "./CombatStyles.schema";

const prefix = cyan("[CombatStyles]");

export default function lintCombatStyles(): void {
  lintDataFile("combatStyles", CombatStylesSchema, prefix, (combatStyles) =>
    findDuplicates("combat style category", combatStyles.map(({ category }) => category)),
  );
}
