import { cyan } from "../../common/colors";
import { findDuplicates, lintDataFile, readDataFile } from "../../common/dataFile";
import MonstersSchema, { Monster } from "../Monsters/Monsters.schema";
import MonsterTraitsSchema, { MonsterTraits, TRAITS } from "./MonsterTraits.schema";

const prefix = cyan("[MonsterTraits]");

export function findProblems(monsterTraits: MonsterTraits, monsters: Monster[]): string[] {
  const problems = findDuplicates("trait", monsterTraits.map(({ trait }) => trait));
  const known = new Set(monsters.flatMap(({ ids }) => ids));
  for (const { trait, monsterIds } of monsterTraits) {
    problems.push(...findDuplicates(`monster of ${trait}`, monsterIds));
    for (const id of monsterIds) if (!known.has(id)) problems.push(`Trait ${trait} has unknown monster ${id}`);
  }
  const present = new Set(monsterTraits.map(({ trait }) => trait));
  for (const trait of TRAITS) if (!present.has(trait)) problems.push(`Trait ${trait} is missing`);
  return problems;
}

export default function lintMonsterTraits(): void {
  lintDataFile("monsterTraits", MonsterTraitsSchema, prefix, (monsterTraits) =>
    findProblems(monsterTraits, readDataFile("monsters", MonstersSchema)),
  );
}
