import Tool from "../../collect/Tool";
import { cyan } from "../../common/colors";
import { writeDataFile } from "../../common/dataFile";
import { buildSpells } from "./buildSpells";
import lintSpells from "./Spells.linter";
import SpellsSchema from "./Spells.schema";

const prefix = cyan("[Spells]");

export const SpellsTool: Tool = {
  name: "Spells",
  description: "Collects the combat spells",
  version: "1.0.0",
  needs: [],

  async run() {
    writeDataFile("spells", SpellsSchema, await buildSpells(prefix), prefix);
  },

  async lint() {
    lintSpells();
  },
};
