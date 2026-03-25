// frontend/src/types/focus.ts
import { ObjectId } from "./common";

export type BehaviourTag =
  | "quiet"
  | "outspoken"
  | "engaged"
  | "disengaged"
  | "collaborative"
  | "independent"
  | "punctual"
  | "late"
  | "detail_oriented"
  | "big_picture";

// Updated to match backend familyMemberSchema
export interface FamilyMember {
  relationship: "Spouse" | "Child" | "Parent" | "Sibling" | "Other";
  name: string;
  age?: number;
  occupation?: string;
}

// Updated to match backend educationSchema
export interface EducationItem {
  institution: string;
  qualification: string;
  yearCompleted?: number;
  fieldOfStudy?: string;
}

// Updated to match backend employmentHistorySchema
export interface EmploymentHistoryItem {
  employer: string;
  position: string; // Changed from 'role' to match backend
  startDate?: string;
  endDate?: string;
  description?: string; // Changed from 'notes' to match backend
}

// Updated to match backend physicalCharacteristicsSchema
export interface PhysicalCharacteristics {
  height?: string;
  build?: string;
  distinguishingFeatures?: string[];
  healthConsiderations?: string;
}

// Photo structure to match backend
export interface Photo {
  filename?: string;
  originalName?: string;
  mimeType?: string;
  size?: number;
  url?: string;
}

// Updated to match backend schema exactly
export interface Interviewee {
  _id: ObjectId;
  preferredName: string; // Required in backend
  firstName: string;
  lastName: string;
  initials?: string;
  language?: string;
  jobDescription: string; // Required in backend
  employmentDate?: string;
  email?: string;
  mobile?: string;
  
  // Updated field names to match backend
  site: ObjectId; // ObjectId reference (changed from siteId)
  siteName?: string; // Populated field
  
  // Updated to match backend structure
  familyMembers?: FamilyMember[]; // Changed from children
  education?: EducationItem[];
  physicalCharacteristics?: PhysicalCharacteristics; // Changed from physical
  
  // String field in backend
  characteristics?: string;
  
  // Array fields
  facts?: string[];
  behaviors?: string[]; // Changed from behaviours
  passions?: string[];
  
  // Changed field name
  employmentHistory?: EmploymentHistoryItem[]; // Changed from history
  
  // Interview details (required in backend)
  interviewedDate: string; // Required
  interviewedBy: ObjectId; // ObjectId reference, required
  
  // Photo structure
  photo?: Photo;
  
  // Audit fields
  createdBy: ObjectId; // ObjectId reference, required
  active?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface IntervieweeFilters {
  q?: string;
  site?: string; // Changed from siteId to match backend
  page?: number;
  limit?: number;
  sort?: string;
}

export interface CreateIntervieweeInput {
  firstName: string;
  lastName: string;
  site: ObjectId; // Changed from siteId
  preferredName: string; // Required to match backend
  initials?: string;
  language?: string;
  jobDescription: string; // Required to match backend
  employmentDate?: string;
  email?: string;
  mobile?: string;
  familyMembers?: FamilyMember[]; // Changed from children
  education?: EducationItem[];
  physicalCharacteristics?: PhysicalCharacteristics; // Changed from physical
  characteristics?: string;
  facts?: string[];
  behaviors?: string[]; // Changed from behaviours
  passions?: string[];
  employmentHistory?: EmploymentHistoryItem[]; // Changed from history
  interviewedDate: string; // Required
  interviewedBy: ObjectId; // Required ObjectId
  createdBy: ObjectId; // Required ObjectId
}

export type UpdateIntervieweeInput = Partial<CreateIntervieweeInput>;

export interface Paginated<T> {
  results: T[];
  total: number;
  page?: number;
  limit?: number;
}

export interface BirthdayReportItem {
  intervieweeId: string;
  name: string;
  siteName?: string;
  day: number;
  month: number;
  phone?: string;
}

export type PhotoOrientation = "portrait" | "landscape";

export interface PhotoReportItem {
  intervieweeId: string;
  name: string;
  siteName?: string;
  photoUrl?: string;
}

export interface ProfileReportData {
  interviewee: Interviewee;
  companyName?: string;
  siteName?: string;
  printedAtISO?: string;
}
