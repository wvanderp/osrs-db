import axios from "axios";
import { yellow } from "../../common/colors";

const API_URL = "https://oldschool.runescape.wiki/api.php";
const PAGE_SIZE = 500;
const TIMEOUT_MS = 45_000;
const MAX_ATTEMPTS = 5;
const PAUSE_MS = 300;

export type BucketRow = Record<string, unknown>;

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** Run one Bucket query. Retries network errors and rate limits, throws on a rejected query. */
async function runQuery(query: string, prefix: string): Promise<BucketRow[]> {
  for (let attempt = 1; ; attempt++) {
    let problem: string;
    try {
      const { data } = await axios.get(API_URL, {
        params: { action: "bucket", format: "json", query },
        timeout: TIMEOUT_MS,
        headers: { "User-Agent": "Mozilla/5.0 (compatible; game-data-collector/1.0)" },
      });
      if (Array.isArray(data?.bucket)) return data.bucket;
      if (data?.error) throw new Error(`Wiki rejected the query: ${JSON.stringify(data.error)}\n${query}`);
      problem = "unexpected response";
    } catch (e) {
      if (!axios.isAxiosError(e)) throw e;
      problem = e.message;
    }
    if (attempt === MAX_ATTEMPTS) throw new Error(`Wiki query failed ${attempt} times: ${problem}\n${query}`);
    console.warn(prefix, yellow(`Wiki request failed (${problem}), retrying`));
    await sleep(attempt * 3_000);
  }
}

/**
 * Fetch all rows of a Bucket query.
 *
 * @param query everything up to the paging, e.g. `bucket('x').select('y')`
 * @param orderBy a selected field that gives the pages a stable order
 */
export async function fetchBucket(query: string, orderBy: string, prefix: string): Promise<BucketRow[]> {
  const rows: BucketRow[] = [];
  for (let offset = 0; ; offset += PAGE_SIZE) {
    const page = await runQuery(
      `${query}.limit(${PAGE_SIZE}).offset(${offset}).orderBy('${orderBy}','asc').run()`,
      prefix,
    );
    rows.push(...page);
    if (page.length < PAGE_SIZE) return rows;
    await sleep(PAUSE_MS);
  }
}

/** Names of the pages in a wiki category that have a row in the given bucket. */
export async function fetchPagesInCategory(bucket: string, category: string, prefix: string): Promise<Set<string>> {
  const rows = await fetchBucket(
    `bucket('${bucket}').select('page_name').where('Category:${category.replace(/'/g, "\\'")}')`,
    "page_name",
    prefix,
  );
  if (rows.length === 0) throw new Error(`Wiki category "${category}" has no pages in ${bucket}`);
  await sleep(PAUSE_MS);
  return new Set(rows.map((row) => text(row, "page_name")));
}

/** MediaWiki leaves placeholders in stored values where a reference was. */
const stripMarkers = (value: string) =>
  value.replace(/\x7f?['"`]*UNIQ--[\w-]+-QINU['"`]*\x7f?/g, "").trim();

export function text(row: BucketRow, field: string): string {
  const value = row[field];
  if (value === undefined || value === null) return "";
  if (typeof value !== "string") throw new Error(`${field} is not text: ${JSON.stringify(row)}`);
  return stripMarkers(value);
}

/** Number field, 0 when the wiki does not state it. */
export function number(row: BucketRow, field: string): number {
  const value = row[field];
  if (value === undefined || value === null) return 0;
  if (typeof value !== "number") throw new Error(`${field} is not a number: ${JSON.stringify(row)}`);
  return value;
}

export function list(row: BucketRow, field: string): string[] {
  const value = row[field];
  if (value === undefined || value === null) return [];
  if (!Array.isArray(value)) throw new Error(`${field} is not a list: ${JSON.stringify(row)}`);
  return value.map((entry) => stripMarkers(String(entry))).filter(Boolean);
}

/** The API returns true as an empty string and leaves false out. */
export const boolean = (row: BucketRow, field: string): boolean =>
  row[field] !== undefined && row[field] !== null && row[field] !== false;

/** Numeric game IDs. The wiki prefixes IDs that are not in the live game, e.g. "beta123" or "hist123". */
export const gameIds = (row: BucketRow, field: string): number[] =>
  [...new Set(list(row, field).filter((id) => /^\d+$/.test(id)).map(Number))];
