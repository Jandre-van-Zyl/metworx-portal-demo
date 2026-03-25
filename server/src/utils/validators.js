import { z } from "zod";
import mongoose from "mongoose";

// Common validators
export const objectIdSchema = z
  .string()
  .refine((val) => mongoose.Types.ObjectId.isValid(val), {
    message: "Invalid ObjectId",
  });

export const dateSchema = z.string().datetime().or(z.date());

export const fileConstraintsSchema = z.object({
  maxSize: z
    .number()
    .min(1024)
    .max(100 * 1024 * 1024), // 100KB to 100MB
  allowedTypes: z.array(z.string()),
});

export const dateRangeSchema = z
  .object({
    startDate: dateSchema.optional(),
    endDate: dateSchema.optional(),
  })
  .refine(
    (data) => {
      if (data.startDate && data.endDate) {
        return new Date(data.startDate) <= new Date(data.endDate);
      }
      return true;
    },
    {
      message: "Start date must be before end date",
    }
  );

// Auth schemas
export const loginSchema = z.object({
  email: z.string().email("Invalid email address"),
  password: z.string().min(6, "Password must be at least 6 characters"),
});

export const createUserSchema = z.object({
  name: z.string().min(1, "Name is required"),
  email: z.string().email("Invalid email address"),
  password: z.string().min(6, "Password must be at least 6 characters"),
  role: z.enum(["admin", "site_admin", "user"]).default("user"),
  sites: z.array(objectIdSchema).optional(),
  active: z.boolean().default(true),
});

// Asset schemas
export const createAssetSchema = z.object({
  assetNumber: z.string().optional(),
  name: z.string().min(1, "Name is required"),
  description: z.string().optional(),
  manufacturer: z.string().optional(),
  model: z.string().optional(),
  serial: z.string().optional(),
  insured: z.boolean().default(false),
  insuredValue: z.number().min(0).optional(),
  software: z.string().optional(),
  maintenanceNotes: z.string().optional(),
  price: z.number().min(0).optional(),
  purchaseDate: dateSchema.optional().or(z.literal("")),
  inCareOf: objectIdSchema.optional(),
  storage: z.string().optional(),
  site: objectIdSchema,
  category: objectIdSchema,
  status: z
    .enum(["available", "checked_out", "maintenance"])
    .default("available"),
  conditionNotes: z.string().optional(),
});

export const checkoutAssetSchema = z.object({
  borrowerId: objectIdSchema,
  dueDate: dateSchema.optional(),
  notes: z.string().optional(),
});

export const returnAssetSchema = z.object({
  conditionNotes: z.string().optional(),
});

// Library schemas
export const createLibrarySchema = z.object({
  itemNumber: z.string().optional(),
  type: z.enum(["book", "cd", "audio", "software", "other"]),
  title: z.string().min(1, "Title is required"),
  description: z.string().optional(),
  about: z.string().optional(),
  notes: z.string().optional(),
  price: z.number().min(0).optional(),
  pubDate: dateSchema.optional(),
  author: z.string().optional(),
  category: objectIdSchema,
  site: objectIdSchema,
});

export const checkoutLibrarySchema = z.object({
  borrowerId: objectIdSchema.optional(),
  dueDate: dateSchema.optional(),
  notes: z.string().optional(),
});

// Toolkit schemas
export const createToolkitModuleSchema = z.object({
  code: z.string().min(1, "Code is required"),
  name: z.string().min(1, "Name is required"),
  description: z.string().optional(),
  category: objectIdSchema.optional(),
  type: z.enum(["Active", "Archive"]).default("Active"),
  keywords: z.string().or(z.array(z.string())).optional(),
  site: objectIdSchema,
});

export const updateToolkitModuleSchema = createToolkitModuleSchema.partial();

// Focus Interviews schemas
export const createIntervieweeSchema = z.object({
  preferredName: z.string().min(1, "Preferred name is required"),
  firstName: z.string().min(1, "First name is required"),
  lastName: z.string().min(1, "Last name is required"),
  initials: z.string().optional(),
  language: z.string().optional(),
  jobDescription: z.string().min(1, "Job description is required"),
  employmentDate: dateSchema.optional(),
  email: z.string().email("Invalid email").optional().or(z.literal("")),
  mobile: z.string().optional(),
  family: z.string().optional(),
  children: z.string().optional(),
  education: z.string().optional(),
  characteristics: z.string().optional(),
  facts: z.string().optional(),
  behaviors: z.string().optional(),
  passions: z.string().optional(),
  employmentHistory: z.string().optional(),
  interviewedDate: dateSchema,
  site: objectIdSchema,
});

export const updateIntervieweeSchema = createIntervieweeSchema.partial();

// Site schemas
export const createSiteSchema = z.object({
  name: z.string().min(1, "Name is required"),
  active: z.boolean().default(true),
});

// Category schemas
export const createCategorySchema = z.object({
  type: z.enum(["Toolkit", "Reimbursives", "Asset", "Library", "Other"]),
  name: z.string().min(1, "Name is required"),
  description: z.string().optional(),
  active: z.boolean().default(true),
});

// Report schemas
export const birthdayReportSchema = z.object({
  month: z.number().min(1).max(12),
  site: objectIdSchema.optional(),
});

export const photoReportSchema = z.object({
  orientation: z.enum(["portrait", "landscape"]).optional(),
  site: objectIdSchema.optional(),
});

export const profileReportSchema = z.object({
  site: objectIdSchema.optional(),
  limit: z.number().min(1).max(1000).default(50),
});

// Additional utility validation functions
export const isPositiveNumber = (value) => {
  return typeof value === 'number' && value >= 0;
};

export const isValidDate = (dateStr) => {
  if (!dateStr) return false;
  const date = new Date(dateStr);
  return date instanceof Date && !isNaN(date);
};

export const isNonEmptyString = (str) => {
  return typeof str === 'string' && str.trim().length > 0;
};

export const validateSerialUnique = async (AssetModel, serial, excludeId = null) => {
  if (!serial) return true; // Serial is optional
  
  const filter = { serial };
  if (excludeId) {
    filter._id = { $ne: excludeId };
  }
  
  const existing = await AssetModel.findOne(filter);
  return !existing;
};

export const sanitizeSearchQuery = (query) => {
  if (!query || typeof query !== 'string') return '';
  
  // Escape special regex characters to prevent ReDoS attacks
  return query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').substring(0, 200);
};

export const validatePaginationParams = (page, limit) => {
  const validatedPage = Math.max(1, parseInt(page) || 1);
  const validatedLimit = Math.min(100, Math.max(1, parseInt(limit) || 20));
  
  return { page: validatedPage, limit: validatedLimit };
};
