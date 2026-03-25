// frontend/src/types/toolkit.ts
import { ObjectId } from "./common";

export type ToolkitType = "Active" | "Archive";

export interface Attachment {
  filename: string;
  originalName: string;
  mimeType: string;
  size: number;
  /** Public URL served from /uploads */
  url: string;
}

export interface ToolkitFile {
  _id: ObjectId;
  module: ObjectId; // ToolkitModule._id
  version: number; // newest wins
  attachment: Attachment;
  uploadedBy?: ObjectId; // or a user summary if backend populates later
  uploadedAt: string; // ISO
  notes?: string;

  createdAt?: string;
  updatedAt?: string;

  // Optional denormalised metadata returned by list endpoints
  moduleId?: ObjectId;
  moduleCode?: string;
  moduleName?: string;
  categoryName?: string;
  siteName?: string;
  uploadedByName?: string;
  filename?: string;
  mimetype?: string;
  size?: number;
  originalName?: string;
  fileUrl?: string;
  moduleTitle?: string;
}

export interface ToolkitModule {
  _id: ObjectId;
  code: string;
  name: string;
  title?: string;
  description?: string;
  /** Deprecated: use documentCategoryId */
  category?: ObjectId; // Category._id
  /** Primary document category reference */
  documentCategoryId?: ObjectId;
  /** Deprecated: use siteId */
  site?: ObjectId; // Site._id
  /** Primary site reference */
  siteId?: ObjectId;
  type?: ToolkitType;
  keywords?: string[];
  modifiedAt?: string;
  createdBy?: ObjectId;
  modifiedBy?: string;

  createdAt?: string;
  updatedAt?: string;
}

/** Query params for listing/searching modules */
export interface ToolkitQuery {
  page?: number;
  pageSize?: number;
  search?: string;
  type?: ToolkitType;
  site?: ObjectId;
  category?: ObjectId;
}

/** API envelope for paginated lists */
export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  pageSize: number;
  /** Alternative property names some endpoints use */
  results?: T[];
  limit?: number;
}

export interface ToolkitModuleInput {
  code: string;
  name: string;
  type: ToolkitType;
  description?: string;
  documentCategoryId?: ObjectId;
  siteId?: ObjectId;
  keywords?: string[];
}

export type ToolkitModuleUpdateInput = Partial<ToolkitModuleInput>;

export interface ToolkitCategory {
  _id: ObjectId;
  name: string;
  description?: string;
}

export interface ToolkitSite {
  _id: ObjectId;
  name: string;
  active: boolean;
}

export interface ApiError {
  message: string;
  status?: number;
}

export type CreateToolkitModuleInput = ToolkitModuleInput & {
  title?: string;
  categoryId?: ObjectId;
};

export type UpdateToolkitModuleInput = ToolkitModuleUpdateInput & {
  title?: string;
  categoryId?: ObjectId;
};

export interface UploadToolkitFileInput {
  moduleId: ObjectId;
  file: File;
}
