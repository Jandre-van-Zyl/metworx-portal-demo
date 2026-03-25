import { loginSchema } from '../utils/validators.js';
import { AuthService } from '../services/auth.service.js';
import { BadRequestError } from '../utils/http.js';

/**
 * @description Authenticate user with email and password. Returns JWT token and user data.
 * Supports both real authentication and demo mode (when DEMO_MODE env var is set).
 * @param {Object} req - Express request object
 * @param {string} req.body.email - User email address
 * @param {string} req.body.password - User password
 * @param {Object} res - Express response object
 * @param {Function} next - Express next middleware function
 * @returns {Object} { token, user: { id, name, email, role, sites } }
 * @throws {BadRequestError} If validation fails (invalid email format, missing fields)
 * @example
 *   POST /api/auth/login
 *   { "email": "admin@metworx.co.za", "password": "admin123" }
 */
export const login = async (req, res, next) => {
  try {
    const validatedData = loginSchema.parse(req.body);
    const result = await AuthService.login(validatedData.email, validatedData.password);
    res.json(result);
  } catch (error) {
    if (error.name === 'ZodError') {
      return next(new BadRequestError('Validation error', error.errors));
    }
    next(error);
  }
};

/**
 * @description Get current authenticated user's profile.
 * @param {Object} req - Express request object; requires req.user set by auth middleware
 * @param {Object} req.user - Authenticated user object (populated by JWT middleware)
 * @param {Object} res - Express response object
 * @returns {Object} { id, name, email, role, sites }
 * @example
 *   GET /api/auth/me
 *   Response: { id: "507f...", name: "Admin", email: "admin@metworx.co.za", role: "admin", sites: [...] }
 */
export const getMe = async (req, res) => {
  res.json({
    id: req.user._id,
    name: req.user.name,
    email: req.user.email,
    role: req.user.role,
    sites: req.user.sites
  });
};