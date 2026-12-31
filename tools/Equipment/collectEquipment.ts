import { yellow } from "../../common/colors";
import { EquipmentSlot } from "../Items/SlotStats.schema";
import { createAvailabilityResolver } from "./availability";
import { CombatStyles } from "../CombatStyles/CombatStyles.schema";
import { EquipmentItem } from "./Equipment.schema";
import { assignVariants } from "./variants";
import { BucketRow, boolean, fetchBucket, gameIds, number, text } from "../../common/wikiBucket";

const BONUS_FIELDS = {
  stabAttack: "stab_attack_bonus",
  slashAttack: "slash_attack_bonus",
  crushAttack: "crush_attack_bonus",
  magicAttack: "magic_attack_bonus",
  rangedAttack: "range_attack_bonus",
  stabDefence: "stab_defence_bonus",
  slashDefence: "slash_defence_bonus",
  crushDefence: "crush_defence_bonus",
  magicDefence: "magic_defence_bonus",
  rangedDefence: "range_defence_bonus",
  strengthBonus: "strength_bonus",
  rangedStrength: "ranged_strength_bonus",
  magicDamage: "magic_damage_bonus",
  prayerBonus: "prayer_bonus",
} as const;

const SLOTS: Record<string, EquipmentSlot> = {
  ammo: "Ammunition",
  body: "Body",
  cape: "Cape",
  feet: "Feet",
  hands: "Hands",
  head: "Head",
  legs: "Legs",
  neck: "Neck",
  ring: "Ring",
  shield: "Shield",
  weapon: "Weapon",
  "2h": "Two-handed",
};

const bonus = (field: string) => `infobox_bonuses.${field}`;

const QUERY = (() => {
  const fields = [
    "page_name",
    "page_name_sub",
    "item_id",
    "version_anchor",
    "is_members_only",
    "removal_date",
    ...["equipment_slot", "weapon_attack_speed", "combat_style", ...Object.values(BONUS_FIELDS)].map(bonus),
  ];
  return (
    `bucket('infobox_item').select(${fields.map((field) => `'${field}'`).join(",")})` +
    `.join('infobox_bonuses','infobox_bonuses.page_name_sub','infobox_item.page_name_sub')` +
    `.where('infobox_bonuses.equipment_slot','!=',bucket.Null())`
  );
})();

export async function collectEquipment(combatStyles: CombatStyles, prefix: string): Promise<EquipmentItem[]> {
  const categories = new Map(combatStyles.map(({ category }) => [category.toLowerCase(), category]));
  const rows = await fetchBucket(QUERY, "page_name_sub", prefix);
  const availabilityOf = await createAvailabilityResolver(prefix);

  const byId = new Map<number, EquipmentItem>();
  let withoutId = 0;

  for (const row of rows) {
    const ids = gameIds(row, "item_id");
    if (ids.length === 0) {
      withoutId++;
      continue;
    }
    const item = toItem(row, ids[0]);
    for (const [index, id] of ids.entries()) {
      const existing = byId.get(id);
      if (existing) {
        console.warn(prefix, yellow(`Item ${id} is on the wiki twice, keeping "${label(existing)}" over "${label(item)}"`));
        continue;
      }
      byId.set(id, index === 0 ? item : { ...item, id });
    }
  }

  const items = [...byId.values()];
  assignVariants(items);
  // IDs that share one infobox differ in looks only.
  for (const row of rows) {
    const [first, ...others] = gameIds(row, "item_id");
    for (const id of others) {
      const item = byId.get(id)!;
      item.variantOf = byId.get(first)!.variantOf ?? first;
    }
  }

  console.log(prefix, `Collected ${items.length} equipment items, skipped ${withoutId} without a live item ID`);
  return items.sort((a, b) => a.id - b.id);

  function toItem(row: BucketRow, id: number): EquipmentItem {
    const name = text(row, "page_name");
    const version = text(row, "version_anchor");
    const slot = SLOTS[text(row, bonus("equipment_slot")).toLowerCase()];
    if (!slot) throw new Error(`Unknown equipment slot: ${JSON.stringify(row)}`);

    const isWeapon = slot === "Weapon" || slot === "Two-handed";
    const wikiCategory = isWeapon ? text(row, bonus("combat_style")) : "";
    const category = wikiCategory ? categories.get(wikiCategory.toLowerCase()) : null;
    if (category === undefined) throw new Error(`Unknown weapon category "${wikiCategory}" on ${name}`);
    const speed = isWeapon ? number(row, bonus("weapon_attack_speed")) : 0;

    const bonuses = Object.fromEntries(
      Object.entries(BONUS_FIELDS).map(([key, field]) => [key, number(row, bonus(field))]),
    ) as Record<keyof typeof BONUS_FIELDS, number>;

    return {
      id,
      name,
      version,
      slot,
      category,
      speed: speed > 0 ? speed : null,
      ...bonuses,
      members: boolean(row, "is_members_only"),
      variantOf: null,
      availability: availabilityOf({ name, version, removed: text(row, "removal_date") !== "" }),
    };
  }
}

const label = (item: EquipmentItem) => (item.version ? `${item.name}#${item.version}` : item.name);
