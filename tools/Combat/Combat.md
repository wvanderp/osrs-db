# Combat

Collects the game data a combat (DPS) calculator needs: item bonuses, monster stats and the rules that connect them.

Equipment, monsters and spell levels come from the [OSRS Wiki](https://oldschool.runescape.wiki)'s Bucket API. Facts the API does not offer are curated in `tools/Combat/data/`.

## Output

All files are arrays in the root `data/` folder.

| File                   | Content                                                      | Source              |
| ---------------------- | ------------------------------------------------------------ | ------------------- |
| `equipment.g.json`     | Bonuses, weapon category, speed, variants and availability   | wiki                |
| `monsters.g.json`      | Combat stats, attributes, weakness and burn immunity         | wiki                |
| `spells.g.json`        | Combat spells                                                | wiki level, curated |
| `combatStyles.g.json`  | Combat styles per weapon category                            | curated             |
| `prayers.g.json`       | Offensive prayers                                            | curated             |
| `boosts.g.json`        | Potions and other stat boosts                                | curated             |
| `weaponAmmo.g.json`    | Ammo slot items each ranged weapon can fire                  | curated names       |
| `monsterTraits.g.json` | Combat rules that belong to specific monsters                | curated names       |

### Equipment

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

### Monsters

`id` is not unique, because phases can share an NPC ID. `id`, `name` and `version` together are.

A `0` for `combatLevel`, `size` or `speed` means there is none or the wiki does not state it. Bonuses the wiki does not state are also `0`.

`slayerExperience` is `null` for monsters on which slayer helmets and black masks do not work. That includes the Awakened bosses, although they do give experience. It is `0` for the Lizardman shaman of the Chambers of Xeric: the helmet works on it, but the wiki does not state its experience.

The wiki has a field for `magicResistance` but does not use it yet, so it is `0` everywhere. Bork's resistance depends on the fight, see the `bork` trait.

Left out are monsters without hitpoints or a live ID, discontinued monsters, states that cannot be attacked, and the Challenge Mode rows of the Chambers of Xeric. Those reuse the IDs of the normal rows with scaled stats. The Gemstone Crab has infinite health, so it gets stand-in hitpoints from `data/monsterOverrides.json`.

### Spells

`maxHit` is the hit of the spell itself. In the game an elemental spell hits as hard as the best unlocked spell of its tier. Magic Dart is `0` because its hit depends on the Magic level.

### Prayers

`drainRate` is the drain effect that is added to the drain counter each tick. The wiki lists points per minute without prayer bonus, which is the drain effect divided by 0.6.

Zeal also needs 75 Attack and 75 Strength, which has no field.

### Boosts

A boost is `base + level * percent / 100`, rounded towards zero. In `conditions`, the highest met tier per skill applies. Divine potions and barbarian mixes boost the same as the normal potion and are not listed.

### Monster traits

`phases` lists the phases of a fight that change the rule, for a user to choose from.

## Curated data

- `availability.json`: wiki categories and page names per availability
- `variants.json`: page name patterns of recolours and the name of the base item
- `weaponAmmo.json`: ammo by page name. `ladder` and `upTo` stand for all ammo up to a tier
- `monsterTraits.json`: monsters by wiki page. `Page` means every version, `Page#Version` one version, `*` any text, and `!` excludes

A name that no longer matches anything stops the collection, as does a new bow or crossbow without an ammo rule or an unknown weapon category.

## Dependencies

None. The tool does not need the output of other tools.

## Files

- `CombatTool.ts`: main tool
- `wiki.ts`: Bucket API client
- `collectEquipment.ts`, `availability.ts`, `variants.ts`: equipment
- `collectMonsters.ts`: monsters
- `buildRules.ts`: spells, ammo and traits
- `Combat.linter.ts`: schema checks and references between the files
- `*.schema.ts`: Zod schema per output file
