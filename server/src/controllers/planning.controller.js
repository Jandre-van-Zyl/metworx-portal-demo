// server/src/controllers/planning.controller.js

import PlanningMonth from '../models/PlanningMonth.js';
import UserMonthOpen from '../models/UserMonthOpen.js';
import TransactionFuel from '../models/TransactionFuel.js';
import TransactionAllowance from '../models/TransactionAllowance.js';
import TransactionOther from '../models/TransactionOther.js';
import PlanningService from '../services/planning.service.js';

// ====== Planning Months Controllers ======

export const listMonths = async (req, res) => {
  try {
    const {
      page = 1,
      limit = 20,
      sort = '-fromDate',
      q,
      finYear,
      active,
    } = req.query;

    const filter = {};
    
    if (q) {
      filter.$or = [
        { name: { $regex: q, $options: 'i' } },
        { code: { $regex: q, $options: 'i' } }
      ];
    }
    
    if (finYear) filter.financialYear = parseInt(finYear);
    if (active !== undefined) filter.active = active === 'true';

    const skip = (parseInt(page) - 1) * parseInt(limit);
    
    const [months, total] = await Promise.all([
      PlanningMonth.find(filter)
        .sort(sort)
        .skip(skip)
        .limit(parseInt(limit)),
      PlanningMonth.countDocuments(filter)
    ]);

    const totalPages = Math.ceil(total / parseInt(limit));

    res.json({
      data: months,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: totalPages,
        hasNext: page < totalPages,
        hasPrev: page > 1,
      }
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const getMonth = async (req, res) => {
  try {
    const month = await PlanningMonth.findById(req.params.id);
    if (!month) {
      return res.status(404).json({ message: 'Planning month not found' });
    }
    res.json(month);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const createMonth = async (req, res) => {
  try {
    const validationErrors = PlanningService.validateMonthData(req.body);
    if (validationErrors.length > 0) {
      return res.status(400).json({ 
        message: 'Validation failed',
        errors: validationErrors 
      });
    }

    const month = new PlanningMonth(req.body);
    await month.save();
    res.status(201).json(month);
  } catch (error) {
    if (error.code === 11000) {
      return res.status(400).json({ message: 'Month code already exists' });
    }
    res.status(400).json({ message: error.message });
  }
};

export const updateMonth = async (req, res) => {
  try {
    const validationErrors = PlanningService.validateMonthData({ ...req.body });
    if (validationErrors.length > 0) {
      return res.status(400).json({ 
        message: 'Validation failed',
        errors: validationErrors 
      });
    }

    const month = await PlanningMonth.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    );

    if (!month) {
      return res.status(404).json({ message: 'Planning month not found' });
    }

    res.json(month);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

export const deleteMonth = async (req, res) => {
  try {
    // Check if month has associated transactions
    const [fuelCount, allowanceCount, otherCount] = await Promise.all([
      TransactionFuel.countDocuments({ monthId: req.params.id }),
      TransactionAllowance.countDocuments({ monthId: req.params.id }),
      TransactionOther.countDocuments({ monthId: req.params.id })
    ]);

    if (fuelCount + allowanceCount + otherCount > 0) {
      return res.status(400).json({ 
        message: 'Cannot delete month with existing transactions',
        transactionCounts: { fuel: fuelCount, allowance: allowanceCount, other: otherCount }
      });
    }

    const month = await PlanningMonth.findByIdAndDelete(req.params.id);
    if (!month) {
      return res.status(404).json({ message: 'Planning month not found' });
    }

    // Clean up user month access records
    await UserMonthOpen.deleteMany({ monthId: req.params.id });

    res.json({ ok: true });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// ====== User Month Access Controllers ======

export const listUserMonths = async (req, res) => {
  try {
    const {
      page = 1,
      limit = 20,
      userId,
      monthId,
    } = req.query;

    const filter = {};
    if (userId) filter.userId = userId;
    if (monthId) filter.monthId = monthId;

    const skip = (parseInt(page) - 1) * parseInt(limit);
    
    const [userMonths, total] = await Promise.all([
      UserMonthOpen.find(filter)
        .populate('user', 'name email')
        .populate('month', 'name code fromDate toDate active')
        .sort({ 'month.fromDate': -1 })
        .skip(skip)
        .limit(parseInt(limit)),
      UserMonthOpen.countDocuments(filter)
    ]);

    const totalPages = Math.ceil(total / parseInt(limit));

    res.json({
      data: userMonths,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: totalPages,
        hasNext: page < totalPages,
        hasPrev: page > 1,
      }
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const openMonthsForUser = async (req, res) => {
  try {
    const { userId, monthIds } = req.body;

    if (!userId || !monthIds || !Array.isArray(monthIds)) {
      return res.status(400).json({ 
        message: 'userId and monthIds array are required' 
      });
    }

    const opened = await UserMonthOpen.openMonthsForUser(userId, monthIds);
    
    res.json({ 
      ok: true, 
      opened,
      message: `Opened ${opened} months for user`
    });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

export const closeMonthsForUser = async (req, res) => {
  try {
    const { userId, monthIds } = req.body;

    if (!userId || !monthIds || !Array.isArray(monthIds)) {
      return res.status(400).json({ 
        message: 'userId and monthIds array are required' 
      });
    }

    const closed = await UserMonthOpen.closeMonthsForUser(userId, monthIds);
    
    res.json({ 
      ok: true, 
      closed,
      message: `Closed ${closed} months for user`
    });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

// ====== Fuel Transaction Controllers ======

export const listFuel = async (req, res) => {
  try {
    const {
      page = 1,
      limit = 20,
      sort = '-date',
      userId,
      siteId,
      monthId,
      categoryId,
    } = req.query;

    const filter = {};
    if (userId) filter.userId = userId;
    if (siteId) filter.siteId = siteId;
    if (monthId) filter.monthId = monthId;
    if (categoryId) filter.categoryId = categoryId;

    // Apply user access restrictions
    if (req.user.role === 'user') {
      filter.userId = req.user._id;
    } else if (req.user.role === 'site_admin') {
      filter.siteId = { $in: req.user.sites };
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);
    
    const [transactions, total] = await Promise.all([
      TransactionFuel.find(filter)
        .populate('user', 'name email')
        .populate('site', 'name')
        .populate('month', 'name code')
        .populate('category', 'name')
        .sort(sort)
        .skip(skip)
        .limit(parseInt(limit)),
      TransactionFuel.countDocuments(filter)
    ]);

    const totalPages = Math.ceil(total / parseInt(limit));

    res.json({
      data: transactions,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: totalPages,
        hasNext: page < totalPages,
        hasPrev: page > 1,
      }
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const getFuelTxn = async (req, res) => {
  try {
    const transaction = await TransactionFuel.findById(req.params.id)
      .populate('user', 'name email')
      .populate('site', 'name')
      .populate('month', 'name code')
      .populate('category', 'name');

    if (!transaction) {
      return res.status(404).json({ message: 'Fuel transaction not found' });
    }

    // Check access permissions
    const canManage = await PlanningService.canUserManageTransaction(req.user, transaction);
    if (!canManage) {
      return res.status(403).json({ message: 'Access denied' });
    }

    res.json(transaction);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const createFuel = async (req, res) => {
  try {
    const validationErrors = PlanningService.validateTransactionData('fuel', req.body);
    if (validationErrors.length > 0) {
      return res.status(400).json({ 
        message: 'Validation failed',
        errors: validationErrors 
      });
    }

    // Verify month access
    await PlanningService.assertMonthIsOpenForUser(req.body.userId, req.body.monthId);

    const transaction = new TransactionFuel(req.body);
    await transaction.save();
    
    await transaction.populate([
      { path: 'user', select: 'name email' },
      { path: 'site', select: 'name' },
      { path: 'month', select: 'name code' },
      { path: 'category', select: 'name' }
    ]);

    res.status(201).json(transaction);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

export const updateFuel = async (req, res) => {
  try {
    const transaction = await TransactionFuel.findById(req.params.id);
    if (!transaction) {
      return res.status(404).json({ message: 'Fuel transaction not found' });
    }

    // Check access permissions
    const canManage = await PlanningService.canUserManageTransaction(req.user, transaction);
    if (!canManage) {
      return res.status(403).json({ message: 'Access denied' });
    }

    const validationErrors = PlanningService.validateTransactionData('fuel', req.body);
    if (validationErrors.length > 0) {
      return res.status(400).json({ 
        message: 'Validation failed',
        errors: validationErrors 
      });
    }

    Object.assign(transaction, req.body);
    await transaction.save();
    
    await transaction.populate([
      { path: 'user', select: 'name email' },
      { path: 'site', select: 'name' },
      { path: 'month', select: 'name code' },
      { path: 'category', select: 'name' }
    ]);

    res.json(transaction);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

export const deleteFuel = async (req, res) => {
  try {
    const transaction = await TransactionFuel.findById(req.params.id);
    if (!transaction) {
      return res.status(404).json({ message: 'Fuel transaction not found' });
    }

    // Check access permissions
    const canManage = await PlanningService.canUserManageTransaction(req.user, transaction);
    if (!canManage) {
      return res.status(403).json({ message: 'Access denied' });
    }

    await TransactionFuel.findByIdAndDelete(req.params.id);
    res.json({ ok: true });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// ====== Allowance Transaction Controllers ======
// (Similar pattern to fuel - I'll create the key ones for brevity)

export const listAllowance = async (req, res) => {
  try {
    const {
      page = 1,
      limit = 20,
      sort = '-createdAt',
      userId,
      siteId,
      monthId,
    } = req.query;

    const filter = {};
    if (userId) filter.userId = userId;
    if (siteId) filter.siteId = siteId;
    if (monthId) filter.monthId = monthId;

    // Apply user access restrictions
    if (req.user.role === 'user') {
      filter.userId = req.user._id;
    } else if (req.user.role === 'site_admin') {
      filter.siteId = { $in: req.user.sites };
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);
    
    const [transactions, total] = await Promise.all([
      TransactionAllowance.find(filter)
        .populate('user', 'name email')
        .populate('site', 'name')
        .populate('month', 'name code')
        .sort(sort)
        .skip(skip)
        .limit(parseInt(limit)),
      TransactionAllowance.countDocuments(filter)
    ]);

    const totalPages = Math.ceil(total / parseInt(limit));

    res.json({
      data: transactions,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: totalPages,
        hasNext: page < totalPages,
        hasPrev: page > 1,
      }
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const createAllowance = async (req, res) => {
  try {
    const validationErrors = PlanningService.validateTransactionData('allowance', req.body);
    if (validationErrors.length > 0) {
      return res.status(400).json({ 
        message: 'Validation failed',
        errors: validationErrors 
      });
    }

    await PlanningService.assertMonthIsOpenForUser(req.body.userId, req.body.monthId);

    const transaction = new TransactionAllowance(req.body);
    await transaction.save();
    
    await transaction.populate([
      { path: 'user', select: 'name email' },
      { path: 'site', select: 'name' },
      { path: 'month', select: 'name code' }
    ]);

    res.status(201).json(transaction);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

// ====== Other Transaction Controllers ======

export const listOther = async (req, res) => {
  try {
    const {
      page = 1,
      limit = 20,
      sort = '-date',
      userId,
      siteId,
      monthId,
      categoryId,
    } = req.query;

    const filter = {};
    if (userId) filter.userId = userId;
    if (siteId) filter.siteId = siteId;
    if (monthId) filter.monthId = monthId;
    if (categoryId) filter.categoryId = categoryId;

    // Apply user access restrictions
    if (req.user.role === 'user') {
      filter.userId = req.user._id;
    } else if (req.user.role === 'site_admin') {
      filter.siteId = { $in: req.user.sites };
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);
    
    const [transactions, total] = await Promise.all([
      TransactionOther.find(filter)
        .populate('user', 'name email')
        .populate('site', 'name')
        .populate('month', 'name code')
        .populate('category', 'name')
        .sort(sort)
        .skip(skip)
        .limit(parseInt(limit)),
      TransactionOther.countDocuments(filter)
    ]);

    const totalPages = Math.ceil(total / parseInt(limit));

    res.json({
      data: transactions,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: totalPages,
        hasNext: page < totalPages,
        hasPrev: page > 1,
      }
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const createOther = async (req, res) => {
  try {
    const validationErrors = PlanningService.validateTransactionData('other', req.body);
    if (validationErrors.length > 0) {
      return res.status(400).json({ 
        message: 'Validation failed',
        errors: validationErrors 
      });
    }

    await PlanningService.assertMonthIsOpenForUser(req.body.userId, req.body.monthId);

    const transaction = new TransactionOther(req.body);
    await transaction.save();
    
    await transaction.populate([
      { path: 'user', select: 'name email' },
      { path: 'site', select: 'name' },
      { path: 'month', select: 'name code' },
      { path: 'category', select: 'name' }
    ]);

    res.status(201).json(transaction);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

// ====== Copy Previous Month Controller ======

export const copyPreviousMonth = async (req, res) => {
  try {
    const { userId, fromMonthId, toMonthId, copyFuel, copyAllowance, copyOther } = req.body;

    if (!userId || !fromMonthId || !toMonthId) {
      return res.status(400).json({ 
        message: 'userId, fromMonthId, and toMonthId are required' 
      });
    }

    const copied = await PlanningService.copyPreviousMonth(
      userId, 
      fromMonthId, 
      toMonthId,
      { copyFuel, copyAllowance, copyOther }
    );

    res.json({ 
      ok: true, 
      copied,
      message: 'Transactions copied successfully'
    });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

// Export all the missing CRUD operations for completeness
export const getAllowanceTxn = async (req, res) => {
  try {
    const transaction = await TransactionAllowance.findById(req.params.id)
      .populate('user', 'name email')
      .populate('site', 'name')
      .populate('month', 'name code');

    if (!transaction) {
      return res.status(404).json({ message: 'Allowance transaction not found' });
    }

    const canManage = await PlanningService.canUserManageTransaction(req.user, transaction);
    if (!canManage) {
      return res.status(403).json({ message: 'Access denied' });
    }

    res.json(transaction);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const updateAllowance = async (req, res) => {
  try {
    const transaction = await TransactionAllowance.findById(req.params.id);
    if (!transaction) {
      return res.status(404).json({ message: 'Allowance transaction not found' });
    }

    const canManage = await PlanningService.canUserManageTransaction(req.user, transaction);
    if (!canManage) {
      return res.status(403).json({ message: 'Access denied' });
    }

    Object.assign(transaction, req.body);
    await transaction.save();
    
    await transaction.populate([
      { path: 'user', select: 'name email' },
      { path: 'site', select: 'name' },
      { path: 'month', select: 'name code' }
    ]);

    res.json(transaction);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

export const deleteAllowance = async (req, res) => {
  try {
    const transaction = await TransactionAllowance.findById(req.params.id);
    if (!transaction) {
      return res.status(404).json({ message: 'Allowance transaction not found' });
    }

    const canManage = await PlanningService.canUserManageTransaction(req.user, transaction);
    if (!canManage) {
      return res.status(403).json({ message: 'Access denied' });
    }

    await TransactionAllowance.findByIdAndDelete(req.params.id);
    res.json({ ok: true });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const getOtherTxn = async (req, res) => {
  try {
    const transaction = await TransactionOther.findById(req.params.id)
      .populate('user', 'name email')
      .populate('site', 'name')
      .populate('month', 'name code')
      .populate('category', 'name');

    if (!transaction) {
      return res.status(404).json({ message: 'Other transaction not found' });
    }

    const canManage = await PlanningService.canUserManageTransaction(req.user, transaction);
    if (!canManage) {
      return res.status(403).json({ message: 'Access denied' });
    }

    res.json(transaction);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const updateOther = async (req, res) => {
  try {
    const transaction = await TransactionOther.findById(req.params.id);
    if (!transaction) {
      return res.status(404).json({ message: 'Other transaction not found' });
    }

    const canManage = await PlanningService.canUserManageTransaction(req.user, transaction);
    if (!canManage) {
      return res.status(403).json({ message: 'Access denied' });
    }

    Object.assign(transaction, req.body);
    await transaction.save();
    
    await transaction.populate([
      { path: 'user', select: 'name email' },
      { path: 'site', select: 'name' },
      { path: 'month', select: 'name code' },
      { path: 'category', select: 'name' }
    ]);

    res.json(transaction);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

export const deleteOther = async (req, res) => {
  try {
    const transaction = await TransactionOther.findById(req.params.id);
    if (!transaction) {
      return res.status(404).json({ message: 'Other transaction not found' });
    }

    const canManage = await PlanningService.canUserManageTransaction(req.user, transaction);
    if (!canManage) {
      return res.status(403).json({ message: 'Access denied' });
    }

    await TransactionOther.findByIdAndDelete(req.params.id);
    res.json({ ok: true });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
