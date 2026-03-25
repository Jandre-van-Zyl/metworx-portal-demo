/**
 * Users API
 *
 * Wraps the /api/users endpoints. All mutating operations require
 * admin or site_admin privileges (enforced server-side).
 */
import { api } from "./client";
import type {
  User,
  UserListParams,
  UserListResponse,
  CreateUserInput,
  UpdateUserInput,
} from "../types/users";

/** Fetch a paginated, filtered list of users. */
export async function listUsers(
  params: UserListParams = {}
): Promise<UserListResponse> {
  const { data } = await api.get<UserListResponse>("/users", { params });
  return data;
}

/** Create a new user. Admin only. */
export async function createUser(input: CreateUserInput): Promise<User> {
  const { data } = await api.post<User>("/users", input);
  return data;
}

/** Update an existing user — role, sites, active status or password. */
export async function updateUser(
  id: string,
  input: UpdateUserInput
): Promise<User> {
  const { data } = await api.put<User>(`/users/${id}`, input);
  return data;
}

/** Deactivate (soft-delete) a user by setting active = false. */
export async function deactivateUser(id: string): Promise<User> {
  return updateUser(id, { active: false });
}
