// frontend/src/api/sites.api.ts

import { mockResponse } from "./client";
import type {
  Site,
  SiteListParams,
  SiteListResponse,
  CreateSiteInput,
  UpdateSiteInput,
} from "../types/sites";

/** Simulated in-memory sites array for Day 2 mocks */
let mockSites: Site[] = [
  { _id: "s1", name: "Harmony", active: true },
  { _id: "s2", name: "Ergo", active: true },
  { _id: "s3", name: "SC", active: false },
];

/**
 * List sites with optional filters + pagination.
 */
export async function listSites(
  params: SiteListParams = {}
): Promise<SiteListResponse> {
  const { query = "", active, page = 1, limit = 10 } = params;

  let data = [...mockSites];

  if (query) {
    data = data.filter((s) =>
      s.name.toLowerCase().includes(query.toLowerCase())
    );
  }
  if (typeof active === "boolean") {
    data = data.filter((s) => s.active === active);
  }

  const total = data.length;
  const start = (page - 1) * limit;
  const paged = data.slice(start, start + limit);

  return mockResponse({
    data: paged,
    page,
    limit,
    total,
  });
}

/**
 * Create a new site and add to in-memory list.
 */
export async function createSite(input: CreateSiteInput): Promise<Site> {
  const newSite: Site = {
    _id: `s${Date.now()}`,
    name: input.name,
    active: input.active,
  };
  mockSites.push(newSite);
  return mockResponse(newSite);
}

/**
 * Update a site by ID.
 */
export async function updateSite(
  id: string,
  input: UpdateSiteInput
): Promise<Site> {
  const idx = mockSites.findIndex((s) => s._id === id);
  if (idx === -1) throw new Error("Site not found");
  mockSites[idx] = { ...mockSites[idx], ...input };
  return mockResponse(mockSites[idx]);
}
