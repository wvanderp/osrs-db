import { z } from "zod";

export const WeaponAmmoSchema = z.array(
  z
    .object({
      weaponId: z.number().int().nonnegative(),
      ammoIds: z
        .array(z.number().int().nonnegative())
        .describe("Ammo slot items the weapon can fire, empty if it uses no ammo slot item"),
    })
    .strict(),
);

export type WeaponAmmo = z.infer<typeof WeaponAmmoSchema>;

export default WeaponAmmoSchema;
