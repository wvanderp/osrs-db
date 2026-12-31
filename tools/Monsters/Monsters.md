# Monsters

Combat stats, attributes, weakness and burn immunity of monsters.

This is not the same as `npcs.g.json` of the Npcs tool: that is an export of the game cache, this is wiki data with a row per fight phase or version.

## Source

The `infobox_monster` bucket of the OSRS Wiki. `data/monsterOverrides.json` holds values the wiki does not state.

## Output

An array in `data/monsters.g.json`. `Monsters.schema.ts` describes the fields.

`id` is not unique, because phases can share an NPC ID. `id`, `name` and `version` together are.

A `0` for `combatLevel`, `size` or `speed` means there is none or the wiki does not state it. Bonuses the wiki does not state are also `0`.

`slayerExperience` is `null` for monsters on which slayer helmets and black masks do not work. That includes the Awakened bosses, although they do give experience. It is `0` for the Lizardman shaman of the Chambers of Xeric: the helmet works on it, but the wiki does not state its experience.

The wiki has a field for `magicResistance` but does not use it yet, so it is `0` everywhere. Bork's resistance depends on the fight, see the `bork` trait.

Left out are monsters without hitpoints or a live ID, discontinued monsters, states that cannot be attacked, and the Challenge Mode rows of the Chambers of Xeric. Those reuse the IDs of the normal rows with scaled stats. The Gemstone Crab has infinite health, so it gets stand-in hitpoints from `data/monsterOverrides.json`.

## Dependencies

None.
