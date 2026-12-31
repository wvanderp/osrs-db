import { z } from "zod";

export const MonsterSchema = z
  .object({
    id: z.number().int().nonnegative().describe("First NPC ID. Not unique: phases can share an ID"),
    ids: z.array(z.number().int().nonnegative()).min(1).describe("All NPC IDs with these stats"),
    name: z.string().min(1),
    version: z.string().describe("The version on the wiki page, empty if there is only one"),
    combatLevel: z.number().int().nonnegative().describe("0 if the monster has no combat level"),
    size: z.number().int().nonnegative().describe("0 if unknown"),
    speed: z.number().int().nonnegative().describe("Attack speed in ticks, 0 if it does not attack or is unknown"),
    styles: z.array(z.string().min(1)).describe("Attack styles, empty if it does not attack or is unknown"),
    maxHit: z.string().min(1).nullable().describe("First max hit listed on the wiki, may contain text"),
    attack: z.number().int().nonnegative(),
    strength: z.number().int().nonnegative(),
    defence: z.number().int().nonnegative(),
    magic: z.number().int().nonnegative(),
    ranged: z.number().int().nonnegative(),
    hitpoints: z.number().int().positive(),
    attackBonus: z.number().int(),
    strengthBonus: z.number().int(),
    magicAttackBonus: z.number().int(),
    magicDamageBonus: z.number().int(),
    rangedAttackBonus: z.number().int(),
    rangedStrengthBonus: z.number().int(),
    stabDefence: z.number().int(),
    slashDefence: z.number().int(),
    crushDefence: z.number().int(),
    magicDefence: z.number().int(),
    lightRangedDefence: z.number().int(),
    standardRangedDefence: z.number().int(),
    heavyRangedDefence: z.number().int(),
    flatArmour: z.number().int(),
    magicResistance: z.number().int().describe("Reduces each magic hit, like flat armour does for other hits"),
    attributes: z.array(z.string().min(1)).describe('Monster attributes, e.g. "demon"'),
    weakness: z
      .object({
        element: z.enum(["air", "water", "earth", "fire"]),
        severity: z.number().int().nonnegative().describe("Percentage"),
      })
      .strict()
      .nullable(),
    burnImmunity: z.enum(["Weak", "Normal", "Strong"]).nullable(),
    slayerCategories: z.array(z.string().min(1)),
    slayerExperience: z
      .number()
      .nonnegative()
      .nullable()
      .describe("Slayer experience on task. Null if slayer helmets do not work on it, 0 if they do but the amount is unknown"),
  })
  .strict();

export type Monster = z.infer<typeof MonsterSchema>;

export const MonstersSchema = z.array(MonsterSchema);

export default MonstersSchema;
