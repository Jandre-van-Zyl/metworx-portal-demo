// frontend/src/api/library.api.ts
import { api } from "./client";
import type { LibraryItem, LibraryPayload, LibraryCheckoutPayload, LibraryFilters, LibraryListResponse } from "../types/library";

export async function listLibrary(
  params?: LibraryFilters & { page?: number; limit?: number; sort?: string }
): Promise<LibraryListResponse> {
  const { data } = await api.get<LibraryListResponse>("/library", { params });
  return data;
}

export async function getLibraryItem(id: string) {
  const { data } = await api.get<LibraryItem>(`/library/${id}`);
  return data;
}

export async function createLibraryItem(
  payload: Partial<LibraryPayload>
): Promise<LibraryItem> {
  const { data } = await api.post<LibraryItem>("/library", payload);
  return data;
}

export async function updateLibraryItem(
  id: string,
  payload: Partial<LibraryPayload>
): Promise<LibraryItem> {
  const { data } = await api.put<LibraryItem>(`/library/${id}`, payload);
  return data;
}

export async function deleteLibraryItem(id: string) {
  const { data } = await api.delete<{ ok: boolean }>(`/library/${id}`);
  return data;
}

export async function checkoutLibraryItem(id: string, payload: LibraryCheckoutPayload) {
  const { data } = await api.post<LibraryItem>(`/library/${id}/checkout`, payload);
  return data;
}

export async function returnLibraryItem(id: string, payload?: { conditionNotes?: string }) {
  const { data } = await api.post<LibraryItem>(`/library/${id}/return`, payload ?? {});
  return data;
}

// ====== Export Functions ======

export function buildLibraryCsvUrl(params: LibraryFilters = {}): string {
  const API_BASE = import.meta.env.VITE_API_URL?.replace(/\/+$/, "") ?? "";
  const query = new URLSearchParams();
  
  if (params.siteId) query.set("siteId", params.siteId);
  if (params.categoryId) query.set("categoryId", params.categoryId);
  if (params.type) query.set("type", params.type);
  if (params.status) query.set("status", params.status);
  if (params.author) query.set("author", params.author);
  if (params.q) query.set("q", params.q);

  return `${API_BASE}/library/export/csv?${query.toString()}`;
}

export function buildLibraryPdfUrl(params: LibraryFilters = {}): string {
  const API_BASE = import.meta.env.VITE_API_URL?.replace(/\/+$/, "") ?? "";
  const query = new URLSearchParams();
  
  if (params.siteId) query.set("siteId", params.siteId);
  if (params.categoryId) query.set("categoryId", params.categoryId);
  if (params.type) query.set("type", params.type);
  if (params.status) query.set("status", params.status);
  if (params.author) query.set("author", params.author);
  if (params.q) query.set("q", params.q);

  return `${API_BASE}/library/export/pdf?${query.toString()}`;
}

export function buildPrintSlipUrl(itemId: string): string {
  const API_BASE = import.meta.env.VITE_API_URL?.replace(/\/+$/, "") ?? "";
  return `${API_BASE}/library/${itemId}/print-slip`;
}

export const LibraryAPI = {
  list: listLibrary,
  get: getLibraryItem,
  create: createLibraryItem,
  update: updateLibraryItem,
  remove: deleteLibraryItem,
  checkout: checkoutLibraryItem,
  returnItem: returnLibraryItem,
  buildCsvUrl: buildLibraryCsvUrl,
  buildPdfUrl: buildLibraryPdfUrl,
  buildPrintSlipUrl: buildPrintSlipUrl,
};
