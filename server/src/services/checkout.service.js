import { ConflictError, ForbiddenError } from '../utils/http.js';

export class CheckoutService {
  static async checkoutItem(model, itemId, userId, borrowerId, dueDate = null, notes = '') {
    const result = await model.findOneAndUpdate(
      { 
        _id: itemId, 
        status: 'available'
      },
      {
        status: 'checked_out',
        checkedOutBy: borrowerId,
        inCareOf: borrowerId,
        checkedOutAt: new Date(),
        dueDate: dueDate ? new Date(dueDate) : null,
        $push: {
          history: {
            action: 'checkout',
            user: userId,
            notes: notes,
            timestamp: new Date()
          }
        }
      },
      { new: true }
    );

    if (!result) {
      throw new ConflictError('Item not available for checkout');
    }

    return result;
  }

  static async returnItem(model, itemId, userId, conditionNotes = '') {
    const result = await model.findOneAndUpdate(
      { 
        _id: itemId, 
        status: 'checked_out'
      },
      {
        status: 'available',
        returnedAt: new Date(),
        conditionNotes,
        checkedOutBy: null,
        inCareOf: null,
        checkedOutAt: null,
        dueDate: null,
        $push: {
          history: {
            action: 'return',
            user: userId,
            conditionNotes: conditionNotes,
            timestamp: new Date()
          }
        }
      },
      { new: true }
    );

    if (!result) {
      throw new ConflictError('Item not checked out');
    }

    return result;
  }

  static async getOverdueItems(model) {
    const now = new Date();
    return await model.find({
      status: 'checked_out',
      dueDate: { $lt: now }
    })
      .populate('checkedOutBy', 'name email')
      .populate('site', 'name')
      .sort({ dueDate: 1 });
  }
}