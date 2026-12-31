import { z } from "zod";
import { SkillSchema } from "../Skills/Skills.schema";

export const SkillBoostSchema = z
  .object({
    skill: SkillSchema,
    base: z.number().int(),
    percent: z.number().int(),
  })
  .strict();

export const BoostSchema = z
  .object({
    name: z.string().min(1),
    boosts: z.array(SkillBoostSchema).describe("base + level * percent / 100, rounded towards zero"),
    conditions: z
      .array(
        z
          .object({
            skill: SkillSchema,
            level: z.number().int().min(1).max(99),
            boosts: z.array(SkillBoostSchema).min(1),
          })
          .strict(),
      )
      .min(1)
      .optional()
      .describe("Boosts that need a level in another skill. Per boosted skill the highest met tier applies"),
  })
  .strict();

export const BoostsSchema = z.array(BoostSchema);

export type Boosts = z.infer<typeof BoostsSchema>;

export default BoostsSchema;
