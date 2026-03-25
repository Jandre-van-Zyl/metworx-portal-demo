// frontend/src/api/focus.api.ts
import { api } from "./client";
import type {
  Interviewee,
  IntervieweeFilters,
  CreateIntervieweeInput,
  UpdateIntervieweeInput,
  Paginated,
  BirthdayReportItem,
  PhotoReportItem,
  PhotoOrientation,
  ProfileReportData,
} from "../types/focus";

/** -------- Interviewees CRUD -------- */

export async function listInterviewees(
  params: IntervieweeFilters = {}
): Promise<Paginated<Interviewee>> {
  const { data } = await api.get<Paginated<Interviewee>>("/focus", {
    params,
  });
  return data;
}

export async function getInterviewee(id: string): Promise<Interviewee> {
  const { data } = await api.get<Interviewee>(`/focus/${id}`);
  return data;
}

export async function createInterviewee(
  payload: CreateIntervieweeInput
): Promise<Interviewee> {
  const { data } = await api.post<Interviewee>("/focus", payload);
  return data;
}

export async function updateInterviewee(
  id: string,
  payload: UpdateIntervieweeInput
): Promise<Interviewee> {
  const { data } = await api.put<Interviewee>(`/focus/${id}`, payload);
  return data;
}

export async function deleteInterviewee(
  id: string
): Promise<{ ok: boolean }> {
  const { data } = await api.delete<{ ok: boolean }>(`/focus/${id}`);
  return data;
}

/** -------- Photo Upload -------- */

export async function uploadIntervieweePhoto(
  id: string,
  file: File
): Promise<Interviewee> {
  const form = new FormData();
  form.append("photo", file);
  const { data } = await api.post<Interviewee>(
    `/focus/${id}/photo`,
    form,
    {
      headers: { "Content-Type": "multipart/form-data" },
    }
  );
  return data;
}

/** -------- Reports (data APIs) -------- */

export async function reportBirthdays(params: {
  siteId?: string;
  month: number;
}): Promise<BirthdayReportItem[]> {
  const { data } = await api.get<BirthdayReportItem[]>(
    "/focus/reports/birthdays",
    { params }
  );
  return data;
}

export async function reportPhotos(params: {
  siteId?: string;
  orientation?: PhotoOrientation;
}): Promise<PhotoReportItem[]> {
  const { data } = await api.get<PhotoReportItem[]>(
    "/focus/reports/photos",
    { params }
  );
  return data;
}

export async function reportProfile(
  id: string
): Promise<ProfileReportData> {
  const { data } = await api.get<ProfileReportData>(
    `/focus/reports/profile/${id}`
  );
  return data;
}

/** -------- Report Print URL helpers -------- */

const API_BASE = import.meta.env.VITE_API_URL?.replace(/\/+$/, "") ?? "";

export function buildBirthdayReportUrl(params: {
  siteId?: string;
  month: number;
}) {
  const query = new URLSearchParams();
  if (params.siteId) query.set("siteId", params.siteId);
  query.set("month", String(params.month));
  return `${API_BASE}/focus/reports/birthdays?${query.toString()}`;
}

export function buildPhotoReportUrl(params: {
  siteId?: string;
  orientation?: PhotoOrientation;
}) {
  const query = new URLSearchParams();
  if (params.siteId) query.set("siteId", params.siteId);
  if (params.orientation) query.set("orientation", params.orientation);
  return `${API_BASE}/focus/reports/photos?${query.toString()}`;
}

export function buildProfileReportUrl(id: string) {
  return `${API_BASE}/focus/reports/profile/${id}`;
}
