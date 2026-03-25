import mongoose from 'mongoose';

const transactionOtherSchema = new mongoose.Schema({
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
  amount: {
    type: Number,
    required: true,
    min: 0,
  },
  description: {
    type: String,
    required: true,
    trim: true,
    maxlength: 500,
  },
  date: {
    type: Date,
    required: true,
  },
}, {
  timestamps: true,
});

// Indexes for performance and queries
transactionOtherSchema.index({ userId: 1, monthId: 1 });
transactionOtherSchema.index({ siteId: 1, monthId: 1 });
transactionOtherSchema.index({ monthId: 1, date: 1 });
transactionOtherSchema.index({ categoryId: 1 });
transactionOtherSchema.index({ date: 1 });

// Virtual populate for user details
transactionOtherSchema.virtual('user', {
  ref: 'User',
  localField: 'userId',
  foreignField: '_id',
  justOne: true,
});

// Virtual populate for site details
transactionOtherSchema.virtual('site', {
  ref: 'Site',
  localField: 'siteId',
  foreignField: '_id',
  justOne: true,
});

// Virtual populate for month details
transactionOtherSchema.virtual('month', {
  ref: 'PlanningMonth',
  localField: 'monthId',
  foreignField: '_id',
  justOne: true,
});

// Virtual populate for category details
transactionOtherSchema.virtual('category', {
  ref: 'Category',
  localField: 'categoryId',
  foreignField: '_id',
  justOne: true,
});

// Pre-save validation: Check month access and date validity
transactionOtherSchema.pre('save', async function(next) {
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

    // Validate category is active and appropriate for "other" transactions
    const Category = mongoose.model('Category');
    const category = await Category.findById(this.categoryId);
    
    if (!category || !category.active) {
      return next(new Error('Category is not active or does not exist'));
    }

    next();
  } catch (error) {
    next(error);
  }
});

// Static method to get user's other transactions for a month
transactionOtherSchema.statics.getUserMonthTransactions = function(userId, monthId) {
  return this.find({ userId, monthId })
    .populate('category', 'name')
    .populate('site', 'name')
    .sort({ date: -1 });
};

// Static method to get transactions by category for reporting
transactionOtherSchema.statics.getByCategoryForMonth = function(monthId, siteId = null) {
  const match = { monthId: mongoose.Types.ObjectId(monthId) };
  if (siteId) {
    match.siteId = mongoose.Types.ObjectId(siteId);
  }

  return this.aggregate([
    { $match: match },
    {
      $lookup: {
        from: 'categories',
        localField: 'categoryId',
        foreignField: '_id',
        as: 'category'
      }
    },
    { $unwind: '$category' },
    {
      $group: {
        _id: '$categoryId',
        categoryName: { $first: '$category.name' },
        totalAmount: { $sum: '$amount' },
        transactionCount: { $sum: 1 },
        transactions: { $push: '$$ROOT' }
      }
    },
    { $sort: { categoryName: 1 } }
  ]);
};

// Static method to get site totals for a month
transactionOtherSchema.statics.getSiteMonthTotals = function(siteId, monthId) {
  return this.aggregate([
    { $match: { siteId: mongoose.Types.ObjectId(siteId), monthId: mongoose.Types.ObjectId(monthId) } },
    {
      $group: {
        _id: null,
        totalAmount: { $sum: '$amount' },
        transactionCount: { $sum: 1 },
      }
    }
  ]);
};

// Static method to copy other transactions from previous month
transactionOtherSchema.statics.copyFromPreviousMonth = async function(userId, fromMonthId, toMonthId) {
  const previousTransactions = await this.find({ 
    userId, 
    monthId: fromMonthId 
  }).lean();

  if (!previousTransactions.length) {
    return 0;
  }

  // Get the new month to set appropriate dates
  const PlanningMonth = mongoose.model('PlanningMonth');
  const toMonth = await PlanningMonth.findById(toMonthId);
  const defaultDate = toMonth ? toMonth.fromDate : new Date();

  const newTransactions = previousTransactions.map(txn => ({
    ...txn,
    _id: undefined,
    monthId: toMonthId,
    date: defaultDate, // Set to beginning of new month
    createdAt: undefined,
    updatedAt: undefined,
  }));

  const result = await this.insertMany(newTransactions);
  return result.length;
};

// Static method to get spending summary by user and category
transactionOtherSchema.statics.getSpendingSummary = function(filters = {}) {
  const match = {};
  
  if (filters.monthId) match.monthId = mongoose.Types.ObjectId(filters.monthId);
  if (filters.siteId) match.siteId = mongoose.Types.ObjectId(filters.siteId);
  if (filters.userId) match.userId = mongoose.Types.ObjectId(filters.userId);
  if (filters.categoryId) match.categoryId = mongoose.Types.ObjectId(filters.categoryId);
  
  return this.aggregate([
    { $match: match },
    {
      $lookup: {
        from: 'users',
        localField: 'userId',
        foreignField: '_id',
        as: 'user'
      }
    },
    {
      $lookup: {
        from: 'categories',
        localField: 'categoryId',
        foreignField: '_id',
        as: 'category'
      }
    },
    { $unwind: '$user' },
    { $unwind: '$category' },
    {
      $group: {
        _id: {
          userId: '$userId',
          categoryId: '$categoryId'
        },
        userName: { $first: '$user.name' },
        categoryName: { $first: '$category.name' },
        totalAmount: { $sum: '$amount' },
        transactionCount: { $sum: 1 }
      }
    },
    { $sort: { userName: 1, categoryName: 1 } }
  ]);
};

export default mongoose.model('TransactionOther', transactionOtherSchema);
