// frontend/src/api/assets.api.ts
import { api } from "./client";
import type { AssetItem, AssetFilters, AssetPayload, CheckoutPayload as AssetCheckoutPayload, AssetListResponse } from "../types/assets";

export async function listAssets(
  params?: AssetFilters & { page?: number; limit?: number; sort?: string }
): Promise<AssetListResponse> {
  const { data } = await api.get<AssetListResponse>("/assets", { params });
  return data;
}

export async function getAsset(id: string): Promise<AssetItem> {
  const { data } = await api.get<AssetItem>(`/assets/${id}`);
  return data;
}

export const getAssetById = getAsset;

export async function createAsset(
  payload: Partial<AssetPayload>
): Promise<AssetItem> {
  const { data } = await api.post<AssetItem>("/assets", payload);
  return data;
}

export async function updateAsset(id: string, payload: Partial<AssetPayload>) {
  const { data } = await api.put<AssetItem>(`/assets/${id}`, payload);
  return data;
}

export async function deleteAsset(id: string) {
  const { data } = await api.delete<{ ok: boolean }>(`/assets/${id}`);
  return data;
}

export async function checkoutAsset(
  id: string,
  payload: AssetCheckoutPayload | string
) {
  const body =
    typeof payload === "string"
      ? { borrowerId: payload }
      : payload;
  const { data } = await api.post<AssetItem>(`/assets/${id}/checkout`, body);
  return data;
}

export async function returnAsset(
  id: string,
  payload?: { conditionNotes?: string }
) {
  const { data } = await api.post<AssetItem>(`/assets/${id}/return`, payload ?? {});
  return data;
}

// ====== Export Functions ======

export function buildAssetsCsvUrl(params: AssetFilters = {}): string {
  const API_BASE = import.meta.env.VITE_API_URL?.replace(/\/+$/, "") ?? "";
  const query = new URLSearchParams();
  
  if (params.siteId) query.set("siteId", params.siteId);
  if (params.categoryId) query.set("categoryId", params.categoryId);
  if (params.status) query.set("status", params.status);
  if (params.manufacturer) query.set("manufacturer", params.manufacturer);
  if (params.model) query.set("model", params.model);
  if (params.serialNumber) query.set("serialNumber", params.serialNumber);
  if (params.q) query.set("q", params.q);

  return `${API_BASE}/assets/export/csv?${query.toString()}`;
}

export function buildAssetsPdfUrl(params: AssetFilters = {}): string {
  const API_BASE = import.meta.env.VITE_API_URL?.replace(/\/+$/, "") ?? "";
  const query = new URLSearchParams();
  
  if (params.siteId) query.set("siteId", params.siteId);
  if (params.categoryId) query.set("categoryId", params.categoryId);
  if (params.status) query.set("status", params.status);
  if (params.manufacturer) query.set("manufacturer", params.manufacturer);
  if (params.model) query.set("model", params.model);
  if (params.serialNumber) query.set("serialNumber", params.serialNumber);
  if (params.q) query.set("q", params.q);

  return `${API_BASE}/assets/export/pdf?${query.toString()}`;
}

export function buildAssetPrintSlipUrl(assetId: string): string {
  const API_BASE = import.meta.env.VITE_API_URL?.replace(/\/+$/, "") ?? "";
  return `${API_BASE}/assets/${assetId}/print-slip`;
}

export const AssetsAPI = {
  list: listAssets,
  get: getAsset,
  create: createAsset,
  update: updateAsset,
  remove: deleteAsset,
  checkout: checkoutAsset,
  return: returnAsset,
  buildCsvUrl: buildAssetsCsvUrl,
  buildPdfUrl: buildAssetsPdfUrl,
  buildPrintSlipUrl: buildAssetPrintSlipUrl,
};
