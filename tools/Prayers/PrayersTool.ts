import Tool from "../../collect/Tool";
import { cyan } from "../../common/colors";
import { writeDataFile } from "../../common/dataFile";
import prayers from "./data/prayers.json";
import lintPrayers from "./Prayers.linter";
import PrayersSchema from "./Prayers.schema";

const prefix = cyan("[Prayers]");

export const PrayersTool: Tool = {
  name: "Prayers",
  description: "Provides the offensive prayers",
  version: "1.0.0",
  needs: [],

  async run() {
    writeDataFile("prayers", PrayersSchema, prayers, prefix);
  },

  async lint() {
    lintPrayers();
  },
};
