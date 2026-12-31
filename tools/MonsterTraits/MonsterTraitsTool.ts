import Tool from "../../collect/Tool";
import { cyan } from "../../common/colors";
import { readDataFile, writeDataFile } from "../../common/dataFile";
import MonstersSchema from "../Monsters/Monsters.schema";
import { buildMonsterTraits } from "./buildMonsterTraits";
import lintMonsterTraits from "./MonsterTraits.linter";
import MonsterTraitsSchema from "./MonsterTraits.schema";

const prefix = cyan("[MonsterTraits]");

export const MonsterTraitsTool: Tool = {
  name: "MonsterTraits",
  description: "Resolves which special combat rules apply to which monsters",
  version: "1.0.0",
  needs: ["Monsters"],

  async run() {
    const monsters = readDataFile("monsters", MonstersSchema);
    writeDataFile("monsterTraits", MonsterTraitsSchema, buildMonsterTraits(monsters), prefix);
  },

  async lint() {
    lintMonsterTraits();
  },
};
