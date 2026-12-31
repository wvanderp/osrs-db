import Tool from "../../collect/Tool";
import { cyan } from "../../common/colors";
import { writeDataFile } from "../../common/dataFile";
import boosts from "./data/boosts.json";
import lintBoosts from "./Boosts.linter";
import BoostsSchema from "./Boosts.schema";

const prefix = cyan("[Boosts]");

export const BoostsTool: Tool = {
  name: "Boosts",
  description: "Provides potions and other stat boosts",
  version: "1.0.0",
  needs: [],

  async run() {
    writeDataFile("boosts", BoostsSchema, boosts, prefix);
  },

  async lint() {
    lintBoosts();
  },
};
