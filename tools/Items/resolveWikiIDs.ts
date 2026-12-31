import axios from "axios";
import { cyan, yellow } from "../../common/colors";

const prefix = cyan("[resolveWikiIDs]");
const API_URL = "https://oldschool.runescape.wiki/api.php";
const TITLES_PER_REQUEST = 50; // limit set by the MediaWiki API

/**
 * Reads the item ID for one version of an item from the wikitext of its page.
 * Only an exact answer counts: a missing version, several IDs, or a beta/history ID gives null.
 *
 * @param wikitext - Raw content of the wiki page
 * @param version - The part after the # in the wiki title, if there is one
 */
export function parseItemID(wikitext: string, version?: string): number | null {
  const start = wikitext.search(/\{\{Infobox Item\b/i);
  if (start === -1) return null;

  // Stop at the next infobox, which has its own version numbering.
  const rest = wikitext.slice(start + 2);
  const next = rest.search(/\{\{(Infobox|Synced switch)/i);
  const infobox = next === -1 ? rest : rest.slice(0, next);

  const fields = new Map<string, string>();
  for (const [, key, value] of infobox.matchAll(
    /^[ \t]*\|[ \t]*(version\d*|id\d*)[ \t]*=[ \t]*(.*?)[ \t]*$/gim,
  )) {
    fields.set(key.toLowerCase(), value);
  }

  let id = fields.get("id");
  if (version !== undefined) {
    const versionKey = [...fields.keys()].find(
      (key) =>
        key.startsWith("version") &&
        fields.get(key)?.toLowerCase() === version.toLowerCase(),
    );
    if (!versionKey) return null;
    id = fields.get(versionKey.replace("version", "id")) ?? id;
  }

  return id !== undefined && /^\d+$/.test(id) ? Number(id) : null;
}

/**
 * Looks up item IDs on the OSRS Wiki for titles such as "Graceful hood (Fremennik)#Worn".
 *
 * @returns the titles for which the wiki gives exactly one ID
 */
export default async function resolveWikiIDs(
  names: string[],
): Promise<Map<string, number>> {
  const resolved = new Map<string, number>();
  const pageOf = (name: string) => name.split("#")[0];
  const pages = [...new Set(names.map(pageOf))];

  for (let i = 0; i < pages.length; i += TITLES_PER_REQUEST) {
    const { data } = await axios.get(API_URL, {
      params: {
        action: "query",
        prop: "revisions",
        rvprop: "content",
        rvslots: "main",
        format: "json",
        formatversion: 2,
        titles: pages.slice(i, i + TITLES_PER_REQUEST).join("|"),
      },
    });
    if (!data.query?.pages) {
      throw new Error(`Unexpected wiki response: ${JSON.stringify(data).slice(0, 300)}`);
    }

    // The API may normalize a title, for example by capitalizing its first letter.
    const normalized = new Map<string, string>(
      (data.query.normalized ?? []).map((n: { from: string; to: string }) => [n.from, n.to]),
    );
    const wikitexts = new Map<string, string | undefined>(
      data.query.pages.map((page: any) => [
        page.title,
        page.revisions?.[0]?.slots?.main?.content,
      ]),
    );

    for (const name of names) {
      const page = pageOf(name);
      const wikitext = wikitexts.get(normalized.get(page) ?? page);
      if (!wikitext) continue;
      const version = name.includes("#") ? name.slice(page.length + 1) : undefined;
      const id = parseItemID(wikitext, version);
      if (id !== null) resolved.set(name, id);
    }
  }

  for (const name of names) {
    if (!resolved.has(name)) {
      console.warn(prefix, yellow(`No exact ID on the wiki for: ${name}`));
    }
  }
  return resolved;
}
