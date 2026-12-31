import axios from "axios";
import fs from "fs";
import { JSDOM } from "jsdom";
import path from "path";
import formatJson from "../../common/formatJson";
import { cyan, yellow } from "../../common/colors";
import resolveWikiIDs from "./resolveWikiIDs";

const itemsFilePath = path.resolve(__dirname, "../../data/items.g.json");
const titleToIDFilePath = path.resolve(__dirname, "./data/titleToID.json");

const items = JSON.parse(fs.readFileSync(itemsFilePath, "utf-8")) as {
  id: number;
  name: string;
  examine: string;
}[];

const slotPages: [string, string][] = [
  ["https://oldschool.runescape.wiki/w/Ammunition_slot_table", "Ammunition"],
  ["https://oldschool.runescape.wiki/w/Body_slot_table", "Body"],
  ["https://oldschool.runescape.wiki/w/Cape_slot_table", "Cape"],
  ["https://oldschool.runescape.wiki/w/Feet_slot_table", "Feet"],
  ["https://oldschool.runescape.wiki/w/Hands_slot_table", "Hands"],
  ["https://oldschool.runescape.wiki/w/Head_slot_table", "Head"],
  ["https://oldschool.runescape.wiki/w/Legs_slot_table", "Legs"],
  ["https://oldschool.runescape.wiki/w/Neck_slot_table", "Neck"],
  ["https://oldschool.runescape.wiki/w/Ring_slot_table", "Ring"],
  ["https://oldschool.runescape.wiki/w/Shield_slot_table", "Shield"],
  ["https://oldschool.runescape.wiki/w/Two-handed_slot_table", "Two-handed"],
  ["https://oldschool.runescape.wiki/w/Weapon_slot_table", "Weapon"],
];

interface SlotStats {
  id: number | null;

  name: string;
  members: boolean;

  stabAttack: number;
  slashAttack: number;
  crushAttack: number;
  magicAttack: number;
  rangedAttack: number;

  stabDefence: number;
  slashDefence: number;
  crushDefence: number;
  magicDefence: number;
  rangedDefence: number;

  strengthBonus: number;
  rangedStrength: number;
  magicDamage: number;

  prayerBonus: number;
  weight: number;

  speed?: number;

  slot: string;
}

const slotStats: SlotStats[] = [];

// items that should not be found automatically because they find the wrong item
const manualItemsSubstring = [
  "Mining helmet",
  "Alchemist's amulet",
  "Silver necklace",
  "Ring of charos",
  "Ring of the elements",
  "Abyssal lantern#Normal",
  "Saradomin's blessed sword",
  "Trident of the seas",
];
/**
 *
 * @param name find the id of the item with the given name
 */
function findID(name: string): number | null {
  const titleToID = JSON.parse(
    fs.readFileSync(titleToIDFilePath, "utf-8"),
  ) as Record<string, number | null>;

  const normalizedName = name.toLowerCase();
  const titleKey =
    (Object.prototype.hasOwnProperty.call(titleToID, name) ? name : undefined) ??
    Object.keys(titleToID).find(
      (title) => title.toLowerCase() === normalizedName,
    ) ?? name;
  const idFromTitle = titleToID[titleKey];

  // Manual entries in titleToID are explicit overrides and should win over inferred lookups.
  if (typeof idFromTitle === "number") {
    return idFromTitle;
  }

  // String entries are metadata markers (beta/history) and intentionally resolve to null.
  if (typeof idFromTitle === "string") {
    return null;
  }

  const rewrittenNames = rewriteNameCandidates(name);

  const lookupID = rewrittenNames
    .map((candidate) =>
      items.find((item) => item.name.toLowerCase() === candidate.toLowerCase())?.id,
    )
    .find((id) => typeof id === "number");

  // the lookup the ID with a decorative kit
  const decorativeID = rewrittenNames
    .map((candidate) => findIDDecorative(candidate))
    .find((id) => typeof id === "number") ?? null;

  let id = lookupID ?? decorativeID;

  // if the item is in the manualItemsSubstring then remove the id
  if (
    manualItemsSubstring.some((item) => normalizedName.includes(item.toLowerCase()))
  ) {
    id = null;
  }

  // If we resolved an item and this key was a temporary null placeholder, clean it up.
  if (id && idFromTitle === null) {
    delete titleToID[titleKey];
  }

  // write a null if the id is not found
  if (!id && !idFromTitle) {
    titleToID[titleKey] = null;
  }

  writeTitleToID(titleToID);

  return id ?? decorativeID ?? idFromTitle ?? null;
}

function writeTitleToID(titleToID: Record<string, number | string | null>) {
  // sort the object by key
  const sorted = Object.keys(titleToID)
    .sort()
    .reduce(
      (acc, key) => {
        acc[key] = titleToID[key];
        return acc;
      },
      {} as Record<string, number | string | null>,
    );

  fs.writeFileSync(titleToIDFilePath, formatJson(sorted));
}

/**
 * some of the items have a decorative kit, named after a god or hero
 *
 * example of the names:
 * - Adamant heraldic helm (Saradomin)
 * - Rune kiteshield (Arrav)
 * - Rune platebody (Guthix)
 * - Adamant kiteshield (HAM)
 *
 * @param name find the id of the item with the given name
 * @returns the id of the item
 * @returns null if the item is not found
 */
function findIDDecorative(name: string): number | null {
  const eligibleItems = [
    "Adamant heraldic helm",
    "Rune kiteshield",
    "Rune platebody",
    "Adamant kiteshield",
    "Banner",
    "Rune heraldic helm",
    "Steel heraldic helm",
    "Steel kiteshield",
    "Damaged book",
    "Priest gown",

    "Rat pole",
  ].map((name) => name.toLowerCase());

  if (!eligibleItems.some((item) => name.toLowerCase().includes(item))) {
    return null;
  }

  // some items choose the wrong name so we are going to exclude them
  const excludeSubstrings: string[] = [];

  if (excludeSubstrings.some((item) => name.toLowerCase().includes(item))) {
    return null;
  }

  // find name and decoration aka Rune kiteshield (Arrav) -> Rune kiteshield, Arrav
  let [namePart, decoration, hashtag] =
    name.match(/(.+)(?:(?: \((.*)\))|(?:#(.*)))/)?.slice(1) ?? [];

  decoration = decoration ?? hashtag;

  if (!decoration || !namePart) {
    return null;
  }

  decoration = decoration.replaceAll("_", " ");

  const id = items.find((item) => {
    return (
      item.name.toLowerCase() === namePart.toLowerCase() &&
      item.examine.toLowerCase().includes(decoration.toLowerCase())
    );
  })?.id;

  return id ?? null;
}

/**
 * rewrite from the wiki name to the item name
 *
 * @param name the wiki name to rewrite
 * @returns the rewritten name
 */
function rewriteName(name: string): string {
  // Normalize before applying any wiki title or variant matching rules.
  name = name.toLowerCase();

  // if it ends with #(p) or #(p+) or #(p++) then remove the #
  name = name.replace(/#(\(p\+?\+?\))/, "$1");
  name = name.replace(/#poison(\+?\+?)/, " (p$1)");
  name = name.replace("#(kp)", "(kp)");

  // if it ends with #(unp) then remove the #(unp)
  name = name.replace(/#\(unp\)/, "");
  name = name.replace(/#unpoisoned/, "");

  // if it ends on a number remove the #
  name = name.replace("#undamaged", "");

  // if it has #Normal then remove the #normal
  name = name.replace("#normal", "");

  // if it has #locked then replace it with (l)
  name = name.replace("(or)#locked", "(l)(or)");
  name = name.replace("#locked", " (l)");

  // if it has #Charged then remove the #Charged
  name = name.replace("#charged", "");

  // if it has #uncharged then replace it with (uncharged)
  name = name.replace("#uncharged", " (uncharged)");

  // if it has ##Active then remove it
  name = name.replace("#active", "");
  name = name.replace("#activated", "");

  // if it has #Lit then replace it with (lit)
  name = name.replace("#lit", " (lit)");
  // if it has #Unlit then remove it
  name = name.replace("#unlit", "");

  // if it has #Broken then replace it with (broken)
  name = name.replace("#broken", " (broken)");

  // if a cape is trimmed then add (t) to the name
  name = name.replace("#trimmed", "(t)");
  name = name.replace("#untrimmed", "");

  // specific item classes

  name = name.replace(
    /amulet of glory \(t\)#\(t(\d)\)/,
    "amulet of glory (t$1)",
  );
  // (uncharged) is a artifact from some rewrite above, should be "amulet of glory (t)#uncharged"
  name = name.replace("amulet of glory (t) (uncharged)", "amulet of glory (t)");

  name = name.replace(/ring of wealth \(i\)#\(i(\d)\)/, "ring of wealth (i$1)");
  // (uncharged) is a artifact from some rewrite above, should be "amulet of glory (t)#uncharged"
  name = name.replace("ring of wealth (i) (uncharged)", "ring of wealth (i)");

  // if the name shows the charges with name#1 or name#(1) then transform it to name(1)
  const digitReplaces = [
    ["games necklace", ""],
    ["ring of dueling", ""],
    ["amulet of glory", ""],
    ["ring of returning", ""],
    ["ring of wealth", " "],
    ["slayer ring", " "],
    ["enchanted lyre", ""],
    ["abyssal bracelet", ""],
    ["castle wars bracelet", ""],
    ["combat bracelet", ""],
    ["burning amulet", ""],
    ["digsite pendant", " "],
    ["necklace of passage", ""],
    ["skills necklace", ""],
    ["void seal", ""],
    ["rod of ivandis", " "],
    ["black mask", " "],
  ];

  for (const replace of digitReplaces) {
    if (name.includes(replace[0])) {
      name = name.replace(/#\(?(\d+)\)?/, replace[1] + "($1)");
      name = name.replace(" (uncharged)", "");
    }
  }

  // the barrows items have a different naming scheme
  const barrowsBrothers = [
    "ahrim's",
    "dharok's",
    "guthan's",
    "karil's",
    "torag's",
    "verac's",
    "echo ahrim's",
  ];

  for (const brother of barrowsBrothers) {
    if (name.includes(brother)) {
      console.log("Rewriting barrows item name:", name);
      // broken is actually 0
      name = name.replace("broken", "0");

      name = name.replace(/#(\d+)/, " $1");
    }
  }

  if (name.includes("abyssal lantern")) {
    name = name.replace(/abyssal lantern#(.+)/, "abyssal lantern ($1 logs)");
  }

  if (name.includes("javelin (")) {
    name = name.replace("javelin (", "javelin(");
  }

  // Things that just need a little space between the name and the ()
  const spaceNeeders = ["abyssal dagger", "bone dagger", "viggora's chainmace"];

  for (const spaceNeeder of spaceNeeders) {
    name = name.replace(`${spaceNeeder}(`, `${spaceNeeder} (`);
  }

  // A special case for pumpkins with emotions
  const emotions = [
    "angry",
    "depressed",
    "disgusted",
    "evil",
    "happy",
    "laughing",
    "sad",
    "shocked",
    "silly",
  ];

  for (const emotion of emotions) {
    if (name.includes(emotion)) {
      name = name.replace(`#${emotion}`, ` (${emotion.toLowerCase()})`);
    }
  }

  // Black mask (i)#7 -> Black mask (7)(i)
  // watch out it has been partially rewritten before (Black mask (i) (5))
  name = name.replace(/black mask \(i\) \((\d+)\)/, "black mask ($1) (i)");

  // for the greenman mask we need to put the wood type in brackets in lower case
  // so `Greenman mask#Magic` -> `Greenman mask (magic)`
  name = name.replace(/greenman mask#(\w+)/, "greenman mask ($1)");
  name = name.replace("greenman mask (default)", "greenman mask");

  return name;
}

function rewriteNameCandidates(name: string): string[] {
  const rewritten = rewriteName(name);
  const candidates = new Set<string>([rewritten]);

  // A few wiki contexts annotate the same physical item. Strip these tags as fallback lookups.
  const suffixRules = [
    / \(last man standing\)$/,
    / \(beta\)$/,
    / \(deadman mode\)$/,
    / \(deadman\)$/,
  ];

  for (const candidate of [...candidates]) {
    for (const suffixRule of suffixRules) {
      if (suffixRule.test(candidate)) {
        candidates.add(candidate.replace(suffixRule, ""));
      }
    }
  }

  for (const candidate of [...candidates]) {
    if (candidate.endsWith(" (uncharged)")) {
      candidates.add(candidate.replace(" (uncharged)", ""));
    }
  }

  return [...candidates];
}

/**
 * Fill in IDs that could not be found by name, using the ID on the item's wiki page.
 * An ID that is missing from the cache or already belongs to another title stays null,
 * so that the linters still report it for a manual decision.
 */
async function resolveMissingIDs() {
  const prefix = cyan("[ExtractSlotStats]");
  const titleToID = JSON.parse(
    fs.readFileSync(titleToIDFilePath, "utf-8"),
  ) as Record<string, number | string | null>;

  const missing = Object.keys(titleToID).filter((title) => titleToID[title] === null);
  if (missing.length === 0) return;

  console.log(prefix, `Looking up ${missing.length} unknown titles on the wiki`);
  const wikiIDs = await resolveWikiIDs(missing);
  const cacheIDs = new Set(items.map((item) => item.id));
  const usedIDs = new Set<unknown>([
    ...Object.values(titleToID),
    ...slotStats.map((stats) => stats.id),
  ]);

  for (const [title, id] of wikiIDs) {
    if (!cacheIDs.has(id) || usedIDs.has(id)) {
      const reason = usedIDs.has(id) ? "already used by another title" : "not in the cache";
      console.warn(prefix, yellow(`Ignoring wiki ID ${id} for ${title}: ${reason}`));
      continue;
    }
    console.log(prefix, `Resolved ${title} to ${id}`);
    titleToID[title] = id;
    usedIDs.add(id);
    for (const stats of slotStats) {
      if (stats.id === null && stats.name.toLowerCase() === title.toLowerCase()) {
        stats.id = id;
      }
    }
  }

  writeTitleToID(titleToID);
}

export default async function extractSlotStats() {
  for (const [url, slot] of slotPages) {
    console.log(`Extracting slot: ${slot}`);
    const request = await axios.get(url);
    const html = request.data;

    const dom = new JSDOM(html);

    const table = dom.window.document.querySelector(
      ".wikitable.sortable tbody",
    );

    if (!table) {
      throw new Error(`No table found for slot: ${slot}`);
    }

    // Skip the first row as it is the header
    const rows = [...table.children];

    for (let row of rows.slice(1)) {
      const columns = row.children;

      const name = columns[1].querySelector("a")?.textContent?.trim();

      if (!name) {
        throw new Error(`No name found for slot: ${row}`);
      }

      const id = findID(name);

      const members =
        columns[2].querySelector("img")?.getAttribute("alt") === "Members";

      const stabAttack = parseInt(columns[3].textContent.trim());
      const slashAttack = parseInt(columns[4].textContent.trim());
      const crushAttack = parseInt(columns[5].textContent.trim());
      const magicAttack = parseInt(columns[6].textContent.trim());
      const rangedAttack = parseInt(columns[7].textContent.trim());

      const stabDefence = parseInt(columns[8].textContent.trim());
      const slashDefence = parseInt(columns[9].textContent.trim());
      const crushDefence = parseInt(columns[10].textContent.trim());
      const magicDefence = parseInt(columns[11].textContent.trim());
      const rangedDefence = parseInt(columns[12].textContent.trim());

      const strengthBonus = parseInt(columns[13].textContent.trim());
      const rangedStrength = parseInt(columns[14].textContent.trim());
      const magicDamage = parseInt(columns[15].textContent.trim());

      const prayerBonus = parseInt(columns[16].textContent.trim());
      const weight = parseFloat(columns[17].textContent.trim());

      let speed: number | undefined = undefined;
      if (slot === "Weapon" || slot === "Two-handed") {
        speed = parseFloat(columns[18]?.textContent?.trim());
      }

      slotStats.push({
        id,
        name,
        members,
        stabAttack,
        slashAttack,
        crushAttack,
        magicAttack,
        rangedAttack,
        stabDefence,
        slashDefence,
        crushDefence,
        magicDefence,
        rangedDefence,
        strengthBonus,
        rangedStrength,
        magicDamage,
        prayerBonus,
        weight,
        speed,
        slot,
      });
    }
  }

  await resolveMissingIDs();

  // Deduplicate results: the wiki tables sometimes repeat rows; keep first occurrence
  const byId = new Map<number, SlotStats>();
  const byNameWhenNoId = new Map<string, SlotStats>(); // key: `${slot}::${name}`
  const skipped: {
    reason: string;
    name: string;
    id: number | null;
    slot: string;
  }[] = [];

  for (const s of slotStats) {
    if (typeof s.id === "number") {
      if (!byId.has(s.id)) {
        byId.set(s.id, s);
      } else {
        skipped.push({
          reason: "duplicate-id",
          name: s.name,
          id: s.id,
          slot: s.slot,
        });
      }
    } else {
      const key = `${s.slot}::${s.name}`;
      if (!byNameWhenNoId.has(key)) {
        byNameWhenNoId.set(key, s);
      } else {
        skipped.push({
          reason: "duplicate-name-slot",
          name: s.name,
          id: s.id,
          slot: s.slot,
        });
      }
    }
  }

  const unique = [...byId.values(), ...byNameWhenNoId.values()];

  if (skipped.length > 0) {
    // keep log concise: show up to 10 examples
    const examples = skipped
      .slice(0, 10)
      .map(
        (s) =>
          `${s.reason}:${s.slot}:${s.name}${s.id !== null ? ` [id=${s.id}]` : ""}`,
      );
    console.log(
      `Extracted ${slotStats.length} rows; removed ${skipped.length} duplicate rows; keeping ${unique.length}.`,
    );
    console.log(`Examples of skipped duplicates:`, examples);
  } else {
    console.log(`Extracted ${slotStats.length} rows; no duplicates detected.`);
  }

  console.log("Writing slot stats to file");
  fs.writeFileSync("./data/slotStats.g.json", formatJson(unique));
}
