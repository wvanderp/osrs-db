import { Monster } from "../Monsters/Monsters.schema";
import traitRules from "./data/monsterTraits.json";
import { MonsterTraits, MonsterTraitsSchema } from "./MonsterTraits.schema";

/** "Page" matches every version, "Page#Version" one version. "*" matches any text. */
function selectorToRegex(selector: string): RegExp {
  const pattern = selector.includes("#") || selector.includes("*") ? selector : `${selector}#*`;
  const escaped = pattern.split("*").map((part) => part.replace(/[.+?^${}()|[\]\\]/g, "\\$&"));
  return new RegExp(`^${escaped.join(".*")}$`);
}

/** Resolve the monster selectors of the traits to NPC IDs. */
export function buildMonsterTraits(monsters: Monster[]): MonsterTraits {
  const known = new Set(monsters.flatMap(({ ids }) => ids));

  return MonsterTraitsSchema.parse(
    traitRules.map(({ trait, description, monsters: selectors = [], ids = [], phases }) => {
      const excluded = selectors.filter((s) => s.startsWith("!")).map((s) => selectorToRegex(s.slice(1)));
      const found = new Set<number>(ids);
      for (const id of ids) if (!known.has(id)) throw new Error(`Trait ${trait}: unknown monster ID ${id}`);

      for (const selector of selectors.filter((s) => !s.startsWith("!"))) {
        const regex = selectorToRegex(selector);
        const matches = monsters.filter(({ name, version }) => regex.test(`${name}#${version}`));
        if (matches.length === 0) throw new Error(`Trait ${trait}: "${selector}" matches no monster`);
        for (const { name, version, ids: monsterIds } of matches) {
          if (excluded.some((exclude) => exclude.test(`${name}#${version}`))) continue;
          monsterIds.forEach((id) => found.add(id));
        }
      }
      return { trait, description, monsterIds: [...found].sort((a, b) => a - b), ...(phases && { phases }) };
    }),
  );
}
