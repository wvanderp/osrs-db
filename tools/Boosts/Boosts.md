# Boosts

Potions and other stat boosts.

## Source

Curated by hand in `data/boosts.json`, from the wiki.

## Output

An array in `data/boosts.g.json`. `Boosts.schema.ts` describes the fields.

A boost is `base + level * percent / 100`, rounded towards zero. In `conditions`, the highest met tier per skill applies. Divine potions and barbarian mixes boost the same as the normal potion and are not listed.

## Dependencies

None.
