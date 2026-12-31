import fs from "fs";
import path from "path";
import { z } from "zod";
import Tool from "../../collect/Tool";
import { cyan, green, red } from "../../common/colors";
import formatJson from "../../common/formatJson";
import { dataPath } from "../../common/paths";
import BoostsSchema from "./Boosts.schema";
import { buildMonsterTraits, buildSpells, buildWeaponAmmo } from "./buildRules";
import { collectEquipment } from "./collectEquipment";
import { collectMonsters } from "./collectMonsters";
import CombatStylesSchema from "./CombatStyles.schema";
import boosts from "./data/boosts.json";
import combatStyles from "./data/combatStyles.json";
import prayers from "./data/prayers.json";
import EquipmentSchema from "./Equipment.schema";
import MonstersSchema from "./Monsters.schema";
import MonsterTraitsSchema from "./MonsterTraits.schema";
import PrayersSchema from "./Prayers.schema";
import SpellsSchema from "./Spells.schema";
import WeaponAmmoSchema from "./WeaponAmmo.schema";

const prefix = cyan("[Combat]");

export const CombatTool: Tool = {
  name: "Combat",
  description: "Collects the equipment, monster and rule data that a combat calculator needs",
  version: "1.0.0",
  needs: [],

  async run() {
    console.log(prefix, "Collecting combat data from the wiki...");
    const styles = CombatStylesSchema.parse(combatStyles);
    const equipment = await collectEquipment(styles, prefix);
    const monsters = await collectMonsters(prefix);
    const spells = await buildSpells(prefix);

    // Validate everything before writing, so a failure never leaves a mix of old and new files.
    const outputs = {
      equipment: EquipmentSchema.parse(equipment),
      monsters: MonstersSchema.parse(monsters),
      spells: SpellsSchema.parse(spells),
      combatStyles: styles,
      prayers: PrayersSchema.parse(prayers),
      boosts: BoostsSchema.parse(boosts),
      weaponAmmo: WeaponAmmoSchema.parse(buildWeaponAmmo(equipment)),
      monsterTraits: MonsterTraitsSchema.parse(buildMonsterTraits(monsters)),
    } satisfies Record<string, z.infer<z.ZodArray>>;

    for (const [name, data] of Object.entries(outputs)) {
      fs.writeFileSync(path.join(dataPath, `${name}.g.json`), formatJson(data));
      console.log(prefix, green(`Wrote ${data.length} entries to data/${name}.g.json`));
    }
  },

  async lint() {
    console.log(prefix, "Linting data...");
    const { default: lint } = await import("./Combat.linter");
    if (!lint()) {
      console.error(prefix, red("Linting failed"));
      process.exit(1);
    }
  },
};
