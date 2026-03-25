import mongoose from "mongoose";
import bcrypt from "bcryptjs";

/**
 * User Schema
 * @description Represents an authenticated user in the Metworx Portal system.
 * Users can have one of three roles (admin, site_admin, user) and are assigned to one or more sites.
 * Passwords are hashed with bcrypt before storage (never stored in plaintext).
 * 
 * @typedef {Object} User
 * @property {string} name - User's full name (required, trimmed)
 * @property {string} email - User's unique email address (required, lowercase, trimmed, unique indexed)
 * @property {string} passwordHash - Bcrypt hashed password (required, not selected by default in queries)
 * @property {string} role - User role: 'admin', 'site_admin', or 'user' (default: 'user')
 * @property {ObjectId[]} sites - Array of Site IDs user is assigned to
 * @property {boolean} active - Whether user account is active (default: true)
 * @property {Date} createdAt - Timestamp of user creation (auto-managed)
 * @property {Date} updatedAt - Timestamp of last user update (auto-managed)
 * 
 * @method checkPassword - Verify password against stored hash
 *   @param {string} password - Plain text password to verify
 *   @returns {Promise<boolean>} True if password matches hash
 */
const userSchema = new mongoose.Schema({
  name: { 
    type: String, 
    required: true,
    trim: true
  },
  email: { 
    type: String, 
    required: true, 
    unique: true,
    lowercase: true,
    trim: true
  },
  passwordHash: { 
    type: String, 
    required: true,
    select: false
  },
  role: { 
    type: String, 
    enum: ['admin', 'site_admin', 'user'], 
    default: 'user' 
  },
  sites: [{ 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'Site' 
  }],
  active: { 
    type: Boolean, 
    default: true 
  }
}, { 
  timestamps: true 
});

/**
 * Verify password against stored hash using bcrypt
 * @param {string} password - Plain text password to verify
 * @returns {Promise<boolean>} True if password matches, false otherwise
 * @example
 *   const user = await User.findById(id).select('+passwordHash');
 *   const isValid = await user.checkPassword('mypassword');
 */
userSchema.methods.checkPassword = async function(password) {
  return await bcrypt.compare(password, this.passwordHash);
};

// Indexes for common queries
userSchema.index({ role: 1 });
userSchema.index({ active: 1 });

export default mongoose.model("User", userSchema);