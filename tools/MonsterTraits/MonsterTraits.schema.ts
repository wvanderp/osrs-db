import { z } from "zod";

export const TRAITS = [
  "toa", "toa-path", "toa-warden-core", "toa-warden-p2", "toa-kephri-overlord",
  "tob", "tob-entry", "verzik-p1",
  "cox-tekton", "cox-guardian", "cox-olm-head", "cox-olm-melee-hand", "cox-olm-mage-hand",
  "cox-glowing-crystal", "cox-ice-demon", "cox-magic-is-defensive", "cox-singles-scaling",
  "nightmare-totem", "magic-defence-uses-defence",
  "immune-melee", "immune-melee-except-salamander", "immune-ranged", "immune-magic",
  "vespula", "zulrah", "guaranteed-accuracy", "one-hit",
  "always-max-melee", "always-max-ranged", "always-max-magic",
  "titan-boss", "titan-elemental", "yama", "yama-void-flare", "tormented-demon", "araxxor",
  "hueycoatl-tail", "hueycoatl-pillar", "abyssal-sire-transition",
  "infinite-health", "eclipse-moon", "scurrius-rat",
  "doom-of-mokhaiotl", "maggot-king", "mad-angel", "bork", "ocellus-phase-3",
  "toa-fixed-hitpoints", "tanglefoot", "xarth-corpse", "dreadnoth-jelly",
  "freeze-threshold-140", "freeze-threshold-75",
] as const;

export const MonsterTraitSchema = z
  .object({
    trait: z.enum(TRAITS),
    description: z.string().min(1),
    monsterIds: z.array(z.number().int().nonnegative()).min(1),
    phases: z.array(z.string().min(1)).min(2).optional().describe("Selectable phases of the fight"),
  })
  .strict();

export const MonsterTraitsSchema = z.array(MonsterTraitSchema);

export type MonsterTraits = z.infer<typeof MonsterTraitsSchema>;

export default MonsterTraitsSchema;
