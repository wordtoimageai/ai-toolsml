import { getAllTools, type Tool } from "../../data/tools";

export const SITE_URL = "https://toolsml.com";

export const catalog = (): Tool[] => getAllTools();

export const toToolSummary = (tool: Tool) => ({
  id: tool.id,
  title: tool.title,
  description: tool.description,
  category: tool.category,
  pricing: tool.pricing,
  tags: [...tool.tags],
  rating: tool.rating,
  url: `${SITE_URL}/tool/${tool.id}`,
});

export const toToolDetail = (tool: Tool) => ({
  ...toToolSummary(tool),
  longDescription: tool.longDescription,
  priceDescription: tool.priceInfo?.priceDescription ?? null,
  website: tool.website,
  features: [...tool.features],
  pros: [...tool.pros],
  cons: [...tool.cons],
  reviewCount: tool.reviewCount,
  company: tool.company,
  founded: tool.founded,
});
