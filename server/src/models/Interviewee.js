import mongoose from "mongoose";

// Sub-schemas for better data structure
const familyMemberSchema = new mongoose.Schema({
  relationship: {
    type: String,
    required: true,
    enum: ["Spouse", "Child", "Parent", "Sibling", "Other"],
  },
  name: {
    type: String,
    required: true,
    trim: true,
  },
  age: Number,
  occupation: String,
});

const educationSchema = new mongoose.Schema({
  institution: {
    type: String,
    required: true,
    trim: true,
  },
  qualification: {
    type: String,
    required: true,
    trim: true,
  },
  yearCompleted: Number,
  fieldOfStudy: String,
});

const employmentHistorySchema = new mongoose.Schema({
  employer: {
    type: String,
    required: true,
    trim: true,
  },
  position: {
    type: String,
    required: true,
    trim: true,
  },
  startDate: Date,
  endDate: Date,
  description: String,
});

const physicalCharacteristicsSchema = new mongoose.Schema({
  height: String,
  build: String,
  distinguishingFeatures: [String],
  healthConsiderations: String,
});

const intervieweeSchema = new mongoose.Schema(
  {
    // Names
    preferredName: {
      type: String,
      required: true,
      trim: true,
    },
    firstName: {
      type: String,
      required: true,
      trim: true,
    },
    lastName: {
      type: String,
      required: true,
      trim: true,
    },
    initials: {
      type: String,
      trim: true,
      uppercase: true,
    },

    // Basic Info
    language: {
      type: String,
      trim: true,
      default: "English",
    },
    jobDescription: {
      type: String,
      required: true,
      trim: true,
    },
    employmentDate: {
      type: Date,
    },

    // Contact Info
    email: {
      type: String,
      trim: true,
      lowercase: true,
    },
    mobile: {
      type: String,
      trim: true,
    },

    // Family & Children (converted to array of objects)
    familyMembers: [familyMemberSchema],

    // Education & Qualifications (converted to array of objects)
    education: [educationSchema],

    // Physical Characteristics (new structured field)
    physicalCharacteristics: physicalCharacteristicsSchema,

    // Characteristics (converted facts, behaviors, passions to arrays)
    characteristics: {
      type: String,
      trim: true,
    },
    facts: {
      type: [String], // Changed from String to array
      default: [],
    },
    behaviors: {
      type: [String], // Changed from String to array
      default: [],
    },
    passions: {
      type: [String], // Changed from String to array
      default: [],
    },

    // Employment History (converted to array of objects)
    employmentHistory: [employmentHistorySchema],

    // Interview Details
    interviewedDate: {
      type: Date,
      required: true,
    },
    interviewedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    // Photo
    photo: {
      filename: String,
      originalName: String,
      mimeType: String,
      size: Number,
      url: String,
    },

    // Site & Status
    site: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Site",
      required: true,
    },
    active: {
      type: Boolean,
      default: true,
    },

    // Audit field (new)
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
  },
  {
    timestamps: true,
  }
);

// Indexes (updated for better search performance)
intervieweeSchema.index({ site: 1, lastName: 1, firstName: 1 });
intervieweeSchema.index({ active: 1, interviewedDate: -1 });
intervieweeSchema.index({ employmentDate: 1 });
intervieweeSchema.index({ language: 1 });
intervieweeSchema.index({ "physicalCharacteristics.build": 1 });
intervieweeSchema.index({
  preferredName: "text",
  firstName: "text",
  lastName: "text",
  jobDescription: "text",
  characteristics: "text",
  facts: "text",
  behaviors: "text",
  passions: "text",
});

// Virtual for birthday month
intervieweeSchema.virtual("birthdayMonth").get(function () {
  if (!this.employmentDate) return null;
  return this.employmentDate.getMonth() + 1; // 1-12
});

export default mongoose.model("Interviewee", intervieweeSchema);
