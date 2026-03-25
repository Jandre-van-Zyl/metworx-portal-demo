import mongoose from 'mongoose';

const transactionFuelSchema = new mongoose.Schema({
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
  categoryId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Category',
    required: true,
  },
  litres: {
    type: Number,
    required: true,
    min: 0,
  },
  amount: {
    type: Number,
    required: true,
    min: 0,
  },
  date: {
    type: Date,
    required: true,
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
transactionFuelSchema.index({ userId: 1, monthId: 1 });
transactionFuelSchema.index({ siteId: 1, monthId: 1 });
transactionFuelSchema.index({ monthId: 1, date: 1 });
transactionFuelSchema.index({ categoryId: 1 });
transactionFuelSchema.index({ date: 1 });

// Virtual populate for user details
transactionFuelSchema.virtual('user', {
  ref: 'User',
  localField: 'userId',
  foreignField: '_id',
  justOne: true,
});

// Virtual populate for site details
transactionFuelSchema.virtual('site', {
  ref: 'Site',
  localField: 'siteId',
  foreignField: '_id',
  justOne: true,
});

// Virtual populate for month details
transactionFuelSchema.virtual('month', {
  ref: 'PlanningMonth',
  localField: 'monthId',
  foreignField: '_id',
  justOne: true,
});

// Virtual populate for category details
transactionFuelSchema.virtual('category', {
  ref: 'Category',
  localField: 'categoryId',
  foreignField: '_id',
  justOne: true,
});

// Virtual for cost per litre
transactionFuelSchema.virtual('costPerLitre').get(function() {
  return this.litres > 0 ? this.amount / this.litres : 0;
});

// Pre-save validation: Check month access and date validity
transactionFuelSchema.pre('save', async function(next) {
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

    // Check if date falls within month period
    if (!month.containsDate(this.date)) {
      return next(new Error('Transaction date must fall within the planning month period'));
    }

    next();
  } catch (error) {
    next(error);
  }
});

// Static method to get user's fuel transactions for a month
transactionFuelSchema.statics.getUserMonthTransactions = function(userId, monthId) {
  return this.find({ userId, monthId })
    .populate('category', 'name')
    .populate('site', 'name')
    .sort({ date: -1 });
};

// Static method to get site totals for a month
transactionFuelSchema.statics.getSiteMonthTotals = function(siteId, monthId) {
  return this.aggregate([
    { $match: { siteId: mongoose.Types.ObjectId(siteId), monthId: mongoose.Types.ObjectId(monthId) } },
    {
      $group: {
        _id: null,
        totalLitres: { $sum: '$litres' },
        totalAmount: { $sum: '$amount' },
        transactionCount: { $sum: 1 },
      }
    }
  ]);
};

// Static method to copy fuel transactions from previous month
transactionFuelSchema.statics.copyFromPreviousMonth = async function(userId, fromMonthId, toMonthId) {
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
    date: new Date(), // Set to current date or first day of new month
    createdAt: undefined,
    updatedAt: undefined,
  }));

  const result = await this.insertMany(newTransactions);
  return result.length;
};

export default mongoose.model('TransactionFuel', transactionFuelSchema);
