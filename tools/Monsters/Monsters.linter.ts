import { cyan } from "../../common/colors";
import { findDuplicates, lintDataFile } from "../../common/dataFile";
import MonstersSchema, { Monster } from "./Monsters.schema";

const prefix = cyan("[Monsters]");

export function findProblems(monsters: Monster[]): string[] {
  const problems = findDuplicates("monster", monsters.map(({ id, name, version }) => `${id} ${name}#${version}`));
  for (const { id, ids, name } of monsters) {
    if (ids[0] !== id) problems.push(`${name}: id ${id} is not the first of its ids`);
    problems.push(...findDuplicates(`id of ${name}`, ids));
  }
  return problems;
}

export default function lintMonsters(): void {
  lintDataFile("monsters", MonstersSchema, prefix, findProblems);
}
