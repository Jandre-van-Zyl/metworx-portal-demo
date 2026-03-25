// server/src/services/planning.service.js

import PlanningMonth from '../models/PlanningMonth.js';
import UserMonthOpen from '../models/UserMonthOpen.js';
import TransactionFuel from '../models/TransactionFuel.js';
import TransactionAllowance from '../models/TransactionAllowance.js';
import TransactionOther from '../models/TransactionOther.js';
import User from '../models/User.js';

// ====== Month Management Service ======

export class PlanningService {
  
  // Check if user has access to a specific month
  static async assertMonthIsOpenForUser(userId, monthId) {
    const hasAccess = await UserMonthOpen.hasAccess(userId, monthId);
    if (!hasAccess) {
      throw new Error('User does not have access to this planning month');
    }

    const month = await PlanningMonth.findById(monthId);
    if (!month || !month.active) {
      throw new Error('Planning month is not active');
    }

    return month;
  }

  // Validate month data before creation/update
  static validateMonthData(data) {
    const errors = [];

    if (!data.code || !/^\d{4}-\d{2}$/.test(data.code)) {
      errors.push('Month code must be in format YYYY-MM');
    }

    if (!data.name || data.name.trim().length === 0) {
      errors.push('Month name is required');
    }

    if (!data.fromDate || !data.toDate) {
      errors.push('From date and to date are required');
    }

    if (data.fromDate && data.toDate && new Date(data.fromDate) >= new Date(data.toDate)) {
      errors.push('From date must be before to date');
    }

    if (!data.financialYear || data.financialYear < 2020 || data.financialYear > 2050) {
      errors.push('Financial year must be between 2020 and 2050');
    }

    return errors;
  }

  // Copy transactions from previous month
  static async copyPreviousMonth(userId, fromMonthId, toMonthId, options = {}) {
    const {
      copyFuel = true,
      copyAllowance = true,
      copyOther = false
    } = options;

    // Verify user has access to both months
    await this.assertMonthIsOpenForUser(userId, fromMonthId);
    await this.assertMonthIsOpenForUser(userId, toMonthId);

    const results = {
      fuel: 0,
      allowance: 0,
      other: 0
    };

    try {
      if (copyFuel) {
        results.fuel = await TransactionFuel.copyFromPreviousMonth(userId, fromMonthId, toMonthId);
      }

      if (copyAllowance) {
        results.allowance = await TransactionAllowance.copyFromPreviousMonth(userId, fromMonthId, toMonthId);
      }

      if (copyOther) {
        results.other = await TransactionOther.copyFromPreviousMonth(userId, fromMonthId, toMonthId);
      }

      return results;
    } catch (error) {
      throw new Error(`Failed to copy transactions: ${error.message}`);
    }
  }

  // Get user's planning summary for a month
  static async getUserMonthlySummary(userId, monthId) {
    await this.assertMonthIsOpenForUser(userId, monthId);

    const [
      fuelTransactions,
      allowanceTransactions,
      otherTransactions,
      month
    ] = await Promise.all([
      TransactionFuel.getUserMonthTransactions(userId, monthId),
      TransactionAllowance.getUserMonthTransactions(userId, monthId),
      TransactionOther.getUserMonthTransactions(userId, monthId),
      PlanningMonth.findById(monthId)
    ]);

    // Calculate totals
    const fuelTotal = fuelTransactions.reduce((sum, txn) => sum + txn.amount, 0);
    const allowanceTotal = allowanceTransactions.reduce((sum, txn) => sum + txn.monthlyAmount, 0);
    const otherTotal = otherTransactions.reduce((sum, txn) => sum + txn.amount, 0);

    return {
      month,
      summary: {
        fuel: {
          total: fuelTotal,
          count: fuelTransactions.length,
          transactions: fuelTransactions
        },
        allowance: {
          total: allowanceTotal,
          count: allowanceTransactions.length,
          transactions: allowanceTransactions
        },
        other: {
          total: otherTotal,
          count: otherTransactions.length,
          transactions: otherTransactions
        },
        grandTotal: fuelTotal + allowanceTotal + otherTotal
      }
    };
  }

  // Get site planning summary for a month
  static async getSiteMonthlySummary(siteId, monthId) {
    const [
      fuelTotals,
      allowanceTotals,
      otherTotals,
      month
    ] = await Promise.all([
      TransactionFuel.getSiteMonthTotals(siteId, monthId),
      TransactionAllowance.getSiteMonthTotals(siteId, monthId),
      TransactionOther.getSiteMonthTotals(siteId, monthId),
      PlanningMonth.findById(monthId)
    ]);

    const fuelData = fuelTotals[0] || { totalAmount: 0, totalLitres: 0, transactionCount: 0 };
    const allowanceData = allowanceTotals[0] || { totalAmount: 0, totalDistance: 0, transactionCount: 0 };
    const otherData = otherTotals[0] || { totalAmount: 0, transactionCount: 0 };

    return {
      month,
      siteId,
      summary: {
        fuel: fuelData,
        allowance: allowanceData,
        other: otherData,
        grandTotal: fuelData.totalAmount + allowanceData.totalAmount + otherData.totalAmount
      }
    };
  }

  // Bulk open months for multiple users
  static async bulkOpenMonthsForUsers(monthIds, userIds) {
    const operations = [];
    
    for (const userId of userIds) {
      for (const monthId of monthIds) {
        operations.push({
          updateOne: {
            filter: { userId, monthId },
            update: { userId, monthId },
            upsert: true,
          }
        });
      }
    }

    if (operations.length === 0) return 0;

    const result = await UserMonthOpen.bulkWrite(operations);
    return result.upsertedCount + result.modifiedCount;
  }

  // Validate transaction data
  static validateTransactionData(type, data) {
    const errors = [];

    // Common validations
    if (!data.userId) errors.push('User ID is required');
    if (!data.siteId) errors.push('Site ID is required');
    if (!data.monthId) errors.push('Month ID is required');
    if (data.amount !== undefined && (data.amount < 0)) errors.push('Amount must be positive');

    // Type-specific validations
    switch (type) {
      case 'fuel':
        if (!data.categoryId) errors.push('Category is required for fuel transactions');
        if (!data.date) errors.push('Date is required for fuel transactions');
        if (data.litres !== undefined && data.litres < 0) errors.push('Litres must be positive');
        break;

      case 'allowance':
        if (!data.route || data.route.trim().length === 0) errors.push('Route is required');
        if (data.distance !== undefined && data.distance < 0) errors.push('Distance must be positive');
        if (data.tripsPerWeek !== undefined && (data.tripsPerWeek < 0 || data.tripsPerWeek > 50)) {
          errors.push('Trips per week must be between 0 and 50');
        }
        if (data.frequency && !['daily', 'weekly', 'monthly'].includes(data.frequency)) {
          errors.push('Frequency must be daily, weekly, or monthly');
        }
        break;

      case 'other':
        if (!data.categoryId) errors.push('Category is required for other transactions');
        if (!data.date) errors.push('Date is required for other transactions');
        if (!data.description || data.description.trim().length === 0) {
          errors.push('Description is required for other transactions');
        }
        break;
    }

    return errors;
  }

  // Check if user can manage a transaction (ownership or admin)
  static async canUserManageTransaction(user, transaction) {
    // Admin can manage all transactions
    if (user.role === 'admin') return true;

    // Site admin can manage transactions in their sites
    if (user.role === 'site_admin' && user.sites.includes(transaction.siteId.toString())) {
      return true;
    }

    // User can only manage their own transactions
    return user._id.toString() === transaction.userId.toString();
  }

  // Get available months for user based on role and access
  static async getAvailableMonthsForUser(user) {
    if (user.role === 'admin') {
      // Admin can see all months
      return PlanningMonth.find({}).sort({ fromDate: -1 });
    }

    if (user.role === 'site_admin') {
      // Site managers can see all months (they manage user access)
      return PlanningMonth.find({}).sort({ fromDate: -1 });
    }

    // Regular users see only months they have access to
    const userMonths = await UserMonthOpen.getUserOpenMonths(user._id);
    return userMonths.map(um => um.month);
  }
}

export default PlanningService;
