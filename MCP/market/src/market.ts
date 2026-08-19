import { createHash } from "node:crypto";

export interface NicheScoreInput {
  keyword: string;
  category?: string;
  season?: string;
}

export interface NicheScoreResult {
  keyword: string;
  category: string;
  demand: number;
  competition: number;
  opportunity: number;
  monthlyVolumeEstimate: number;
  priceMedian: number;
  seasonality: string;
  confidence: "offline" | "api";
  source: "offline-heuristic" | "market-api";
  notes: string;
}

function hashNumber(value: string): number {
  const digest = createHash("sha256").update(value).digest();
  return digest.readUInt32BE(0);
}

function bounded(value: number): number {
  return Math.max(0, Math.min(100, Math.round(value)));
}

function cleanKeyword(value: string): string {
  const keyword = value.trim().replace(/\s+/g, " ");
  if (!keyword) throw new Error("keyword must not be empty");
  if (keyword.length > 120) throw new Error("keyword must be at most 120 characters");
  return keyword;
}

export function scoreOffline(input: NicheScoreInput): NicheScoreResult {
  const keyword = cleanKeyword(input.keyword);
  const category = (input.category?.trim() || "general").slice(0, 80);
  const seasonality = input.season?.trim() || "evergreen";
  const seed = hashNumber(`${keyword}|${category}|${seasonality}`);
  const demand = bounded(42 + (seed % 55));
  const competition = bounded(25 + ((seed >>> 8) % 65));
  const opportunity = bounded(demand * 0.55 + (100 - competition) * 0.45);
  const monthlyVolumeEstimate = Math.max(20, Math.round(demand * (4 + ((seed >>> 16) % 22))));
  const priceMedian = Math.round((18 + ((seed >>> 24) % 34) + opportunity / 20) * 100) / 100;
  return {
    keyword,
    category,
    demand,
    competition,
    opportunity,
    monthlyVolumeEstimate,
    priceMedian,
    seasonality,
    confidence: "offline",
    source: "offline-heuristic",
    notes: "Estimate déterministe locale. Aucune donnée externe n’a été consultée.",
  };
}

export async function scoreNiche(input: NicheScoreInput): Promise<NicheScoreResult> {
  const endpoint = process.env.MARKET_API_URL?.trim();
  if (!endpoint) return scoreOffline(input);
  const response = await fetch(`${endpoint.replace(/\/$/, "")}/niche-score`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      ...(process.env.MARKET_API_KEY ? { authorization: `Bearer ${process.env.MARKET_API_KEY}` } : {}),
    },
    body: JSON.stringify(input),
  });
  if (!response.ok) throw new Error(`Market API failed with HTTP ${response.status}`);
  const data = (await response.json()) as NicheScoreResult;
  if (!data || typeof data.demand !== "number" || typeof data.competition !== "number" || typeof data.opportunity !== "number") {
    throw new Error("Market API returned an invalid niche score");
  }
  return { ...data, confidence: "api", source: "market-api" };
}
