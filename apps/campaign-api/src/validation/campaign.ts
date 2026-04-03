import { z } from "zod";

export const statusEnum = z.enum(["active", "paused", "completed", "draft"]);

export const createCampaignSchema = z.object({
  name: z.string().min(1).max(500),
  client: z.string().min(1).max(500),
  status: statusEnum,
  budget: z.coerce.number().nonnegative(),
  spend: z.coerce.number().nonnegative().optional().default(0),
  impressions: z.coerce.number().int().nonnegative().optional().default(0),
  clicks: z.coerce.number().int().nonnegative().optional().default(0),
  conversions: z.coerce.number().int().nonnegative().optional().default(0),
});

export const updateCampaignSchema = createCampaignSchema.partial();

export type CreateCampaignInput = z.infer<typeof createCampaignSchema>;
