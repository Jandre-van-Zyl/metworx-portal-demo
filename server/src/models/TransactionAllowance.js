import mongoose from 'mongoose';

const transactionAllowanceSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  siteId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Site',
    required: true,
  },
  monthId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'PlanningMonth',
    required: true,
  },
  route: {
    type: String,
    required: true,
    trim: true,
    maxlength: 200,
  },
  distance: {
    type: Number,
    required: true,
    min: 0,
  },
  tripsPerWeek: {
    type: Number,
    required: true,
    min: 0,
    max: 50, // reasonable upper limit
  },
  frequency: {
    type: String,
    required: true,
    enum: ['daily', 'weekly', 'monthly'],
    default: 'monthly',
  },
  amount: {
    type: Number,
    required: true,
    min: 0,
  },
  notes: {
    type: String,
    trim: true,
    maxlength: 500,
  },
}, {
  timestamps: true,
});

// Indexes for performance and queries
transactionAllowanceSchema.index({ userId: 1, monthId: 1 });
transactionAllowanceSchema.index({ siteId: 1, monthId: 1 });
transactionAllowanceSchema.index({ monthId: 1 });
transactionAllowanceSchema.index({ route: 1 });

// Virtual populate for user details
transactionAllowanceSchema.virtual('user', {
  ref: 'User',
  localField: 'userId',
  foreignField: '_id',
  justOne: true,
});

// Virtual populate for site details
transactionAllowanceSchema.virtual('site', {
  ref: 'Site',
  localField: 'siteId',
  foreignField: '_id',
  justOne: true,
});

// Virtual populate for month details
transactionAllowanceSchema.virtual('month', {
  ref: 'PlanningMonth',
  localField: 'monthId',
  foreignField: '_id',
  justOne: true,
});

// Virtual for calculated monthly amount
transactionAllowanceSchema.virtual('monthlyAmount').get(function() {
  const baseAmount = this.amount;
  const tripsPerWeek = this.tripsPerWeek;
  
  switch (this.frequency) {
    case 'daily':
      // Assume 22 working days per month
      return baseAmount * tripsPerWeek * 22;
    case 'weekly':
      // Assume 4.33 weeks per month
      return baseAmount * tripsPerWeek * 4.33;
    case 'monthly':
      return baseAmount * tripsPerWeek;
    default:
      return baseAmount;
  }
});

// Virtual for cost per km
transactionAllowanceSchema.virtual('costPerKm').get(function() {
  return this.distance > 0 ? this.amount / this.distance : 0;
});

// Pre-save validation: Check month access
transactionAllowanceSchema.pre('save', async function(next) {
  try {
    // Check if user has access to this month
    const UserMonthOpen = mongoose.model('UserMonthOpen');
    const hasAccess = await UserMonthOpen.hasAccess(this.userId, this.monthId);
    
    if (!hasAccess) {
      return next(new Error('User does not have access to this planning month'));
    }

    // Check if month is active
    const PlanningMonth = mongoose.model('PlanningMonth');
    const month = await PlanningMonth.findById(this.monthId);
    
    if (!month || !month.active) {
      return next(new Error('Planning month is not active'));
    }

    next();
  } catch (error) {
    next(error);
  }
});

// Static method to get user's allowance transactions for a month
transactionAllowanceSchema.statics.getUserMonthTransactions = function(userId, monthId) {
  return this.find({ userId, monthId })
    .populate('site', 'name')
    .sort({ route: 1 });
};

// Static method to get site totals for a month
transactionAllowanceSchema.statics.getSiteMonthTotals = function(siteId, monthId) {
  return this.aggregate([
    { $match: { siteId: mongoose.Types.ObjectId(siteId), monthId: mongoose.Types.ObjectId(monthId) } },
    {
      $group: {
        _id: null,
        totalDistance: { $sum: '$distance' },
        totalAmount: { $sum: '$amount' },
        transactionCount: { $sum: 1 },
      }
    }
  ]);
};

// Static method to copy allowance transactions from previous month
transactionAllowanceSchema.statics.copyFromPreviousMonth = async function(userId, fromMonthId, toMonthId) {
  const previousTransactions = await this.find({ 
    userId, 
    monthId: fromMonthId 
  }).lean();

  if (!previousTransactions.length) {
    return 0;
  }

  const newTransactions = previousTransactions.map(txn => ({
    ...txn,
    _id: undefined,
    monthId: toMonthId,
    createdAt: undefined,
    updatedAt: undefined,
  }));

  const result = await this.insertMany(newTransactions);
  return result.length;
};

// Static method to find duplicate routes for user/month
transactionAllowanceSchema.statics.findDuplicateRoutes = function(userId, monthId, excludeId = null) {
  const match = { userId, monthId };
  if (excludeId) {
    match._id = { $ne: excludeId };
  }

  return this.aggregate([
    { $match: match },
    {
      $group: {
        _id: '$route',
        count: { $sum: 1 },
        transactions: { $push: '$$ROOT' }
      }
    },
    { $match: { count: { $gt: 1 } } }
  ]);
};

export default mongoose.model('TransactionAllowance', transactionAllowanceSchema);
