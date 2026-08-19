import type { StepContext } from "./engine.ts";
import type { ProductObject } from "./product-object.ts";
import { trendDiscovery, marketAnalysis } from "./steps/discovery.ts";
import { imageGenerator, seoGenerator } from "./steps/generation.ts";
import { qualityAssurance, publishing } from "./steps/gates.ts";

export interface AgentResult {
  agent: string;
  step: string;
  result: Record<string, unknown>;
}

async function execute(agent: string, product: ProductObject, ctx: StepContext, step: { id: string; run: (product: ProductObject, ctx: StepContext) => Promise<{ result: Record<string, unknown> }> }): Promise<AgentResult> {
  const outcome = await step.run(product, ctx);
  return { agent, step: step.id, result: outcome.result };
}

export const TrendAgent = {
  run: (product: ProductObject, ctx: StepContext) => execute("Trend-Agent", product, ctx, trendDiscovery),
};
export const MarketAgent = {
  run: (product: ProductObject, ctx: StepContext) => execute("Market-Agent", product, ctx, marketAnalysis),
};
export const DesignAgent = {
  run: (product: ProductObject, ctx: StepContext) => execute("Design-Agent", product, ctx, imageGenerator),
};
export const SEOAgent = {
  run: (product: ProductObject, ctx: StepContext) => execute("SEO-Agent", product, ctx, seoGenerator),
};
export const QualityAgent = {
  run: (product: ProductObject, ctx: StepContext) => execute("Quality-Agent", product, ctx, qualityAssurance),
};
export const PublishingAgent = {
  run: (product: ProductObject, ctx: StepContext) => execute("Publishing-Agent", product, ctx, publishing),
};
