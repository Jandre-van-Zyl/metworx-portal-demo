import mongoose from 'mongoose';

const planningMonthSchema = new mongoose.Schema({
  code: {
    type: String,
    required: true,
    unique: true,
    trim: true,
    match: /^\d{4}-\d{2}$/, // Format: YYYY-MM (e.g., 2025-01)
  },
  name: {
    type: String,
    required: true,
    trim: true,
  },
  fromDate: {
    type: Date,
    required: true,
  },
  toDate: {
    type: Date,
    required: true,
  },
  financialYear: {
    type: Number,
    required: true,
    min: 2020,
    max: 2050,
  },
  active: {
    type: Boolean,
    default: false,
  },
}, {
  timestamps: true,
});

// Indexes for performance
// Note: code index is automatically created via unique: true
planningMonthSchema.index({ financialYear: 1 });
planningMonthSchema.index({ fromDate: 1, toDate: 1 });
planningMonthSchema.index({ active: 1 });

// Validation: fromDate must be before toDate
planningMonthSchema.pre('save', function(next) {
  if (this.fromDate >= this.toDate) {
    return next(new Error('From date must be before to date'));
  }
  next();
});

// Validation: Check for overlapping date ranges
planningMonthSchema.pre('save', async function(next) {
  if (!this.isNew && !this.isModified('fromDate') && !this.isModified('toDate')) {
    return next();
  }

  const overlapping = await this.constructor.findOne({
    _id: { $ne: this._id },
    $or: [
      {
        fromDate: { $lte: this.toDate },
        toDate: { $gte: this.fromDate }
      }
    ]
  });

  if (overlapping) {
    return next(new Error(`Date range overlaps with existing month: ${overlapping.name}`));
  }
  
  next();
});

// Virtual for checking if month is current
planningMonthSchema.virtual('isCurrent').get(function() {
  const now = new Date();
  return now >= this.fromDate && now <= this.toDate;
});

// Method to check if a date falls within this month
planningMonthSchema.methods.containsDate = function(date) {
  const checkDate = new Date(date);
  return checkDate >= this.fromDate && checkDate <= this.toDate;
};

// Static method to find month by date
planningMonthSchema.statics.findByDate = function(date) {
  const checkDate = new Date(date);
  return this.findOne({
    fromDate: { $lte: checkDate },
    toDate: { $gte: checkDate }
  });
};

// Static method to find active months
planningMonthSchema.statics.findActive = function() {
  return this.find({ active: true }).sort({ fromDate: 1 });
};

export default mongoose.model('PlanningMonth', planningMonthSchema);
