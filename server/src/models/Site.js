import mongoose from "mongoose";

const siteSchema = new mongoose.Schema({
  name: { 
    type: String, 
    required: true, 
    unique: true,
    trim: true
  },
  active: { 
    type: Boolean, 
    default: true 
  }
}, { 
  timestamps: true 
});

// Indexes
// Note: name index is automatically created via unique: true
siteSchema.index({ active: 1 });

export default mongoose.model("Site", siteSchema);