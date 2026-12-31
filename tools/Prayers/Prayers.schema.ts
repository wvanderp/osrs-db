import { z } from "zod";

const percent = z.number().int().nonnegative();

export const PrayerSchema = z
  .object({
    name: z.string().min(1),
    level: z.number().int().min(1).max(99).describe("Prayer level needed"),
    attackLevel: z.number().int().min(1).max(99).describe("Attack level needed, 1 if none"),
    strengthLevel: z.number().int().min(1).max(99).describe("Strength level needed, 1 if none"),
    defenceLevel: z.number().int().min(1).max(99).describe("Defence level needed, 1 if none"),
    style: z.enum(["melee", "ranged", "magic"]),
    accuracyPercent: percent,
    strengthPercent: percent,
    magicDamagePercent: percent,
    drainRate: z.number().int().positive().describe("Drain effect per tick"),
  })
  .strict();

export const PrayersSchema = z.array(PrayerSchema);

export type Prayers = z.infer<typeof PrayersSchema>;

export default PrayersSchema;
