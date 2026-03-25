// frontend/src/types/library.ts

import { ObjectId } from './common';

export type LibraryStatus = "available" | "checked_out" | "archived";

export interface LibraryHistoryEntry {
  action: "checkout" | "return";
  actorId: ObjectId;
  at: string;
  notes?: string;
}

export interface LibraryItem {
  _id: ObjectId;
  itemNumber?: string;
  type?: string;
  categoryId: ObjectId;
  title: string;
  description?: string;
  author?: string;
  about?: string;
  notes?: string;
  price?: number;
  publicationDate?: string;
  siteId: ObjectId;
  status: LibraryStatus;
  inCareOf?: ObjectId;
  dueDate?: string;
  history?: LibraryHistoryEntry[];
  createdAt?: string;
  updatedAt?: string;
}

export interface LibraryPayload {
  itemNumber?: string;
  type?: string;
  categoryId: ObjectId;
  title: string;
  description?: string;
  author?: string;
  about?: string;
  notes?: string;
  price?: number;
  publicationDate?: string;
  siteId: ObjectId;
  status?: LibraryStatus;
  inCareOf?: ObjectId;
}

export interface LibraryCheckoutPayload {
  borrowerId: ObjectId;
  siteId: ObjectId;
  dueDate?: string;
  notes?: string;
}

export interface LibraryFilters {
  q?: string;
  siteId?: ObjectId;
  categoryId?: ObjectId;
  type?: string;
  status?: LibraryStatus;
  author?: string;
  inCareOf?: ObjectId;
  page?: number;
  limit?: number;
  sort?: string;
}

export interface LibraryListResponse {
  data: LibraryItem[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    pages: number;
    hasNext: boolean;
    hasPrev: boolean;
  };
}
