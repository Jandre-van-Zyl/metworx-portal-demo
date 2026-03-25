import mongoose from 'mongoose';

const userMonthOpenSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  monthId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'PlanningMonth',
    required: true,
  },
}, {
  timestamps: true,
});

// Compound unique index to prevent duplicate user-month combinations
userMonthOpenSchema.index({ userId: 1, monthId: 1 }, { unique: true });

// Individual indexes for performance
userMonthOpenSchema.index({ userId: 1 });
userMonthOpenSchema.index({ monthId: 1 });

// Virtual populate for user details
userMonthOpenSchema.virtual('user', {
  ref: 'User',
  localField: 'userId',
  foreignField: '_id',
  justOne: true,
});

// Virtual populate for month details
userMonthOpenSchema.virtual('month', {
  ref: 'PlanningMonth',
  localField: 'monthId',
  foreignField: '_id',
  justOne: true,
});

// Static method to check if user has access to month
userMonthOpenSchema.statics.hasAccess = function(userId, monthId) {
  return this.exists({ userId, monthId });
};

// Static method to get user's open months
userMonthOpenSchema.statics.getUserOpenMonths = function(userId) {
  return this.find({ userId })
    .populate('month')
    .sort({ 'month.fromDate': 1 });
};

// Static method to get users with access to a specific month
userMonthOpenSchema.statics.getMonthUsers = function(monthId) {
  return this.find({ monthId })
    .populate('user', 'name email')
    .sort({ 'user.name': 1 });
};

// Static method to open months for user
userMonthOpenSchema.statics.openMonthsForUser = async function(userId, monthIds) {
  const operations = monthIds.map(monthId => ({
    updateOne: {
      filter: { userId, monthId },
      update: { userId, monthId },
      upsert: true,
    }
  }));

  const result = await this.bulkWrite(operations);
  return result.upsertedCount + result.modifiedCount;
};

// Static method to close months for user
userMonthOpenSchema.statics.closeMonthsForUser = async function(userId, monthIds) {
  const result = await this.deleteMany({ 
    userId, 
    monthId: { $in: monthIds }
  });
  return result.deletedCount;
};

// Pre-save validation: Ensure month exists and is active
userMonthOpenSchema.pre('save', async function(next) {
  try {
    const PlanningMonth = mongoose.model('PlanningMonth');
    const month = await PlanningMonth.findById(this.monthId);
    
    if (!month) {
      return next(new Error('Planning month not found'));
    }
    
    if (!month.active) {
      return next(new Error('Cannot open access to inactive month'));
    }
    
    next();
  } catch (error) {
    next(error);
  }
});

// Method to check if this access is still valid (month is active)
userMonthOpenSchema.methods.isValid = async function() {
  const PlanningMonth = mongoose.model('PlanningMonth');
  const month = await PlanningMonth.findById(this.monthId);
  return month && month.active;
};

export default mongoose.model('UserMonthOpen', userMonthOpenSchema);
