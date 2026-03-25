import jwt from 'jsonwebtoken';
import User from '../models/User.js';

export const auth = async (req, res, next) => {
  try {
    const token = req.header('Authorization')?.replace('Bearer ', '');
    
    if (!token) {
      console.log('🔐 Auth: No token provided');
      return res.status(401).json({ message: 'No token, authorization denied' });
    }

    // Handle demo tokens
    if (token.startsWith('demo.')) {
      console.log('🔐 Auth: Using demo token:', token);
      const demoUsers = {
        'demo.admin.token': {
          _id: 'demo-admin-id',
          name: 'Admin',
          email: 'admin@metworx.co.za',
          role: 'admin',
          sites: [],
          active: true
        },
        'demo.user.token': {
          _id: 'demo-user-id', 
          name: 'Metworx User',
          email: 'user@metworx.co.za',
          role: 'user',
          sites: [],
          active: true
        }
      };

      const demoUser = demoUsers[token];
      if (demoUser) {
        console.log('🔐 Auth: Demo user authenticated:', demoUser.email);
        req.user = demoUser;
        return next();
      } else {
        console.log('🔐 Auth: Invalid demo token');
        return res.status(401).json({ message: 'Invalid demo token' });
      }
    }

    // Handle real JWT tokens
    console.log('🔐 Auth: Verifying JWT token');
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.id).select('-passwordHash');
    
    if (!user || !user.active) {
      return res.status(401).json({ message: 'Token is not valid' });
    }

    req.user = user;
    next();
  } catch (error) {
    res.status(401).json({ message: 'Token is not valid' });
  }
};