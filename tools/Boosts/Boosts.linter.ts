import { cyan } from "../../common/colors";
import { findDuplicates, lintDataFile } from "../../common/dataFile";
import BoostsSchema from "./Boosts.schema";

const prefix = cyan("[Boosts]");

export default function lintBoosts(): void {
  lintDataFile("boosts", BoostsSchema, prefix, (boosts) =>
    findDuplicates("boost", boosts.map(({ name }) => name)),
  );
}
