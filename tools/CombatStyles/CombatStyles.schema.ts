import { z } from "zod";

export const CombatStyleSchema = z
  .object({
    name: z.string().min(1),
    type: z.enum(["stab", "slash", "crush", "ranged", "magic"]).nullable(),
    stance: z
      .enum([
        "Accurate",
        "Aggressive",
        "Controlled",
        "Defensive",
        "Rapid",
        "Longrange",
        "Autocast",
        "Defensive Autocast",
      ])
      .nullable(),
  })
  .strict();

export const CombatStylesSchema = z.array(
  z
    .object({
      category: z.string().min(1).describe("Weapon category, as used by equipment.g.json"),
      styles: z.array(CombatStyleSchema),
    })
    .strict(),
);

export type CombatStyles = z.infer<typeof CombatStylesSchema>;

export default CombatStylesSchema;
