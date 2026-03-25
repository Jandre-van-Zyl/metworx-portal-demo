import mongoose from "mongoose";

const toolkitFileSchema = new mongoose.Schema(
  {
    module: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "ToolkitModule",
      required: true,
    },
    version: {
      type: Number,
      required: true,
      min: 1,
    },
    attachment: {
      filename: {
        type: String,
        required: true,
      },
      originalName: {
        type: String,
        required: true,
      },
      mimeType: {
        type: String,
        required: true,
      },
      size: {
        type: Number,
        required: true,
      },
      url: {
        type: String,
        required: true,
      },
    },
    uploadedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    uploadedAt: {
      type: Date,
      default: Date.now,
    },
    notes: {
      type: String,
      trim: true,
    },
  },
  {
    timestamps: true,
  }
);

// Indexes
toolkitFileSchema.index({ module: 1, version: 1 }, { unique: true });
toolkitFileSchema.index({ module: 1 });
toolkitFileSchema.index({ uploadedAt: -1 });
toolkitFileSchema.index({ uploadedBy: 1 });

export default mongoose.model("ToolkitFile", toolkitFileSchema);
