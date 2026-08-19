export const TITLE_MAX = 140;
export const TAGS_REQUIRED = 13;
export const TAG_MAX = 20;

export interface ListingCopyInput {
  productDescription: string;
  category: string;
  keywords?: string[];
  productTitle?: string;
  tone?: string;
}

export interface ListingCopyResult {
  title: string;
  description: string;
  tags: string[];
  categories: string[];
  score: number;
  source: "offline-heuristic" | "seo-api";
}

function words(value: string): string[] {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9\s-]/g, " ")
    .split(/\s+/)
    .map((word) => word.trim())
    .filter((word) => word.length >= 3);
}

function unique<T>(items: T[]): T[] {
  return [...new Set(items)];
}

function tag(value: string): string {
  return value.trim().replace(/\s+/g, " ").slice(0, TAG_MAX);
}

function validTags(items: string[]): string[] {
  const result = unique(items.map(tag).filter(Boolean));
  while (result.length < TAGS_REQUIRED) result.push(`gift idea ${result.length + 1}`.slice(0, TAG_MAX));
  return result.slice(0, TAGS_REQUIRED);
}

function buildOffline(input: ListingCopyInput): ListingCopyResult {
  const description = input.productDescription.trim().replace(/\s+/g, " ");
  if (!description) throw new Error("productDescription must not be empty");
  const category = input.category.trim() || "Etsy product";
  const seedWords = unique([...(input.keywords ?? []), ...words(description), ...words(category), ...words(input.productTitle ?? "")]);
  const primary = seedWords[0] ?? "unique gift";
  const title = `${input.productTitle?.trim() || category} · ${primary} gift · handmade style`.slice(0, TITLE_MAX);
  const tags = validTags([
    ...input.keywords ?? [],
    ...seedWords,
    category,
    "unique gift",
    "home decor",
    "personalized gift",
    "print on demand",
    "gift for her",
    "gift for him",
  ]);
  const longDescription = [
    description,
    "",
    `Designed for ${category.toLowerCase()} lovers, this piece combines a clear concept with a versatile everyday style.`,
    "",
    `Keywords: ${tags.slice(0, 6).join(", ")}.`,
    "Made to order through print-on-demand fulfillment.",
  ].join("\n");
  const keywordCoverage = seedWords.filter((word) => title.toLowerCase().includes(word)).length;
  const score = Math.min(100, Math.round(45 + keywordCoverage * 8 + (tags.length / TAGS_REQUIRED) * 20));
  return { title, description: longDescription, tags, categories: [category], score, source: "offline-heuristic" };
}

export async function generateListingCopy(input: ListingCopyInput): Promise<ListingCopyResult> {
  const endpoint = process.env.SEO_API_URL?.trim();
  if (!endpoint) return buildOffline(input);
  const response = await fetch(`${endpoint.replace(/\/$/, "")}/listing-copy`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      ...(process.env.SEO_API_KEY ? { authorization: `Bearer ${process.env.SEO_API_KEY}` } : {}),
    },
    body: JSON.stringify(input),
  });
  if (!response.ok) throw new Error(`SEO API failed with HTTP ${response.status}`);
  const data = (await response.json()) as ListingCopyResult;
  if (typeof data.title !== "string" || data.title.length > TITLE_MAX || !Array.isArray(data.tags) || data.tags.length !== TAGS_REQUIRED || data.tags.some((item) => typeof item !== "string" || item.length > TAG_MAX)) {
    throw new Error("SEO API returned non-compliant Etsy listing copy");
  }
  return { ...data, source: "seo-api" };
}

export { buildOffline };
