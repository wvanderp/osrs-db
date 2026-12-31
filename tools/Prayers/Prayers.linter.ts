import { cyan } from "../../common/colors";
import { findDuplicates, lintDataFile } from "../../common/dataFile";
import PrayersSchema from "./Prayers.schema";

const prefix = cyan("[Prayers]");

export default function lintPrayers(): void {
  lintDataFile("prayers", PrayersSchema, prefix, (prayers) =>
    findDuplicates("prayer", prayers.map(({ name }) => name)),
  );
}
