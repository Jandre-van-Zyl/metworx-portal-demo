// frontend/src/types/users.ts

import { ObjectId } from './common';

/** Roles supported across the app. Matches the backend enum. */
export type Role = "admin" | "site_admin" | "user";

/** Minimal Site ref used inside User. */
export type SiteId = ObjectId;

/** User entity shape returned by the API and used in UI. */
export interface User {
  _id: ObjectId;
  name: string;
  email: string;
  role: Role;
  /** Array of Site IDs the user belongs to. */
  sites: SiteId[];
  active: boolean;
  createdAt?: string;
  updatedAt?: string;
}

/** List query params for Users table. Mirrors backend contract. */
export interface UserListParams {
  query?: string;       // search across name/email
  site?: ObjectId;      // filter by site id
  role?: Role;          // filter by role
  active?: boolean;     // filter by active status
  page?: number;        // 1-based
  limit?: number;       // page size
}

/** Generic pagination envelope used by list endpoints. */
export interface Paginated<T> {
  data: T[];
  page: number;   // 1-based
  limit: number;  // page size
  total: number;  // total records
}

/** Response shape for GET /users (paginated). */
export type UserListResponse = Paginated<User>;

/** Payload to create a user. */
export interface CreateUserInput {
  name: string;
  email: string;
  password: string;
  role: Role;
  sites: SiteId[];
  active: boolean;
}

/** Payload to update a user (partial). */
export interface UpdateUserInput {
  name?: string;
  email?: string;
  password?: string;  // optional; when present, resets password
  role?: Role;
  sites?: SiteId[];
  active?: boolean;
}
