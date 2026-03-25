import mongoose from "mongoose";

const auditLogSchema = new mongoose.Schema(
  {
    // Entity information
    entity: {
      type: String,
      required: true,
      enum: [
        "Interviewee",
        "ToolkitModule",
        "ToolkitFile",
        "LibraryItem",
        "AssetItem",
        "User",
        "Site",
        "Category",
        "PlanningMonth",
        "Settings",
      ],
    },
    entityId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
      index: true,
    },

    // Action performed
    action: {
      type: String,
      required: true,
      enum: [
        "CREATE",
        "UPDATE",
        "DELETE",
        "UPLOAD_PHOTO",
        "UPLOAD_FILE",
        "DOWNLOAD",
        "CHECKOUT",
        "RETURN",
        "LOGIN",
        "LOGOUT",
        "EXPORT",
        "REPORT_GENERATE",
      ],
    },

    // User who performed the action
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    // Detailed changes (for CREATE/UPDATE actions) - FIXED SCHEMA
    changes: {
      type: mongoose.Schema.Types.Mixed, // Fixed this line
      default: null,
    },

    // Additional context
    ipAddress: {
      type: String,
      trim: true,
    },

    userAgent: {
      type: String,
      trim: true,
    },

    // Request context
    endpoint: {
      type: String,
      trim: true,
    },

    method: {
      type: String,
      enum: ["GET", "POST", "PUT", "DELETE", "PATCH"],
    },

    // Status of the action
    status: {
      type: String,
      enum: ["SUCCESS", "FAILED", "PARTIAL"],
      default: "SUCCESS",
    },

    errorMessage: {
      type: String,
      trim: true,
    },

    // Additional metadata
    metadata: {
      type: mongoose.Schema.Types.Mixed, // Fixed this line too
      default: {},
    },
  },
  {
    timestamps: true,
  }
);

// Compound indexes for common query patterns
auditLogSchema.index({ entity: 1, entityId: 1 });
auditLogSchema.index({ user: 1, createdAt: -1 });
auditLogSchema.index({ action: 1, createdAt: -1 });
auditLogSchema.index({ createdAt: -1 });
auditLogSchema.index({ entity: 1, action: 1 });

// Virtual for readable timestamp
auditLogSchema.virtual("readableTime").get(function () {
  return this.createdAt.toLocaleString();
});

// Static method to get recent activity
auditLogSchema.statics.getRecentActivity = function (limit = 50, filters = {}) {
  const query = { ...filters };

  return this.find(query)
    .populate("user", "name email role")
    .sort({ createdAt: -1 })
    .limit(limit)
    .lean();
};

// Static method to log an audit entry
auditLogSchema.statics.log = function (auditData) {
  const {
    entity,
    entityId,
    action,
    user,
    changes = null,
    ipAddress = null,
    userAgent = null,
    endpoint = null,
    method = null,
    status = "SUCCESS",
    errorMessage = null,
    metadata = {},
  } = auditData;

  return this.create({
    entity,
    entityId,
    action,
    user,
    changes,
    ipAddress,
    userAgent,
    endpoint,
    method,
    status,
    errorMessage,
    metadata,
  });
};

// Instance method to get formatted log entry
auditLogSchema.methods.toFormattedJSON = function () {
  const audit = this.toObject();

  return {
    id: audit._id,
    entity: audit.entity,
    entityId: audit.entityId,
    action: audit.action,
    user: audit.user,
    changes: audit.changes,
    timestamp: audit.createdAt,
    readableTime: audit.createdAt.toLocaleString(),
    ipAddress: audit.ipAddress,
    endpoint: audit.endpoint,
    method: audit.method,
    status: audit.status,
    metadata: audit.metadata,
  };
};

// Middleware to add request context before save
auditLogSchema.pre("save", function (next) {
  // Ensure changes is properly formatted for CREATE actions
  if (this.action === "CREATE" && !this.changes) {
    this.changes = { created: true };
  }

  next();
});

export default mongoose.model("AuditLog", auditLogSchema);
