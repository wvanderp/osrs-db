import fs from "fs";
import path from "path";
import { dataPath } from "./paths";
import { cyan } from "./colors";

const MIB = 1024 * 1024;
// GitHub rejects files over 100 MiB, so stop before a push can fail.
const MAX_FILE_SIZE = 95 * MIB;

/**
 * Throws when a file in the data directory is too large to be pushed to GitHub.
 */
export default function checkDataFileSizes(directory: string = dataPath) {
  const tooLarge = fs
    .readdirSync(directory)
    .map((name) => ({ name, size: fs.statSync(path.join(directory, name)).size }))
    .filter(({ size }) => size > MAX_FILE_SIZE);

  if (tooLarge.length > 0) {
    const list = tooLarge
      .map(({ name, size }) => `${name} (${(size / MIB).toFixed(1)} MiB)`)
      .join(", ");
    throw new Error(
      `Data files over ${MAX_FILE_SIZE / MIB} MiB: ${list}. GitHub rejects files over 100 MiB; split them or shrink their format.`,
    );
  }
  console.log(`${cyan("[checkDataFileSizes]")} All data files are small enough for GitHub`);
}
