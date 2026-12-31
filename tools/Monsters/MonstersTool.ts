import Tool from "../../collect/Tool";
import { cyan } from "../../common/colors";
import { writeDataFile } from "../../common/dataFile";
import { collectMonsters } from "./collectMonsters";
import lintMonsters from "./Monsters.linter";
import MonstersSchema from "./Monsters.schema";

const prefix = cyan("[Monsters]");

export const MonstersTool: Tool = {
  name: "Monsters",
  description: "Collects the combat stats of monsters from the wiki",
  version: "1.0.0",
  needs: [],

  async run() {
    writeDataFile("monsters", MonstersSchema, await collectMonsters(prefix), prefix);
  },

  async lint() {
    lintMonsters();
  },
};
