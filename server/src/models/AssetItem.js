import mongoose from "mongoose";

const assetItemSchema = new mongoose.Schema({
  assetNumber: {
    type: String,
    unique: true,
    sparse: true,
    trim: true,
    uppercase: true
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
  manufacturer: {
    type: String,
    trim: true
  },
  model: {
    type: String,
    trim: true
  },
  serial: {
    type: String,
    trim: true
  },
  insured: {
    type: Boolean,
    default: false
  },
  insuredValue: {
    type: Number,
    min: 0
  },
  software: {
    type: String,
    trim: true
  },
  maintenanceNotes: {
    type: String,
    trim: true
  },
  price: {
    type: Number,
    min: 0
  },
  purchaseDate: {
    type: Date
  },
  inCareOf: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  storage: {
    type: String,
    trim: true
  },
  site: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Site',
    required: true
  },
  category: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Category',
    required: true
  },
  status: {
    type: String,
    enum: ['available', 'checked_out', 'maintenance'],
    default: 'available'
  },
  attachment: {
    filename: String,
    originalName: String,
    mimeType: String,
    size: Number,
    url: String
  },
  checkedOutBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  checkedOutAt: {
    type: Date
  },
  dueDate: {
    type: Date
  },
  returnedAt: {
    type: Date
  },
  checkoutNotes: {
    type: String,
    trim: true
  },
  conditionNotes: {
    type: String,
    trim: true
  },
  history: [{
    action: {
      type: String,
      enum: ['checkout', 'return', 'maintenance'],
      required: true
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    timestamp: {
      type: Date,
      default: Date.now
    },
    notes: String,
    conditionNotes: String
  }]
}, { 
  timestamps: true 
});

// Indexes for search and filtering (NO DUPLICATES)
assetItemSchema.index({ site: 1, status: 1 });
assetItemSchema.index({ name: 'text', description: 'text', serial: 'text' });
assetItemSchema.index({ category: 1 });
assetItemSchema.index({ status: 1 });
assetItemSchema.index({ checkedOutBy: 1 });
assetItemSchema.index({ manufacturer: 1 });
assetItemSchema.index({ model: 1 });

export default mongoose.model("AssetItem", assetItemSchema);