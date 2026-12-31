# Equipment

Bonuses, weapon category, speed, variants and availability of equipment.

## Source

The `infobox_item` and `infobox_bonuses` buckets of the OSRS Wiki, with curated rules:

- `data/availability.json`: wiki categories and page names per availability
- `data/variants.json`: page name patterns of recolours and the name of the base item

An unknown weapon category stops the collection.

## Output

An array in `data/equipment.g.json`. `Equipment.schema.ts` describes the fields.

`slotStats.g.json` stays the simple table of item bonuses. `equipment.g.json` has more items and adds weapon categories, fractional magic damage and the fields below.

`variantOf` is the ID of the base item when an item is functionally identical: a recolour, an ornament kit, a locked version or another number of charges. It is only set when all bonuses, the slot, the speed and the category are equal. It never points to another variant. Charged and uncharged, active and inactive, and poisoned weapons are not variants of each other.

`availability` tells where an item can be used:

- `standard`: the normal game, including cosmetic rewards from leagues and Deadman
- `minigame`: only inside a minigame, challenge or quest segment, such as Last Man Standing or the Gauntlet
- `raid`: only inside a raid
- `league`, `deadman`: only in that temporary game mode
- `bountyHunter`: the `(bh)` items, which only work in Bounty Hunter and some other PvP areas
- `beta`: only existed in a beta
- `discontinued`: removed or never obtainable

Items without a live item ID are left out. The Keris partisan of amascut has one ID for two sets of bonuses; the bonuses inside the Tombs of Amascut are used.

## Dependencies

`CombatStyles`, for `combatStyles.g.json`.
