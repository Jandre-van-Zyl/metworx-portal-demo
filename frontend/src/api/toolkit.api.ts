// frontend/src/api/toolkit.api.ts
import { api } from "./client";
import type {
  PaginatedResponse,
  ToolkitFile,
  ToolkitModule,
  ToolkitModuleInput,
  ToolkitModuleUpdateInput,
  ToolkitQuery,
} from "../types/toolkit";

const BASE = "/toolkit";
const MODULES_PATH = `${BASE}/modules`;
const FILES_PATH = `${BASE}/files`;

type PaginatedResult<T> = PaginatedResponse<T>;

type ListModulesParams = ToolkitQuery & {
  q?: string;
  siteId?: string;
  categoryId?: string;
  limit?: number;
  sort?: string;
};

type ListUploadsParams = {
  q?: string;
  siteId?: string;
  categoryId?: string;
  from?: string;
  to?: string;
  page?: number;
  limit?: number;
  sort?: string;
};

type ListModuleUploadsParams = {
  page?: number;
  limit?: number;
  sort?: string;
};

type DeleteModuleFileParams = {
  moduleId: string;
  fileId: string;
};

type UploadModuleFilesParams = {
  moduleId: string;
  files: File[];
  categoryId?: string;
};

// ---------- Modules ----------
export async function listModules(
  params: ListModulesParams = {}
): Promise<PaginatedResult<ToolkitModule>> {
  const { pageSize, search, site, category, ...rest } = params;
  const requestParams = cleanse({
    q: search ?? rest.q,
    siteId: site ?? rest.siteId,
    categoryId: category ?? rest.categoryId,
    type: rest.type,
    page: rest.page,
    limit: rest.limit ?? pageSize,
    sort: rest.sort,
  });

  const { data } = await api.get<PaginatedResult<ToolkitModule>>(
    BASE, // Use /api/toolkit for listing, not /api/toolkit/modules
    { params: requestParams }
  );
  return data;
}

export async function getModule(id: string): Promise<ToolkitModule> {
  const { data } = await api.get<{ module?: ToolkitModule } | ToolkitModule>(
    `${MODULES_PATH}/${id}`
  );
  return (data as { module?: ToolkitModule }).module ?? (data as ToolkitModule);
}

export async function createModule(
  payload: ToolkitModuleInput
): Promise<ToolkitModule> {
  const body = normalizeModulePayload(payload);
  const { data } = await api.post<ToolkitModule>(MODULES_PATH, body);
  return data;
}

export const saveModule = createModule;

export async function updateModule(
  id: string,
  payload: ToolkitModuleUpdateInput
): Promise<ToolkitModule> {
  const body = normalizeModulePayload(payload);
  const { data } = await api.put<ToolkitModule>(`${MODULES_PATH}/${id}`, body);
  return data;
}

export async function deleteModule(
  id: string
): Promise<{ success?: boolean } | { message?: string }> {
  const { data } = await api.delete<{ success?: boolean; message?: string }>(
    `${MODULES_PATH}/${id}`
  );
  return data;
}

// ---------- Uploads (per module) ----------
export async function listModuleUploads(
  moduleId: string,
  params: ListModuleUploadsParams = {}
): Promise<PaginatedResult<ToolkitFile>> {
  const requestParams = cleanse({
    page: params.page,
    limit: params.limit,
    sort: params.sort,
  });

  const { data } = await api.get<PaginatedResult<ToolkitFile>>(
    `${MODULES_PATH}/${moduleId}/files`,
    { params: requestParams }
  );
  return data;
}

export async function uploadModuleFiles({
  moduleId,
  files,
  categoryId,
}: UploadModuleFilesParams): Promise<{ uploaded: ToolkitFile[] }> {
  const form = new FormData();
  files.forEach((file) => form.append("files", file));
  if (categoryId) form.append("categoryId", categoryId);

  const { data } = await api.post<{ uploaded: ToolkitFile[] }>(
    `${MODULES_PATH}/${moduleId}/files`,
    form,
    {
      headers: { "Content-Type": "multipart/form-data" },
    }
  );
  return data;
}

export async function deleteModuleFile({
  moduleId,
  fileId,
}: DeleteModuleFileParams): Promise<{ success?: boolean }> {
  const { data } = await api.delete<{ success?: boolean }>(
    `${MODULES_PATH}/${moduleId}/files/${fileId}`
  );
  return data;
}

export function downloadFileUrl(moduleId: string, fileId: string): string {
  const base = api.defaults.baseURL?.replace(/\/$/, "") ?? "";
  return `${base}${MODULES_PATH}/${moduleId}/files/${fileId}/download`;
}

// ---------- Uploads (global) ----------
export async function listUploads(
  params: ListUploadsParams = {}
): Promise<PaginatedResult<ToolkitFile>> {
  const requestParams = cleanse({
    q: params.q,
    siteId: params.siteId,
    categoryId: params.categoryId,
    from: params.from,
    to: params.to,
    page: params.page,
    limit: params.limit,
    sort: params.sort,
  });

  const { data } = await api.get<PaginatedResult<ToolkitFile>>(`${BASE}/uploads`, {
    params: requestParams,
  });
  return data;
}

// ---------- Backwards compatibility helpers ----------
export async function uploadFile(
  moduleId: string,
  payload: File | FormData
) {
  if (payload instanceof FormData) {
    const { data } = await api.post(`${MODULES_PATH}/${moduleId}/files`, payload, {
      headers: { "Content-Type": "multipart/form-data" },
    });
    return data;
  }
  return uploadModuleFiles({ moduleId, files: [payload] });
}

export async function deleteFile(fileId: string) {
  const { data } = await api.delete(`${FILES_PATH}/${fileId}`);
  return data;
}

export const ToolkitAPI = {
  list: listModules,
  get: getModule,
  create: createModule,
  save: saveModule,
  update: updateModule,
  remove: deleteModule,
  uploadFile,
  uploadModuleFiles,
  deleteFile,
  deleteModuleFile,
  listModuleUploads,
  listUploads,
  downloadFileUrl,
};

export async function listToolkitFiles(
  params?: ListUploadsParams
): Promise<PaginatedResult<ToolkitFile>> {
  return listUploads(params);
}

function normalizeModulePayload(
  payload: ToolkitModuleInput | ToolkitModuleUpdateInput
) {
  const keywordsArray = Array.isArray(payload.keywords)
    ? payload.keywords.filter(Boolean)
    : undefined;

  return {
    ...payload,
    keywords: keywordsArray,
  };
}

function cleanse<T extends Record<string, unknown>>(params: T): Partial<T> {
  return Object.fromEntries(
    Object.entries(params).filter(([, value]) =>
      Array.isArray(value) ? value.length > 0 : value !== undefined && value !== ""
    )
  ) as Partial<T>;
}
