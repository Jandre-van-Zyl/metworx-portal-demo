// frontend/src/types/sites.ts

import { ObjectId } from './common';

/** Site entity used across the app. */
export interface Site {
    _id: ObjectId;
    name: string;
    active: boolean;
    createdAt?: string;
    updatedAt?: string;
  }
  
  /** Query parameters for listing sites. */
  export interface SiteListParams {
    query?: string;    // search across name
    active?: boolean;  // filter by active status
    page?: number;     // 1-based
    limit?: number;    // page size
  }
  
  /** Generic pagination envelope (reuse if needed). */
  export interface Paginated<T> {
    data: T[];
    page: number;
    limit: number;
    total: number;
  }
  
  /** Response shape for GET /sites. */
  export type SiteListResponse = Paginated<Site>;
  
  /** Input payload to create a site. */
  export interface CreateSiteInput {
    name: string;
    active: boolean;
  }
  
  /** Payload to update a site (partial). */
  export interface UpdateSiteInput {
    name?: string;
    active?: boolean;
  }
  