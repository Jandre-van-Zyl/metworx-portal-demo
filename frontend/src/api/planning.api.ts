// frontend/src/api/planning.api.ts

import { api } from "./client";
import type {
  PlanningMonth,
  CreateMonthInput,
  UpdateMonthInput,
  PlanningMonthListResponse,
  UserMonthOpen,
  UserMonthListResponse,
  OpenMonthsForUserInput,
  CloseMonthsForUserInput,
  FuelTxn,
  FuelCreateInput,
  FuelUpdateInput,
  FuelTxnListResponse,
  AllowanceTxn,
  AllowanceCreateInput,
  AllowanceUpdateInput,
  AllowanceTxnListResponse,
  OtherTxn,
  OtherCreateInput,
  OtherUpdateInput,
  OtherTxnListResponse,
  CopyPreviousMonthInput,
  PlanningFilters,
  ReportFilters,
} from "../types/planning";

// ====== Planning Months API ======

export async function listMonths(
  params: PlanningFilters = {}
): Promise<PlanningMonthListResponse> {
  const { data } = await api.get<PlanningMonthListResponse>("/planning/months", {
    params,
  });
  return data;
}

export async function getMonth(id: string): Promise<PlanningMonth> {
  const { data } = await api.get<PlanningMonth>(`/planning/months/${id}`);
  return data;
}

export async function createMonth(
  payload: CreateMonthInput
): Promise<PlanningMonth> {
  const { data } = await api.post<PlanningMonth>("/planning/months", payload);
  return data;
}

export async function updateMonth(
  id: string,
  payload: UpdateMonthInput
): Promise<PlanningMonth> {
  const { data } = await api.patch<PlanningMonth>(
    `/planning/months/${id}`,
    payload
  );
  return data;
}

export async function deleteMonth(id: string): Promise<{ ok: boolean }> {
  const { data } = await api.delete<{ ok: boolean }>(`/planning/months/${id}`);
  return data;
}

// ====== User Month Access API ======

export async function listUserMonths(
  params: PlanningFilters = {}
): Promise<UserMonthListResponse> {
  const { data } = await api.get<UserMonthListResponse>(
    "/planning/user-months",
    {
      params,
    }
  );
  return data;
}

export async function openMonthsForUser(
  payload: OpenMonthsForUserInput
): Promise<{ ok: boolean; opened: number }> {
  const { data } = await api.post<{ ok: boolean; opened: number }>(
    "/planning/user-months/open",
    payload
  );
  return data;
}

export async function closeMonthsForUser(
  payload: CloseMonthsForUserInput
): Promise<{ ok: boolean; closed: number }> {
  const { data } = await api.post<{ ok: boolean; closed: number }>(
    "/planning/user-months/close",
    payload
  );
  return data;
}

// ====== Fuel Transactions API ======

export async function listFuel(
  params: PlanningFilters = {}
): Promise<FuelTxnListResponse> {
  const { data } = await api.get<FuelTxnListResponse>("/planning/fuel", {
    params,
  });
  return data;
}

export async function getFuelTxn(id: string): Promise<FuelTxn> {
  const { data } = await api.get<FuelTxn>(`/planning/fuel/${id}`);
  return data;
}

export async function createFuel(payload: FuelCreateInput): Promise<FuelTxn> {
  const { data } = await api.post<FuelTxn>("/planning/fuel", payload);
  return data;
}

export async function updateFuel(
  id: string,
  payload: FuelUpdateInput
): Promise<FuelTxn> {
  const { data } = await api.patch<FuelTxn>(`/planning/fuel/${id}`, payload);
  return data;
}

export async function deleteFuel(id: string): Promise<{ ok: boolean }> {
  const { data } = await api.delete<{ ok: boolean }>(`/planning/fuel/${id}`);
  return data;
}

// ====== Allowance Transactions API ======

export async function listAllowance(
  params: PlanningFilters = {}
): Promise<AllowanceTxnListResponse> {
  const { data } = await api.get<AllowanceTxnListResponse>(
    "/planning/allowance",
    {
      params,
    }
  );
  return data;
}

export async function getAllowanceTxn(id: string): Promise<AllowanceTxn> {
  const { data } = await api.get<AllowanceTxn>(`/planning/allowance/${id}`);
  return data;
}

export async function createAllowance(
  payload: AllowanceCreateInput
): Promise<AllowanceTxn> {
  const { data } = await api.post<AllowanceTxn>("/planning/allowance", payload);
  return data;
}

export async function updateAllowance(
  id: string,
  payload: AllowanceUpdateInput
): Promise<AllowanceTxn> {
  const { data } = await api.patch<AllowanceTxn>(
    `/planning/allowance/${id}`,
    payload
  );
  return data;
}

export async function deleteAllowance(id: string): Promise<{ ok: boolean }> {
  const { data } = await api.delete<{ ok: boolean }>(
    `/planning/allowance/${id}`
  );
  return data;
}

// ====== Other Transactions API ======

export async function listOther(
  params: PlanningFilters = {}
): Promise<OtherTxnListResponse> {
  const { data } = await api.get<OtherTxnListResponse>("/planning/other", {
    params,
  });
  return data;
}

export async function getOtherTxn(id: string): Promise<OtherTxn> {
  const { data } = await api.get<OtherTxn>(`/planning/other/${id}`);
  return data;
}

export async function createOther(payload: OtherCreateInput): Promise<OtherTxn> {
  const { data } = await api.post<OtherTxn>("/planning/other", payload);
  return data;
}

export async function updateOther(
  id: string,
  payload: OtherUpdateInput
): Promise<OtherTxn> {
  const { data } = await api.patch<OtherTxn>(`/planning/other/${id}`, payload);
  return data;
}

export async function deleteOther(id: string): Promise<{ ok: boolean }> {
  const { data } = await api.delete<{ ok: boolean }>(`/planning/other/${id}`);
  return data;
}

// ====== Copy Previous Month API ======

export async function copyPreviousMonth(
  payload: CopyPreviousMonthInput
): Promise<{ ok: boolean; copied: { fuel: number; allowance: number; other: number } }> {
  const { data } = await api.post<{
    ok: boolean;
    copied: { fuel: number; allowance: number; other: number };
  }>("/planning/copy-previous", payload);
  return data;
}

// ====== Reports API ======

export function buildPlanningCsvUrl(params: ReportFilters): string {
  const API_BASE = import.meta.env.VITE_API_URL?.replace(/\/+$/, "") ?? "";
  const query = new URLSearchParams();
  
  if (params.siteId) query.set("siteId", params.siteId);
  if (params.userId) query.set("userId", params.userId);
  if (params.finYear) query.set("finYear", String(params.finYear));
  if (params.monthId) query.set("monthId", params.monthId);
  if (params.categoryIds?.length) {
    query.set("categoryIds", params.categoryIds.join(","));
  }
  if (params.fromDate) query.set("fromDate", params.fromDate);
  if (params.toDate) query.set("toDate", params.toDate);

  return `${API_BASE}/reports/planning/csv?${query.toString()}`;
}

export function buildPlanningPdfUrl(params: ReportFilters): string {
  const API_BASE = import.meta.env.VITE_API_URL?.replace(/\/+$/, "") ?? "";
  const query = new URLSearchParams();
  
  if (params.siteId) query.set("siteId", params.siteId);
  if (params.userId) query.set("userId", params.userId);
  if (params.finYear) query.set("finYear", String(params.finYear));
  if (params.monthId) query.set("monthId", params.monthId);
  if (params.categoryIds?.length) {
    query.set("categoryIds", params.categoryIds.join(","));
  }
  if (params.fromDate) query.set("fromDate", params.fromDate);
  if (params.toDate) query.set("toDate", params.toDate);

  return `${API_BASE}/reports/planning/pdf?${query.toString()}`;
}

// ====== Utility Functions ======

export async function getActivePlanningMonths(): Promise<PlanningMonth[]> {
  const response = await listMonths({ active: true, limit: 100 });
  return response.data;
}

export async function getUserOpenMonths(userId: string): Promise<UserMonthOpen[]> {
  const response = await listUserMonths({ userId, limit: 100 });
  return response.data;
}

// Export organized API object
export const PlanningAPI = {
  // Months
  listMonths,
  getMonth,
  createMonth,
  updateMonth,
  deleteMonth,
  
  // User Months
  listUserMonths,
  openMonthsForUser,
  closeMonthsForUser,
  
  // Fuel
  listFuel,
  getFuelTxn,
  createFuel,
  updateFuel,
  deleteFuel,
  
  // Allowance
  listAllowance,
  getAllowanceTxn,
  createAllowance,
  updateAllowance,
  deleteAllowance,
  
  // Other
  listOther,
  getOtherTxn,
  createOther,
  updateOther,
  deleteOther,
  
  // Copy & Reports
  copyPreviousMonth,
  buildPlanningCsvUrl,
  buildPlanningPdfUrl,
  
  // Utilities
  getActivePlanningMonths,
  getUserOpenMonths,
};
