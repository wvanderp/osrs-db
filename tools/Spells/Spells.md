# Spells

Combat spells.

## Source

The level and spellbook come from the `infobox_spell` bucket of the OSRS Wiki. Which spells to include, their max hit and their element are curated in `data/spells.json`. A spell that is not on the wiki stops the collection.

## Output

An array in `data/spells.g.json`. `Spells.schema.ts` describes the fields.

`maxHit` is the hit of the spell itself. In the game an elemental spell hits as hard as the best unlocked spell of its tier. Magic Dart is `0` because its hit depends on the Magic level.

## Dependencies

None.
