import LibraryItem from '../models/LibraryItem.js';
import { getPaginationParams, createPaginationResponse, BadRequestError, NotFoundError, ForbiddenError, ConflictError } from '../utils/http.js';
import { CheckoutService } from '../services/checkout.service.js';

export const getLibraryItems = async (req, res, next) => {
  try {
    const { page, limit, skip } = getPaginationParams(req.query);
    const { search, type, site, category, status, author } = req.query;

    // Build filter with site scoping
    const filter = {};
    
    // Site scoping for non-admins
    if (req.user.role !== 'admin') {
      filter.site = { $in: req.user.sites || [] };
    } else if (site) {
      filter.site = site;
    }
    
    if (type) filter.type = type;
    if (category) filter.category = category;
    if (status) filter.status = status;
    if (author) filter.author = { $regex: author, $options: 'i' };
    
    // Search across multiple fields
    if (search) {
      const searchRegex = new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$or = [
        { itemNumber: searchRegex },
        { title: searchRegex },
        { description: searchRegex },
        { about: searchRegex },
        { author: searchRegex }
      ];
    }

    const items = await LibraryItem.find(filter)
      .populate('site', 'name')
      .populate('category', 'name')
      .populate('inCareOf', 'name email')
      .populate('checkedOutBy', 'name email')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    const total = await LibraryItem.countDocuments(filter);

    res.json(createPaginationResponse(items, total, page, limit));
  } catch (error) {
    next(error);
  }
};

export const getLibraryItem = async (req, res, next) => {
  try {
    const item = await LibraryItem.findById(req.params.id)
      .populate('site', 'name')
      .populate('category', 'name')
      .populate('inCareOf', 'name email')
      .populate('checkedOutBy', 'name email')
      .populate('history.user', 'name email');

    if (!item) {
      throw new NotFoundError('Library item not found');
    }

    // Check site access for non-admins
    if (req.user.role !== 'admin' && !req.user.sites.includes(item.site._id.toString())) {
      throw new ForbiddenError('Access denied to this library item');
    }

    res.json(item);
  } catch (error) {
    next(error);
  }
};

export const createLibraryItem = async (req, res, next) => {
  try {
    const { type, category, title, description, about, notes, price, pubDate, author, site } = req.body;

    // Check site access for non-admins
    if (req.user.role !== 'admin' && !req.user.sites.includes(site)) {
      throw new ForbiddenError('Access denied to create item for this site');
    }

    // Generate item number if not provided
    let itemNumber = req.body.itemNumber;
    if (!itemNumber) {
      const count = await LibraryItem.countDocuments();
      itemNumber = `LIB${String(count + 1).padStart(4, '0')}`;
    }

    const item = new LibraryItem({
      itemNumber,
      type,
      category,
      title,
      description,
      about,
      notes,
      price,
      pubDate,
      author,
      site
    });

    await item.save();
    
    await item.populate('site', 'name');
    await item.populate('category', 'name');

    res.status(201).json(item);
  } catch (error) {
    if (error.code === 11000) {
      next(new ConflictError('Item number already exists'));
    } else {
      next(error);
    }
  }
};

export const updateLibraryItem = async (req, res, next) => {
  try {
    const item = await LibraryItem.findById(req.params.id);
    
    if (!item) {
      throw new NotFoundError('Library item not found');
    }

    // Check site access for non-admins
    if (req.user.role !== 'admin' && !req.user.sites.includes(item.site.toString())) {
      throw new ForbiddenError('Access denied to this library item');
    }

    const updatedItem = await LibraryItem.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    )
      .populate('site', 'name')
      .populate('category', 'name')
      .populate('inCareOf', 'name email');

    res.json(updatedItem);
  } catch (error) {
    if (error.code === 11000) {
      next(new ConflictError('Item number already exists'));
    } else {
      next(error);
    }
  }
};

export const deleteLibraryItem = async (req, res, next) => {
  try {
    const item = await LibraryItem.findById(req.params.id);
    
    if (!item) {
      throw new NotFoundError('Library item not found');
    }

    // Check site access for non-admins
    if (req.user.role !== 'admin' && !req.user.sites.includes(item.site.toString())) {
      throw new ForbiddenError('Access denied to this library item');
    }

    // Check if item is currently checked out
    if (item.status === 'checked_out') {
      throw new ConflictError('Cannot delete item that is currently checked out');
    }

    await LibraryItem.findByIdAndDelete(req.params.id);
    
    res.json({ message: 'Library item deleted successfully' });
  } catch (error) {
    next(error);
  }
};

export const checkoutLibraryItem = async (req, res, next) => {
  try {
    const { borrowerId, dueDate, notes } = req.body;
    
    // Default to current user if no borrowerId provided
    const actualBorrowerId = borrowerId || req.user._id.toString();

    // For non-admins, users can only checkout to themselves
    if (req.user.role !== 'admin' && req.user.role !== 'site_admin' && actualBorrowerId !== req.user._id.toString()) {
      throw new ForbiddenError('Can only checkout items to yourself');
    }

    const item = await CheckoutService.checkoutItem(
      LibraryItem, 
      req.params.id, 
      req.user._id, 
      actualBorrowerId, 
      dueDate, 
      notes
    );

    // Populate after getting the result
    const populatedItem = await LibraryItem.findById(item._id)
      .populate('site', 'name')
      .populate('category', 'name')
      .populate('checkedOutBy', 'name email')
      .populate('inCareOf', 'name email')
      .populate('history.user', 'name email');

    res.json(populatedItem);
  } catch (error) {
    next(error);
  }
};

export const returnLibraryItem = async (req, res, next) => {
  try {
    const { conditionNotes } = req.body;

    const item = await CheckoutService.returnItem(
      LibraryItem,
      req.params.id,
      req.user._id,
      conditionNotes
    );

    // Populate after getting the result
    const populatedItem = await LibraryItem.findById(item._id)
      .populate('site', 'name')
      .populate('category', 'name')
      .populate('checkedOutBy', 'name email')
      .populate('history.user', 'name email');

    res.json(populatedItem);
  } catch (error) {
    next(error);
  }
};

// ====== Export Functions ======

export const exportLibraryCsv = async (req, res, next) => {
  try {
    const { search, type, site, category, status, author } = req.query;
    
    // Build filter with site scoping
    const filter = {};
    
    // Site scoping for non-admins
    if (req.user.role !== 'admin') {
      filter.site = { $in: req.user.sites || [] };
    } else if (site) {
      filter.site = site;
    }
    
    if (type) filter.type = type;
    if (category) filter.category = category;
    if (status) filter.status = status;
    if (author) filter.author = { $regex: author, $options: 'i' };
    
    // Search across multiple fields
    if (search) {
      const searchRegex = new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$or = [
        { itemNumber: searchRegex },
        { title: searchRegex },
        { description: searchRegex },
        { about: searchRegex },
        { author: searchRegex }
      ];
    }

    const items = await LibraryItem.find(filter)
      .populate('site', 'name')
      .populate('category', 'name')
      .populate('inCareOf', 'name email')
      .populate('checkedOutBy', 'name email')
      .sort({ createdAt: -1 });

    // Generate CSV headers
    const headers = [
      'Item Number',
      'Title',
      'Author',
      'Description',
      'Type',
      'Category',
      'Site',
      'Status',
      'In Care Of',
      'Price',
      'Publication Date',
      'Created At'
    ];

    // Generate CSV rows
    const rows = items.map(item => [
      item.itemNumber || '',
      item.title || '',
      item.author || '',
      item.description || '',
      item.type || '',
      item.category?.name || '',
      item.site?.name || '',
      item.status || '',
      item.inCareOf?.name || '',
      item.price || '',
      item.pubDate ? new Date(item.pubDate).toLocaleDateString() : '',
      item.createdAt ? new Date(item.createdAt).toLocaleDateString() : ''
    ]);

    // Create CSV content
    const csvContent = [headers, ...rows]
      .map(row => row.map(field => `"${String(field).replace(/"/g, '""')}"`).join(','))
      .join('\n');

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename="library-export-${new Date().toISOString().split('T')[0]}.csv"`);
    res.send(csvContent);
  } catch (error) {
    next(error);
  }
};

export const exportLibraryPdf = async (req, res, next) => {
  try {
    // For now, return a 501 Not Implemented with a clear message
    res.status(501).json({
      message: 'PDF export is not yet implemented. Please use CSV export.',
      availableFormats: ['csv']
    });
  } catch (error) {
    next(error);
  }
};

export const generatePrintSlip = async (req, res, next) => {
  try {
    const item = await LibraryItem.findById(req.params.id)
      .populate('site', 'name')
      .populate('category', 'name')
      .populate('inCareOf', 'name email')
      .populate('checkedOutBy', 'name email');

    if (!item) {
      throw new NotFoundError('Library item not found');
    }

    // Check site access for non-admins
    if (req.user.role !== 'admin' && !req.user.sites.includes(item.site._id.toString())) {
      throw new ForbiddenError('Access denied to this library item');
    }

    // Generate simple HTML slip
    const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <title>Library Item Slip</title>
        <style>
          body { font-family: Arial, sans-serif; margin: 20px; }
          .slip { border: 2px solid #000; padding: 20px; max-width: 400px; }
          .header { text-align: center; margin-bottom: 20px; }
          .field { margin: 10px 0; }
          .label { font-weight: bold; }
        </style>
      </head>
      <body>
        <div class="slip">
          <div class="header">
            <h2>LIBRARY ITEM SLIP</h2>
            <p>${item.site?.name || 'Unknown Site'}</p>
          </div>
          <div class="field"><span class="label">Item #:</span> ${item.itemNumber || 'N/A'}</div>
          <div class="field"><span class="label">Title:</span> ${item.title}</div>
          <div class="field"><span class="label">Author:</span> ${item.author || 'N/A'}</div>
          <div class="field"><span class="label">Status:</span> ${item.status}</div>
          ${item.checkedOutBy ? `<div class="field"><span class="label">Checked out to:</span> ${item.checkedOutBy.name} (${item.checkedOutBy.email})</div>` : ''}
          ${item.dueDate ? `<div class="field"><span class="label">Due Date:</span> ${new Date(item.dueDate).toLocaleDateString()}</div>` : ''}
          <div class="field"><span class="label">Generated:</span> ${new Date().toLocaleString()}</div>
        </div>
      </body>
      </html>
    `;

    res.setHeader('Content-Type', 'text/html');
    res.send(html);
  } catch (error) {
    next(error);
  }
};