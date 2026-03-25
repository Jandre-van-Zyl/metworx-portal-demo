import mongoose from "mongoose";

const libraryItemSchema = new mongoose.Schema({
  itemNumber: {
    type: String,
    unique: true,
    sparse: true,
    trim: true,
    uppercase: true
  },
  type: {
    type: String,
    required: true,
    enum: ['book', 'cd', 'audio', 'software', 'other'],
    trim: true
  },
  category: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Category',
    required: true
  },
  title: {
    type: String,
    required: true,
    trim: true
  },
  description: {
    type: String,
    trim: true
  },
  about: {
    type: String,
    trim: true
  },
  notes: {
    type: String,
    trim: true
  },
  price: {
    type: Number,
    min: 0
  },
  pubDate: {
    type: Date
  },
  author: {
    type: String,
    trim: true
  },
  inCareOf: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  site: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Site',
    required: true
  },
  status: {
    type: String,
    enum: ['available', 'checked_out'],
    default: 'available'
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
  conditionNotes: {
    type: String,
    trim: true
  },
  history: [{
    action: {
      type: String,
      enum: ['checkout', 'return'],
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

// Indexes (NO DUPLICATES)
libraryItemSchema.index({ site: 1, status: 1 });
libraryItemSchema.index({ category: 1 });
libraryItemSchema.index({ status: 1 });
libraryItemSchema.index({ type: 1 });
libraryItemSchema.index({ 
  title: 'text', 
  description: 'text', 
  author: 'text',
  about: 'text'
});

export default mongoose.model("LibraryItem", libraryItemSchema);