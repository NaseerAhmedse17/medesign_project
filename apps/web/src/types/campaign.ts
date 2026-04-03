export type CampaignStatus = "active" | "paused" | "completed" | "draft";

export interface CampaignRow {
  id: string;
  name: string;
  client: string;
  status: CampaignStatus | string;
  budget: number;
  spend: number;
  impressions: number;
  clicks: number;
  conversions: number;
  startDate?: string;
}

export interface DailyTrendPoint {
  date: string;
  impressions: number;
  clicks: number;
  spend: number;
}

export interface CampaignsPayload {
  campaigns: CampaignRow[];
  dailyTrend: DailyTrendPoint[];
}
