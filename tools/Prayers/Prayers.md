# Prayers

Offensive prayers with their bonuses, level requirements and drain rate.

## Source

Curated by hand in `data/prayers.json`, from the wiki.

## Output

An array in `data/prayers.g.json`. `Prayers.schema.ts` describes the fields.

`drainRate` is the drain effect that is added to the drain counter each tick. The wiki lists points per minute without prayer bonus, which is the drain effect divided by 0.6.

## Dependencies

None.
