// frontend/src/types/planning.ts

import { ObjectId } from './common';

// ====== Planning Month Types ======

export interface PlanningMonth {
  _id: ObjectId;
  code: string; // e.g., "2025-01"
  name: string; // e.g., "January 2025"
  fromDate: string; // ISO date
  toDate: string; // ISO date
  financialYear: number; // e.g., 2025
  active: boolean; // globally open/closed
  createdAt?: string;
  updatedAt?: string;
}

export interface CreateMonthInput {
  code: string;
  name: string;
  fromDate: string;
  toDate: string;
  financialYear: number;
  active?: boolean;
}

export interface UpdateMonthInput {
  name?: string;
  fromDate?: string;
  toDate?: string;
  financialYear?: number;
  active?: boolean;
}

// ====== User Month Access Types ======

export interface UserMonthOpen {
  _id: ObjectId;
  userId: ObjectId;
  monthId: ObjectId;
  user?: {
    _id: ObjectId;
    name: string;
    email: string;
  };
  month?: PlanningMonth;
  createdAt?: string;
}

export interface OpenMonthsForUserInput {
  userId: ObjectId;
  monthIds: ObjectId[];
}

export interface CloseMonthsForUserInput {
  userId: ObjectId;
  monthIds: ObjectId[];
}

// ====== Fuel Transaction Types ======

export interface FuelTxn {
  _id: ObjectId;
  userId: ObjectId;
  siteId: ObjectId;
  monthId: ObjectId;
  categoryId: ObjectId;
  litres: number;
  amount: number;
  date: string; // ISO date
  notes?: string;
  user?: {
    _id: ObjectId;
    name: string;
    email: string;
  };
  site?: {
    _id: ObjectId;
    name: string;
  };
  month?: PlanningMonth;
  category?: {
    _id: ObjectId;
    name: string;
  };
  createdAt?: string;
  updatedAt?: string;
}

export interface FuelCreateInput {
  userId: ObjectId;
  siteId: ObjectId;
  monthId: ObjectId;
  categoryId: ObjectId;
  litres: number;
  amount: number;
  date: string;
  notes?: string;
}

export interface FuelUpdateInput {
  litres?: number;
  amount?: number;
  date?: string;
  notes?: string;
  categoryId?: ObjectId;
}

// ====== Allowance Transaction Types ======

export interface AllowanceTxn {
  _id: ObjectId;
  userId: ObjectId;
  siteId: ObjectId;
  monthId: ObjectId;
  route: string;
  distance: number; // km
  tripsPerWeek: number;
  frequency: string; // "weekly" | "monthly" | "daily"
  amount: number;
  notes?: string;
  user?: {
    _id: ObjectId;
    name: string;
    email: string;
  };
  site?: {
    _id: ObjectId;
    name: string;
  };
  month?: PlanningMonth;
  createdAt?: string;
  updatedAt?: string;
}

export interface AllowanceCreateInput {
  userId: ObjectId;
  siteId: ObjectId;
  monthId: ObjectId;
  route: string;
  distance: number;
  tripsPerWeek: number;
  frequency: string;
  amount: number;
  notes?: string;
}

export interface AllowanceUpdateInput {
  route?: string;
  distance?: number;
  tripsPerWeek?: number;
  frequency?: string;
  amount?: number;
  notes?: string;
}

// ====== Other Transaction Types ======

export interface OtherTxn {
  _id: ObjectId;
  userId: ObjectId;
  siteId: ObjectId;
  monthId: ObjectId;
  categoryId: ObjectId;
  amount: number;
  description: string;
  date: string; // ISO date
  user?: {
    _id: ObjectId;
    name: string;
    email: string;
  };
  site?: {
    _id: ObjectId;
    name: string;
  };
  month?: PlanningMonth;
  category?: {
    _id: ObjectId;
    name: string;
  };
  createdAt?: string;
  updatedAt?: string;
}

export interface OtherCreateInput {
  userId: ObjectId;
  siteId: ObjectId;
  monthId: ObjectId;
  categoryId: ObjectId;
  amount: number;
  description: string;
  date: string;
}

export interface OtherUpdateInput {
  categoryId?: ObjectId;
  amount?: number;
  description?: string;
  date?: string;
}

// ====== Filter Types ======

export interface PlanningFilters {
  q?: string; // general search
  siteId?: ObjectId;
  userId?: ObjectId;
  finYear?: number;
  monthId?: ObjectId;
  categoryId?: ObjectId;
  active?: boolean;
  page?: number;
  limit?: number;
  sort?: string;
}

export interface ReportFilters {
  siteId?: ObjectId;
  userId?: ObjectId;
  finYear?: number;
  monthId?: ObjectId;
  categoryIds?: ObjectId[];
  fromDate?: string;
  toDate?: string;
}

// ====== Pagination Types ======

export interface PagedResult<T> {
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

// ====== Copy Previous Types ======

export interface CopyPreviousMonthInput {
  userId: ObjectId;
  fromMonthId: ObjectId;
  toMonthId: ObjectId;
  copyFuel?: boolean;
  copyAllowance?: boolean;
  copyOther?: boolean;
}

// ====== Constants and Enums ======

export const ALLOWANCE_FREQUENCIES = [
  'daily',
  'weekly', 
  'monthly'
] as const;

export type AllowanceFrequency = typeof ALLOWANCE_FREQUENCIES[number];

export const TRANSACTION_CATEGORIES = {
  FUEL: 'fuel',
  ACCOMMODATION: 'accommodation',
  TRAVEL_AIR: 'travel-air',
  TRAVEL_GROUND: 'travel-ground',
  MEALS: 'meals',
  INTERNET: 'internet',
  PPE: 'ppe',
  TRAINING: 'training',
  OTHER: 'other'
} as const;

// ====== API Response Types ======

export type PlanningMonthListResponse = PagedResult<PlanningMonth>;
export type UserMonthListResponse = PagedResult<UserMonthOpen>;
export type FuelTxnListResponse = PagedResult<FuelTxn>;
export type AllowanceTxnListResponse = PagedResult<AllowanceTxn>;
export type OtherTxnListResponse = PagedResult<OtherTxn>;