import Site from '../models/Site.js';
import { getPaginationParams, createPaginationResponse, NotFoundError, ConflictError } from '../utils/http.js';

/**
 * @description Create a new site.
 * @param {Object} req - Express request object
 * @param {Object} req.body - Site creation payload
 * @param {string} req.body.name - Site name (must be unique)
 * @param {boolean} [req.body.active=true] - Whether site is active
 * @param {Object} res - Express response object
 * @param {Function} next - Express next middleware function
 * @returns {Object} Created site: { id, name, active, createdAt }
 * @throws {ConflictError} If site name already exists
 */
export const createSite = async (req, res, next) => {
  try {
    const { name, active = true } = req.body;
    
    const site = await Site.create({ name, active });
    res.status(201).json(site);
  } catch (error) {
    if (error.code === 11000) {
      next(new ConflictError('Site name already exists'));
    } else {
      next(error);
    }
  }
};

/**
 * @description List all sites with pagination and filtering by name or active status.
 * @param {Object} req - Express request object
 * @param {number} [req.query.page=1] - Page number for pagination
 * @param {number} [req.query.limit=10] - Items per page
 * @param {string} [req.query.query] - Search by site name
 * @param {string} [req.query.active] - Filter by active status ('true' or 'false')
 * @param {Object} res - Express response object
 * @param {Function} next - Express next middleware function
 * @returns {Object} { data: Site[], pagination: { page, limit, total, pages } }
 */
export const getSites = async (req, res, next) => {
  try {
    const { page, limit, skip } = getPaginationParams(req.query);
    const { active, query } = req.query;

    const filter = {};
    if (active !== undefined) filter.active = active === 'true';
    if (query) {
      filter.name = { $regex: query, $options: 'i' };
    }

    const sites = await Site.find(filter)
      .sort({ name: 1 })
      .skip(skip)
      .limit(limit);

    const total = await Site.countDocuments(filter);

    res.json(createPaginationResponse(sites, total, page, limit));
  } catch (error) {
    next(error);
  }
};

/**
 * @description Update a site's name or active status.
 * @param {Object} req - Express request object
 * @param {string} req.params.id - Site ID
 * @param {Object} req.body - Update payload
 * @param {string} [req.body.name] - New site name
 * @param {boolean} [req.body.active] - New active status
 * @param {Object} res - Express response object
 * @param {Function} next - Express next middleware function
 * @returns {Object} Updated site: { id, name, active, updatedAt }
 * @throws {NotFoundError} If site not found
 * @throws {ConflictError} If name already exists
 */
export const updateSite = async (req, res, next) => {
  try {
    const { name, active } = req.body;
    const site = await Site.findByIdAndUpdate(
      req.params.id,
      { name, active },
      { new: true, runValidators: true }
    );

    if (!site) {
      throw new NotFoundError('Site not found');
    }

    res.json(site);
  } catch (error) {
    if (error.code === 11000) {
      next(new ConflictError('Site name already exists'));
    } else {
      next(error);
    }
  }
};