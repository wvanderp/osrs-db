import { z } from "zod";
import { EquipmentSlotSchema } from "../Items/SlotStats.schema";

export const AvailabilitySchema = z.enum([
  "standard",
  "minigame",
  "raid",
  "league",
  "deadman",
  "bountyHunter",
  "beta",
  "discontinued",
]);

export type Availability = z.infer<typeof AvailabilitySchema>;

export const EquipmentItemSchema = z
  .object({
    id: z.number().int().nonnegative().describe("The item's ID"),
    name: z.string().min(1).describe("The item's wiki page name"),
    version: z.string().describe("The version on the wiki page, empty if there is only one"),
    slot: EquipmentSlotSchema.describe("Equipment slot"),
    category: z.string().min(1).nullable().describe("Weapon category, see combatStyles.g.json"),
    speed: z.number().int().positive().nullable().describe("Attack speed in ticks, null if not a usable weapon"),
    stabAttack: z.number().int(),
    slashAttack: z.number().int(),
    crushAttack: z.number().int(),
    magicAttack: z.number().int(),
    rangedAttack: z.number().int(),
    stabDefence: z.number().int(),
    slashDefence: z.number().int(),
    crushDefence: z.number().int(),
    magicDefence: z.number().int(),
    rangedDefence: z.number().int(),
    strengthBonus: z.number().int(),
    rangedStrength: z.number().int(),
    magicDamage: z.number().describe("Magic damage bonus in percent, may be fractional"),
    prayerBonus: z.number().int(),
    members: z.boolean().describe("Whether the item is members-only"),
    variantOf: z.number().int().nonnegative().nullable().describe("ID of the functionally identical base item"),
    availability: AvailabilitySchema.describe("Where the item can be used"),
  })
  .strict();

export type EquipmentItem = z.infer<typeof EquipmentItemSchema>;

export const EquipmentSchema = z.array(EquipmentItemSchema);

export default EquipmentSchema;
