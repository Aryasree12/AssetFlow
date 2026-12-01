const jwt = require('jsonwebtoken');
const User = require('../models/User');

const protect = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        message: 'Not authorized. Please log in.',
      });
    }

    const token = authHeader.split(' ')[1];

    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    const user = await User.findById(decoded.id).select('-password');

    if (!user) {
      return res.status(401).json({
        message: 'User not found',
      });
    }

    req.user = user;

    return next();
  } catch (error) {
    console.error('Authentication error:', error.message);

    return res.status(401).json({
      message: 'Invalid or expired token',
    });
  }
};

const adminOnly = (req, res, next) => {
  if (req.user && req.user.role === 'admin') {
    return next();
  }

  return res.status(403).json({
    message: 'Access denied. Admin only.',
  });
};

const technicianOnly = (req, res, next) => {
  if (req.user && req.user.role === 'technician') {
    return next();
  }

  return res.status(403).json({
    message: 'Access denied. Technician only.',
  });
};

const adminOrTechnician = (req, res, next) => {
  if (req.user && ['admin', 'technician'].includes(req.user.role)) {
    return next();
  }

  return res.status(403).json({
    message: 'Access denied. Admin or Technician only.',
  });
};

module.exports = {
  protect,
  adminOnly,
  technicianOnly,
  adminOrTechnician,
};
