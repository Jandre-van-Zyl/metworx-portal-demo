import mongoose from "mongoose";

const toolkitModuleSchema = new mongoose.Schema(
  {
    code: {
      type: String,
      required: true,
      trim: true,
      uppercase: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
    },
    description: {
      type: String,
      trim: true,
    },
    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Category",
    },
    type: {
      type: String,
      enum: ["Active", "Archive"],
      default: "Active",
    },
    keywords: [
      {
        type: String,
        trim: true,
      },
    ],
    site: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Site",
      required: true,
    },
    modifiedAt: {
      type: Date,
      default: Date.now,
    },
    modifiedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    active: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  }
);

// Compound unique index: code + site
toolkitModuleSchema.index({ code: 1, site: 1 }, { unique: true });

// Indexes
toolkitModuleSchema.index({ type: 1 });
toolkitModuleSchema.index({ site: 1 });
toolkitModuleSchema.index({ modifiedAt: -1 });
toolkitModuleSchema.index({ category: 1 });
toolkitModuleSchema.index({ active: 1 });
// Compound text index for search
toolkitModuleSchema.index({
  code: "text",
  name: "text",
  description: "text",
  keywords: "text",
});

export default mongoose.model("ToolkitModule", toolkitModuleSchema);
