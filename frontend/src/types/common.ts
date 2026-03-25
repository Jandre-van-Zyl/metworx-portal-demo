// frontend/src/types/common.ts

// ---------- Common Types ----------
export type ObjectId = string; // MongoDB ObjectId represented as string in frontend

// ---------- Pagination Envelope ----------
export interface Paged<T> {
  data: T[];
  page: number;
  pageSize: number;
  total: number;
}

// ---------- Category Types ----------
export type CategoryType =
  | "toolkit"
  | "reimbursives"
  | "asset"
  | "library"
  | "other";

export interface Category {
  _id: ObjectId;
  type: CategoryType;
  name: string;
  description?: string;
  active: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface CategoryPayload {
  type: CategoryType;
  name: string;
  description?: string;
  active?: boolean;
}

export type UpsertCategoryPayload = CategoryPayload;

// ---------- Common filter helpers ----------
export type WithSearch = { q?: string };
export type WithPaging = { page?: number; limit?: number };
export type SortParam = { sort?: string; sortBy?: string; sortOrder?: 'asc' | 'desc' };

// ---------- Export types ----------
export interface CsvExportParams {
  siteId?: ObjectId;
  categoryId?: ObjectId;
  fromDate?: string;
  toDate?: string;
  format?: 'csv';
}

export interface PdfExportParams {
  siteId?: ObjectId;
  categoryId?: ObjectId;
  fromDate?: string;
  toDate?: string;
  format?: 'pdf';
}

// ---------- Pagination Response ----------
export interface PaginatedResponse<T> {
  data: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    pages: number;
    hasNext: boolean;
    hasPrev: boolean;
  };
}

// ---------- Site primitive ----------
export interface SiteRef {
  _id: string;
  name: string;
  active: boolean;
}
