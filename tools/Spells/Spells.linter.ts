import { cyan } from "../../common/colors";
import { findDuplicates, lintDataFile } from "../../common/dataFile";
import SpellsSchema from "./Spells.schema";

const prefix = cyan("[Spells]");

export default function lintSpells(): void {
  lintDataFile("spells", SpellsSchema, prefix, (spells) =>
    findDuplicates("spell", spells.map(({ name }) => name)),
  );
}
