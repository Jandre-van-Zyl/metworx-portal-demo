import AssetItem from '../models/AssetItem.js';
import { getPaginationParams, createPaginationResponse, BadRequestError, NotFoundError, ForbiddenError, ConflictError } from '../utils/http.js';
import { CheckoutService } from '../services/checkout.service.js';

export const getAssets = async (req, res, next) => {
  try {
    const { page, limit, skip } = getPaginationParams(req.query);
    const { search, status, site, category, manufacturer, model } = req.query;

    // Build filter with site scoping
    const filter = {};
    
    // Site scoping for non-admins
    if (req.user.role !== 'admin') {
      filter.site = { $in: req.user.sites || [] };
    } else if (site) {
      filter.site = site;
    }
    
    if (status) filter.status = status;
    if (category) filter.category = category;
    if (manufacturer) filter.manufacturer = { $regex: manufacturer, $options: 'i' };
    if (model) filter.model = { $regex: model, $options: 'i' };
    
    // Search across multiple fields
    if (search) {
      const searchRegex = new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$or = [
        { assetNumber: searchRegex },
        { name: searchRegex },
        { description: searchRegex },
        { manufacturer: searchRegex },
        { model: searchRegex },
        { serial: searchRegex }
      ];
    }

    const assets = await AssetItem.find(filter)
      .populate('site', 'name')
      .populate('category', 'name')
      .populate('inCareOf', 'name email')
      .populate('checkedOutBy', 'name email')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    const total = await AssetItem.countDocuments(filter);

    res.json(createPaginationResponse(assets, total, page, limit));
  } catch (error) {
    next(error);
  }
};

export const getAsset = async (req, res, next) => {
  try {
    const asset = await AssetItem.findById(req.params.id)
      .populate('site', 'name')
      .populate('category', 'name')
      .populate('inCareOf', 'name email')
      .populate('checkedOutBy', 'name email')
      .populate('history.user', 'name email');

    if (!asset) {
      throw new NotFoundError('Asset not found');
    }

    // Check site access for non-admins
    if (req.user.role !== 'admin' && !req.user.sites.includes(asset.site._id.toString())) {
      throw new ForbiddenError('Access denied to this asset');
    }

    res.json(asset);
  } catch (error) {
    next(error);
  }
};

export const createAsset = async (req, res, next) => {
  try {
    const assetData = { ...req.body };
    
    // Handle file upload if present
    if (req.file) {
      assetData.attachment = {
        filename: req.file.filename,
        originalName: req.file.originalname,
        mimeType: req.file.mimetype,
        size: req.file.size,
        url: `/uploads/${req.file.filename}`
      };
    }

    // Check site access for non-admins
    if (req.user.role !== 'admin' && !req.user.sites.includes(assetData.site)) {
      throw new ForbiddenError('Access denied to create asset for this site');
    }

    // Generate asset number if not provided
    if (!assetData.assetNumber) {
      const count = await AssetItem.countDocuments();
      assetData.assetNumber = `AST${String(count + 1).padStart(4, '0')}`;
    }

    const asset = new AssetItem(assetData);
    await asset.save();
    
    await asset.populate('site', 'name');
    await asset.populate('category', 'name');
    await asset.populate('inCareOf', 'name email');

    res.status(201).json(asset);
  } catch (error) {
    if (error.code === 11000) {
      next(new ConflictError('Asset number already exists'));
    } else {
      next(error);
    }
  }
};

export const updateAsset = async (req, res, next) => {
  try {
    const asset = await AssetItem.findById(req.params.id);
    
    if (!asset) {
      throw new NotFoundError('Asset not found');
    }

    // Check site access for non-admins
    if (req.user.role !== 'admin' && !req.user.sites.includes(asset.site.toString())) {
      throw new ForbiddenError('Access denied to this asset');
    }

    const updateData = { ...req.body };
    
    // Handle file upload if present
    if (req.file) {
      updateData.attachment = {
        filename: req.file.filename,
        originalName: req.file.originalname,
        mimeType: req.file.mimetype,
        size: req.file.size,
        url: `/uploads/${req.file.filename}`
      };
    }

    const updatedAsset = await AssetItem.findByIdAndUpdate(
      req.params.id,
      updateData,
      { new: true, runValidators: true }
    )
      .populate('site', 'name')
      .populate('category', 'name')
      .populate('inCareOf', 'name email')
      .populate('checkedOutBy', 'name email');

    res.json(updatedAsset);
  } catch (error) {
    if (error.code === 11000) {
      next(new ConflictError('Asset number already exists'));
    } else {
      next(error);
    }
  }
};

export const deleteAsset = async (req, res, next) => {
  try {
    const asset = await AssetItem.findById(req.params.id);
    
    if (!asset) {
      throw new NotFoundError('Asset not found');
    }

    // Check site access for non-admins
    if (req.user.role !== 'admin' && !req.user.sites.includes(asset.site.toString())) {
      throw new ForbiddenError('Access denied to this asset');
    }

    // Check if asset is currently checked out
    if (asset.status === 'checked_out') {
      throw new ConflictError('Cannot delete asset that is currently checked out');
    }

    await AssetItem.findByIdAndDelete(req.params.id);
    
    res.json({ message: 'Asset deleted successfully' });
  } catch (error) {
    next(error);
  }
};

export const checkoutAsset = async (req, res, next) => {
  try {
    const { borrowerId, dueDate, notes } = req.body;
    
    if (!borrowerId) {
      throw new BadRequestError('Borrower ID is required');
    }

    // For non-admins, users can only checkout to themselves
    if (req.user.role !== 'admin' && req.user.role !== 'site_admin' && borrowerId !== req.user._id.toString()) {
      throw new ForbiddenError('Can only checkout assets to yourself');
    }

    const asset = await CheckoutService.checkoutItem(
      AssetItem, 
      req.params.id, 
      req.user._id, 
      borrowerId, 
      dueDate, 
      notes
    );

    // Populate after getting the result
    const populatedAsset = await AssetItem.findById(asset._id)
      .populate('site', 'name')
      .populate('category', 'name')
      .populate('checkedOutBy', 'name email')
      .populate('inCareOf', 'name email')
      .populate('history.user', 'name email');

    res.json(populatedAsset);
  } catch (error) {
    next(error);
  }
};

export const returnAsset = async (req, res, next) => {
  try {
    const { conditionNotes } = req.body;

    const asset = await CheckoutService.returnItem(
      AssetItem,
      req.params.id,
      req.user._id,
      conditionNotes
    );

    // Populate after getting the result
    const populatedAsset = await AssetItem.findById(asset._id)
      .populate('site', 'name')
      .populate('category', 'name')
      .populate('checkedOutBy', 'name email')
      .populate('history.user', 'name email');

    res.json(populatedAsset);
  } catch (error) {
    next(error);
  }
};

// ====== Export Functions ======

export const exportAssetsCsv = async (req, res, next) => {
  try {
    const { search, status, site, category, manufacturer, model, serialNumber } = req.query;
    
    // Build filter with site scoping
    const filter = {};
    
    // Site scoping for non-admins
    if (req.user.role !== 'admin') {
      filter.site = { $in: req.user.sites || [] };
    } else if (site) {
      filter.site = site;
    }
    
    if (status) filter.status = status;
    if (category) filter.category = category;
    if (manufacturer) filter.manufacturer = { $regex: manufacturer, $options: 'i' };
    if (model) filter.model = { $regex: model, $options: 'i' };
    if (serialNumber) filter.serial = { $regex: serialNumber, $options: 'i' };
    
    // Search across multiple fields
    if (search) {
      const searchRegex = new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$or = [
        { assetNumber: searchRegex },
        { name: searchRegex },
        { description: searchRegex },
        { manufacturer: searchRegex },
        { model: searchRegex },
        { serial: searchRegex }
      ];
    }

    const assets = await AssetItem.find(filter)
      .populate('site', 'name')
      .populate('category', 'name')
      .populate('inCareOf', 'name email')
      .populate('checkedOutBy', 'name email')
      .sort({ createdAt: -1 });

    // Generate CSV headers
    const headers = [
      'Asset Number',
      'Name',
      'Description',
      'Manufacturer',
      'Model',
      'Serial Number',
      'Category',
      'Site',
      'Status',
      'In Care Of',
      'Insured',
      'Insured Value',
      'Created At'
    ];

    // Generate CSV rows
    const rows = assets.map(asset => [
      asset.assetNumber || '',
      asset.name || '',
      asset.description || '',
      asset.manufacturer || '',
      asset.model || '',
      asset.serial || '',
      asset.category?.name || '',
      asset.site?.name || '',
      asset.status || '',
      asset.inCareOf?.name || '',
      asset.insured ? 'Yes' : 'No',
      asset.insuredValue || '',
      asset.createdAt ? new Date(asset.createdAt).toLocaleDateString() : ''
    ]);

    // Create CSV content
    const csvContent = [headers, ...rows]
      .map(row => row.map(field => `"${String(field).replace(/"/g, '""')}"`).join(','))
      .join('\n');

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename="assets-export-${new Date().toISOString().split('T')[0]}.csv"`);
    res.send(csvContent);
  } catch (error) {
    next(error);
  }
};

export const exportAssetsPdf = async (req, res, next) => {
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

export const generateAssetPrintSlip = async (req, res, next) => {
  try {
    const asset = await AssetItem.findById(req.params.id)
      .populate('site', 'name')
      .populate('category', 'name')
      .populate('inCareOf', 'name email')
      .populate('checkedOutBy', 'name email');

    if (!asset) {
      throw new NotFoundError('Asset not found');
    }

    // Check site access for non-admins
    if (req.user.role !== 'admin' && !req.user.sites.includes(asset.site._id.toString())) {
      throw new ForbiddenError('Access denied to this asset');
    }

    // Generate simple HTML slip
    const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <title>Asset Slip</title>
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
            <h2>ASSET SLIP</h2>
            <p>${asset.site?.name || 'Unknown Site'}</p>
          </div>
          <div class="field"><span class="label">Asset #:</span> ${asset.assetNumber || 'N/A'}</div>
          <div class="field"><span class="label">Name:</span> ${asset.name}</div>
          <div class="field"><span class="label">Manufacturer:</span> ${asset.manufacturer || 'N/A'}</div>
          <div class="field"><span class="label">Model:</span> ${asset.model || 'N/A'}</div>
          <div class="field"><span class="label">Serial #:</span> ${asset.serial || 'N/A'}</div>
          <div class="field"><span class="label">Status:</span> ${asset.status}</div>
          ${asset.checkedOutBy ? `<div class="field"><span class="label">Checked out to:</span> ${asset.checkedOutBy.name} (${asset.checkedOutBy.email})</div>` : ''}
          ${asset.dueDate ? `<div class="field"><span class="label">Due Date:</span> ${new Date(asset.dueDate).toLocaleDateString()}</div>` : ''}
          ${asset.insured ? `<div class="field"><span class="label">Insured Value:</span> R${asset.insuredValue?.toFixed(2) || '0.00'}</div>` : ''}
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