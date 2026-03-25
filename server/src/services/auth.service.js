import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import User from "../models/User.js";
import { UnauthorizedError } from "../utils/http.js";

export class AuthService {
  static async login(email, password) {
    // Find user and explicitly include passwordHash
    const user = await User.findOne({ email, active: true }).select(
      "+passwordHash"
    );

    if (!user) {
      throw new UnauthorizedError("Invalid credentials");
    }

    // Check if passwordHash exists
    if (!user.passwordHash) {
      throw new UnauthorizedError("User configuration error");
    }

    const isValidPassword = await bcrypt.compare(password, user.passwordHash);
    if (!isValidPassword) {
      throw new UnauthorizedError("Invalid credentials");
    }

    const token = jwt.sign(
      {
        id: user._id,
        role: user.role,
        sites: user.sites,
      },
      process.env.JWT_SECRET,
      { expiresIn: "7d" }
    );

    return {
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        sites: user.sites,
      },
    };
  }

  static async hashPassword(password) {
    if (!password) {
      throw new Error("Password is required");
    }
    const saltRounds = 12;
    return await bcrypt.hash(password, saltRounds);
  }
}
