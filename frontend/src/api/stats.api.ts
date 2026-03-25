/**
 * Stats API
 *
 * Fetches aggregated dashboard data from the /api/stats endpoint.
 */
import { api } from "./client";
import type { Interviewee } from "../types/focus";

export interface DashboardStats {
  counts: {
    users: number | null;
    sites: number | null;
    categories: number | null;
    toolkitModules: number;
    libraryItems: number;
    assets: number;
    interviewees: number;
    planningMonths: number | null;
    checkedOutLibrary: number;
    checkedOutAssets: number;
  };
  recentInterviewees: Interviewee[];
}

/** Fetch headline counts and recent-activity data for the dashboard. */
export async function getDashboardStats(): Promise<DashboardStats> {
  const { data } = await api.get<DashboardStats>("/stats");
  return data;
}
