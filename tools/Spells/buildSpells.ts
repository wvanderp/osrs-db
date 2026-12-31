import { fetchBucket, text } from "../../common/wikiBucket";
import spellFacts from "./data/spells.json";
import { Spells, SpellsSchema } from "./Spells.schema";

/** Combine the curated spell facts with the level and spellbook from the wiki. */
export async function buildSpells(prefix: string): Promise<Spells> {
  const rows = await fetchBucket("bucket('infobox_spell').select('page_name','json')", "page_name", prefix);
  const infoboxes = new Map(rows.map((row) => [text(row, "page_name"), JSON.parse(text(row, "json") || "{}")]));

  return SpellsSchema.parse(
    spellFacts.map(({ name, element, maxHit }) => {
      const infobox = infoboxes.get(name);
      if (!infobox) throw new Error(`Spell "${name}" is not on the wiki`);
      const spellbook = String(infobox.spellbook).toLowerCase();
      return {
        name,
        spellbook: spellbook === "normal" ? "standard" : spellbook,
        element,
        level: Number(infobox.level),
        maxHit,
      };
    }),
  );
}
