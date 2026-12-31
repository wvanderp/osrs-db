import fs from "fs";
import path from "path";
import { z } from "zod";
import { green, red } from "./colors";
import formatJson from "./formatJson";
import lintWithZod from "./lintWithZod";
import { dataPath } from "./paths";

const fileOf = (name: string) => path.join(dataPath, `${name}.g.json`);

/** Read data/{name}.g.json, the output of a tool. Throws when it is missing or invalid. */
export function readDataFile<T extends z.ZodType>(name: string, schema: T): z.infer<T> {
  return schema.parse(JSON.parse(fs.readFileSync(fileOf(name), "utf8")));
}

/** Validate the entries and write them to data/{name}.g.json. */
export function writeDataFile(name: string, schema: z.ZodArray, data: unknown, prefix: string): void {
  const entries = schema.parse(data);
  fs.writeFileSync(fileOf(name), formatJson(entries));
  console.log(prefix, green(`Wrote ${entries.length} entries to data/${name}.g.json`));
}

/**
 * Lint data/{name}.g.json with its schema, then with checks that a schema cannot express.
 * Stops the process when there is a problem.
 */
export function lintDataFile<T extends z.ZodType>(
  name: string,
  schema: T,
  prefix: string,
  findProblems: (data: z.infer<T>) => string[],
): void {
  if (!lintWithZod(fileOf(name), schema, { prefix })) process.exit(1);
  const problems = findProblems(readDataFile(name, schema));
  for (const problem of problems) console.error(prefix, red(problem));
  if (problems.length > 0) process.exit(1);
  console.log(prefix, green(`${name}.g.json is valid`));
}

/** A problem for every value that occurs more than once. */
export function findDuplicates(what: string, values: (string | number)[]): string[] {
  const seen = new Set<string | number>();
  return values
    .filter((value) => seen.size === seen.add(value).size)
    .map((value) => `Duplicate ${what}: ${value}`);
}
