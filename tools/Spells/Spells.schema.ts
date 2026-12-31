import { z } from "zod";

export const SpellSchema = z
  .object({
    name: z.string().min(1),
    spellbook: z.enum(["standard", "ancient", "lunar", "arceuus"]),
    element: z.enum(["air", "water", "earth", "fire"]).nullable(),
    level: z.number().int().min(1).max(99).describe("Magic level needed to cast"),
    maxHit: z
      .number()
      .int()
      .nonnegative()
      .describe("Base max hit at the casting level, 0 if it deals no damage or scales with level (Magic Dart)"),
  })
  .strict();

export const SpellsSchema = z.array(SpellSchema);

export type Spells = z.infer<typeof SpellsSchema>;

export default SpellsSchema;
