import User from '../models/User.js';
import { AuthService } from '../services/auth.service.js';
import { createUserSchema } from '../utils/validators.js';
import { getPaginationParams, createPaginationResponse, BadRequestError, ForbiddenError, NotFoundError, ConflictError } from '../utils/http.js';

/**
 * @description Create a new user. Admin-only operation. Validates input, checks for duplicate email,
 * hashes password, and stores in database.
 * @param {Object} req - Express request object (must be authenticated as admin)
 * @param {Object} req.body - User creation payload
 * @param {string} req.body.name - User's full name
 * @param {string} req.body.email - User's email (must be unique)
 * @param {string} req.body.password - User's password (will be hashed with bcrypt)
 * @param {string} req.body.role - User role: 'admin', 'site_admin', or 'user'
 * @param {string[]} req.body.sites - Array of Site IDs user is assigned to
 * @param {boolean} [req.body.active=true] - Whether user is active
 * @param {Object} res - Express response object
 * @param {Function} next - Express next middleware function
 * @returns {Object} Created user: { id, name, email, role, sites, active, createdAt }
 * @throws {ForbiddenError} If user is not admin
 * @throws {ConflictError} If email already exists
 * @throws {BadRequestError} If validation fails
 */
export const createUser = async (req, res, next) => {
  try {
    if (req.user.role !== 'admin') {
      throw new ForbiddenError('Only admin can create users');
    }

    const validatedData = createUserSchema.parse(req.body);
    
    const existingUser = await User.findOne({ email: validatedData.email });
    if (existingUser) {
      throw new ConflictError('User already exists');
    }

    const passwordHash = await AuthService.hashPassword(validatedData.password);
    
    const user = await User.create({
      name: validatedData.name,
      email: validatedData.email,
      passwordHash,
      role: validatedData.role,
      sites: validatedData.sites || [],
      active: validatedData.active
    });

    const userResponse = {
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      sites: user.sites,
      active: user.active,
      createdAt: user.createdAt
    };

    res.status(201).json(userResponse);
  } catch (error) {
    if (error.name === 'ZodError') {
      next(new BadRequestError('Validation error', error.errors));
    } else {
      next(error);
    }
  }
};

/**
 * @description List all users with pagination and filtering. Site admins cannot filter outside their assigned sites.
 * @param {Object} req - Express request object
 * @param {number} [req.query.page=1] - Page number for pagination
 * @param {number} [req.query.limit=10] - Items per page
 * @param {string} [req.query.role] - Filter by role ('admin', 'site_admin', 'user')
 * @param {string} [req.query.site] - Filter by site ID
 * @param {string} [req.query.active] - Filter by active status ('true' or 'false')
 * @param {string} [req.query.query] - Search by name or email
 * @param {Object} res - Express response object
 * @param {Function} next - Express next middleware function
 * @returns {Object} { data: User[], pagination: { page, limit, total, pages } }
 */
export const getUsers = async (req, res, next) => {
  try {
    const { page, limit, skip } = getPaginationParams(req.query);
    const { site, role, active, query } = req.query;

    const filter = {};
    if (site) filter.sites = site;
    if (role) filter.role = role;
    if (active !== undefined) filter.active = active === 'true';
    if (query) {
      filter.$or = [
        { name: { $regex: query, $options: 'i' } },
        { email: { $regex: query, $options: 'i' } }
      ];
    }

    const users = await User.find(filter)
      .select('-passwordHash')
      .populate('sites', 'name')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    const total = await User.countDocuments(filter);

    res.json(createPaginationResponse(users, total, page, limit));
  } catch (error) {
    next(error);
  }
};

/**
 * @description Update an existing user's profile, role, sites, or password. Site admins can only update
 * users within their assigned sites.
 * @param {Object} req - Express request object
 * @param {string} req.params.id - User ID to update
 * @param {Object} req.body - Update payload (all fields optional)
 * @param {string} [req.body.role] - New role ('admin', 'site_admin', 'user')
 * @param {string[]} [req.body.sites] - Array of Site IDs to assign
 * @param {boolean} [req.body.active] - Active status
 * @param {string} [req.body.password] - New password (will be hashed)
 * @param {Object} res - Express response object
 * @param {Function} next - Express next middleware function
 * @returns {Object} Updated user: { id, name, email, role, sites, active, updatedAt }
 * @throws {ForbiddenError} If site_admin tries to update user outside their sites
 * @throws {NotFoundError} If user not found
 */
export const updateUser = async (req, res, next) => {
  try {
    const { active, sites, role, password } = req.body;

    if (req.user.role === 'site_admin') {
      const userToUpdate = await User.findById(req.params.id);
      if (!userToUpdate) {
        throw new NotFoundError('User not found');
      }

      const hasAccess = userToUpdate.sites.every(siteId => 
        req.user.sites.includes(siteId.toString())
      );

      if (!hasAccess) {
        throw new ForbiddenError('Cannot update user outside your sites');
      }
    }

    const updateData = { active, sites, role };
    if (password) {
      updateData.passwordHash = await AuthService.hashPassword(password);
    }

    const user = await User.findByIdAndUpdate(
      req.params.id,
      updateData,
      { new: true }
    ).select('-passwordHash').populate('sites', 'name');

    if (!user) {
      throw new NotFoundError('User not found');
    }

    res.json(user);
  } catch (error) {
    next(error);
  }
};