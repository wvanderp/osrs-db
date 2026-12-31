# WeaponAmmo

Ammo slot items each ranged weapon can fire. The list is empty if a weapon uses no ammo slot item.

## Source

Curated by hand in `data/weaponAmmo.json`, by wiki page name. `ladder` and `upTo` stand for all ammo up to a tier. The names are resolved to the IDs in `equipment.g.json`. A name that matches nothing, or a new bow or crossbow without a rule, stops the collection.

## Output

An array in `data/weaponAmmo.g.json`. `WeaponAmmo.schema.ts` describes the fields.

## Dependencies

`Equipment`, for `equipment.g.json`.
