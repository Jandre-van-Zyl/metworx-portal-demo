// frontend/src/types/assets.ts

import { ObjectId } from './common';

export type AssetStatus = "available" | "checked_out" | "archived";

export interface AssetHistoryEntry {
  action: "checkout" | "return";
  actorId: ObjectId;
  at: string;
  notes?: string;
}

export interface AssetItem {
  _id: ObjectId;
  assetNumber?: string;
  name: string;
  description?: string;
  status?: AssetStatus;
  assignedTo?: ObjectId;
  inCareOf?: ObjectId;
  siteId?: ObjectId;
  categoryId?: ObjectId;
  manufacturer?: string;
  model?: string;
  serialNumber?: string;
  insured?: boolean;
  insuredValue?: number;
  conditionNotes?: string;
  dueDate?: string;
  history?: AssetHistoryEntry[];
  createdAt?: string;
  updatedAt?: string;
}

export interface AssetPayload {
  assetNumber?: string;
  name: string;
  description?: string;
  assignedTo?: ObjectId;
  status?: AssetStatus;
  siteId?: ObjectId;
  categoryId?: ObjectId;
  manufacturer?: string;
  model?: string;
  serialNumber?: string;
  insured?: boolean;
  insuredValue?: number;
}

export interface CheckoutPayload {
  borrowerId: ObjectId;
  siteId?: ObjectId;
  dueDate?: string;
  notes?: string;
}

export interface AssetFilters {
  q?: string;
  siteId?: ObjectId;
  categoryId?: ObjectId;
  status?: AssetStatus;
  manufacturer?: string;
  model?: string;
  serialNumber?: string;
  page?: number;
  limit?: number;
  sort?: string;
}

export interface AssetListResponse {
  data: AssetItem[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    pages: number;
    hasNext: boolean;
    hasPrev: boolean;
  };
}
