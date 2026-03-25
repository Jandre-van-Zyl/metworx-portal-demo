import Category from '../models/Category.js';
import { getPaginationParams, createPaginationResponse, BadRequestError, NotFoundError, ForbiddenError, ConflictError } from '../utils/http.js';

/**
 * @description List all categories with pagination and filtering by type and active status.
 * @param {Object} req - Express request object
 * @param {number} [req.query.page=1] - Page number for pagination
 * @param {number} [req.query.limit=10] - Items per page
 * @param {string} [req.query.type] - Filter by category type (toolkit, library, asset, reimbursives, other)
 * @param {string} [req.query.active] - Filter by active status ('true' or 'false')
 * @param {Object} res - Express response object
 * @param {Function} next - Express next middleware function
 * @returns {Object} { data: Category[], pagination: { page, limit, total, pages } }
 */
export const getCategories = async (req, res, next) => {
  try {
    const { page, limit, skip } = getPaginationParams(req.query);
    const { type, active } = req.query;

    const filter = {};
    if (type) filter.type = type;
    if (active !== undefined) filter.active = active === 'true';

    const categories = await Category.find(filter)
      .sort({ type: 1, name: 1 })
      .skip(skip)
      .limit(limit);

    const total = await Category.countDocuments(filter);

    res.json(createPaginationResponse(categories, total, page, limit));
  } catch (error) {
    next(error);
  }
};

/**
 * @description Create a new category.
 * @param {Object} req - Express request object
 * @param {Object} req.body - Category creation payload
 * @param {string} req.body.type - Category type (toolkit, library, asset, reimbursives, other)
 * @param {string} req.body.name - Category name
 * @param {string} [req.body.description] - Category description
 * @param {boolean} [req.body.active=true] - Whether category is active
 * @param {Object} res - Express response object
 * @param {Function} next - Express next middleware function
 * @returns {Object} Created category: { id, type, name, description, active, createdAt }
 * @throws {ConflictError} If category name already exists for this type
 */
export const createCategory = async (req, res, next) => {
  try {
    const { type, name, description, active = true } = req.body;

    const category = new Category({
      type,
      name,
      description,
      active
    });

    await category.save();
    res.status(201).json(category);
  } catch (error) {
    if (error.code === 11000) {
      next(new ConflictError('Category name already exists for this type'));
    } else {
      next(error);
    }
  }
};

/**
 * @description Update an existing category.
 * @param {Object} req - Express request object
 * @param {string} req.params.id - Category ID
 * @param {Object} req.body - Update payload (all fields optional)
 * @param {string} [req.body.name] - New category name
 * @param {string} [req.body.description] - New description
 * @param {boolean} [req.body.active] - New active status
 * @param {Object} res - Express response object
 * @param {Function} next - Express next middleware function
 * @returns {Object} Updated category
 * @throws {NotFoundError} If category not found
 * @throws {ConflictError} If name already exists for this type
 */
export const updateCategory = async (req, res, next) => {
  try {
    const { name, description, active } = req.body;

    const category = await Category.findByIdAndUpdate(
      req.params.id,
      { name, description, active },
      { new: true, runValidators: true }
    );

    if (!category) {
      throw new NotFoundError('Category not found');
    }

    res.json(category);
  } catch (error) {
    if (error.code === 11000) {
      next(new ConflictError('Category name already exists for this type'));
    } else {
      next(error);
    }
  }
};

/**
 * @description Delete a category. If it's referenced by library items, assets, or toolkit modules,
 * soft-delete by marking as inactive instead. Otherwise, hard-delete from database.
 * @param {Object} req - Express request object
 * @param {string} req.params.id - Category ID
 * @param {Object} res - Express response object
 * @param {Function} next - Express next middleware function
 * @returns {Object} Deleted/deactivated category
 * @throws {NotFoundError} If category not found
 */
export const deleteCategory = async (req, res, next) => {
  try {
    const category = await Category.findById(req.params.id);

    if (!category) {
      throw new NotFoundError('Category not found');
    }

    // Check if category is referenced by any items
    const LibraryItem = (await import('../models/LibraryItem.js')).default;
    const AssetItem = (await import('../models/AssetItem.js')).default;
    const ToolkitModule = (await import('../models/ToolkitModule.js')).default;

    const [libraryCount, assetCount, toolkitCount] = await Promise.all([
      LibraryItem.countDocuments({ category: req.params.id }),
      AssetItem.countDocuments({ category: req.params.id }),
      ToolkitModule.countDocuments({ category: req.params.id })
    ]);

    const totalReferences = libraryCount + assetCount + toolkitCount;

    if (totalReferences > 0) {
      // Soft delete instead of hard delete
      const updatedCategory = await Category.findByIdAndUpdate(
        req.params.id,
        { active: false },
        { new: true }
      );
      
      return res.json({ 
        message: `Category deactivated (used by ${totalReferences} items)`, 
        category: updatedCategory 
      });
    }

    // Hard delete if no references
    await Category.findByIdAndDelete(req.params.id);
    res.json({ message: 'Category deleted successfully' });
  } catch (error) {
    next(error);
  }
};

export const toggleCategory = async (req, res, next) => {
  try {
    const { active } = req.body;

    if (typeof active !== 'boolean') {
      throw new BadRequestError('Active field must be a boolean');
    }

    const category = await Category.findByIdAndUpdate(
      req.params.id,
      { active },
      { new: true }
    );

    if (!category) {
      throw new NotFoundError('Category not found');
    }

    res.json(category);
  } catch (error) {
    next(error);
  }
};