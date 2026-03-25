// frontend/src/api/categories.api.ts
import { api } from "./client";
import type {
  Category,
  CategoryPayload,
  CategoryType,
  Paged,
} from "../types/common";

export interface CategoryListParams {
  type?: CategoryType;
  q?: string;
  page?: number;
  pageSize?: number;
}

export async function listCategories(params?: CategoryListParams) {
  const { data } = await api.get<Paged<Category>>("/categories", { params });
  return data;
}

export async function getCategory(id: string) {
  const { data } = await api.get<Category>(`/categories/${id}`);
  return data;
}

export async function createCategory(payload: CategoryPayload) {
  const { data } = await api.post<Category>("/categories", payload);
  return data;
}

export async function updateCategory(id: string, payload: CategoryPayload) {
  const { data } = await api.put<Category>(`/categories/${id}`, payload);
  return data;
}

export async function deleteCategory(id: string) {
  const { data } = await api.delete<{ ok: boolean }>(`/categories/${id}`);
  return data;
}

export async function toggleCategory(id: string, active: boolean) {
  const { data } = await api.patch<Category>(`/categories/${id}/toggle`, {
    active,
  });
  return data;
}

export const CategoriesAPI = {
  list: listCategories,
  get: getCategory,
  create: createCategory,
  update: updateCategory,
  remove: deleteCategory,
  toggle: toggleCategory,
};
