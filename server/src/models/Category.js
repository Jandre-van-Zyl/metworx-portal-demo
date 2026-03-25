import mongoose from "mongoose";

const categorySchema = new mongoose.Schema({
  type: {
    type: String,
    enum: ['Toolkit', 'Reimbursives', 'Asset', 'Library', 'Planning', 'Other'],
    required: true
  },
  name: {
    type: String,
    required: true,
    trim: true
  },
  description: {
    type: String,
    trim: true
  },
  active: {
    type: Boolean,
    default: true
  }
}, { 
  timestamps: true 
});

// Compound index to ensure unique category names per type
categorySchema.index({ type: 1, name: 1 }, { unique: true });

export default mongoose.model("Category", categorySchema);