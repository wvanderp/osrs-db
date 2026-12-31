# MonsterTraits

Combat rules that belong to specific monsters, such as raid scaling or immunities.

## Source

Curated by hand in `data/monsterTraits.json`, which selects monsters by wiki page. `Page` means every version, `Page#Version` one version, `*` any text, and `!` excludes. The names are resolved to the IDs in `monsters.g.json`. A name that matches nothing stops the collection.

## Output

An array in `data/monsterTraits.g.json`. `MonsterTraits.schema.ts` describes the fields.

`phases` lists the phases of a fight that change the rule, for a user to choose from.

## Dependencies

`Monsters`, for `monsters.g.json`.
