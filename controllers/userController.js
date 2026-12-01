const mongoose = require('mongoose');
const User = require('../models/User');
const Asset = require('../models/Asset');
const AssetRequest = require('../models/AssetRequest');
const bcrypt = require('bcryptjs');

const hasLinkedRecords = async userId => {
  const [linkedAsset, linkedRequest] = await Promise.all([
    Asset.exists({
      $or: [{ assignedUser: userId }, { assignedBy: userId }],
    }),

    AssetRequest.exists({
      $or: [
        { employeeId: userId },
        { assignedTechnician: userId },
        { fulfilledBy: userId },
        { completedBy: userId },
      ],
    }),
  ]);

  return Boolean(linkedAsset || linkedRequest);
};

const createUser = async (req, res) => {
  try {
    const { name, email, password, phone, role } = req.body;

    if (
      !name ||
      typeof name !== 'string' ||
      !name.trim() ||
      !email ||
      typeof email !== 'string' ||
      !email.trim() ||
      !password ||
      typeof password !== 'string'
    ) {
      return res.status(400).json({
        success: false,
        message: 'Please fill in all required fields',
      });
    }

    if (password.length < 8) {
      return res.status(400).json({
        success: false,
        message: 'Password must contain at least 8 characters',
      });
    }

    const userRole = role || 'user';

    if (!['user', 'technician'].includes(userRole)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid account role. Admin accounts cannot be created here.',
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    const existingUser = await User.findOne({
      email: normalizedEmail,
    });

    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: 'Email address is already registered',
      });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const user = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      password: hashedPassword,
      phone: typeof phone === 'string' ? phone.trim() : '',
      role: userRole,
    });

    return res.status(201).json({
      success: true,
      message: 'User account created successfully',
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role,
      },
    });
  } catch (error) {
    console.error('Create user error:', error);

    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: 'Email address is already registered',
      });
    }

    return res.status(500).json({
      success: false,
      message: 'Failed to create user account',
    });
  }
};

const getAllUsers = async (req, res) => {
  try {
    const users = await User.find().select('-password').sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: users.length,
      users,
    });
  } catch (error) {
    console.error('Get users error:', error);

    return res.status(500).json({
      success: false,
      message: 'Failed to fetch users',
    });
  }
};

const getUserById = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid user ID',
      });
    }

    const user = await User.findById(req.params.id).select('-password');

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
      });
    }

    return res.status(200).json({
      success: true,
      user,
    });
  } catch (error) {
    console.error('Get user error:', error);

    return res.status(500).json({
      success: false,
      message: 'Failed to fetch user',
    });
  }
};

const updateUser = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid user ID',
      });
    }

    const { name, email, phone, role } = req.body;

    const user = await User.findById(req.params.id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
      });
    }

    if (name !== undefined) {
      if (typeof name !== 'string' || !name.trim()) {
        return res.status(400).json({
          success: false,
          message: 'Please enter a valid name',
        });
      }

      user.name = name.trim();
    }

    if (email !== undefined) {
      if (typeof email !== 'string' || !email.trim()) {
        return res.status(400).json({
          success: false,
          message: 'Please enter a valid email address',
        });
      }

      user.email = email.trim().toLowerCase();
    }

    if (phone !== undefined) {
      user.phone = typeof phone === 'string' ? phone.trim() : '';
    }

    if (role !== undefined) {
      if (!['admin', 'user', 'technician'].includes(role)) {
        return res.status(400).json({
          success: false,
          message: 'Invalid user role',
        });
      }

      if (String(req.user._id) === String(user._id) && role !== user.role) {
        return res.status(403).json({
          success: false,
          message: 'You cannot change your own account role',
        });
      }

      if (role !== user.role) {
        const linkedRecords = await hasLinkedRecords(user._id);

        if (linkedRecords) {
          return res.status(409).json({
            success: false,
            message:
              'This user has linked asset or request records. Their role cannot be changed.',
          });
        }

        if (user.role === 'admin' && role !== 'admin') {
          const adminCount = await User.countDocuments({
            role: 'admin',
          });

          if (adminCount <= 1) {
            return res.status(400).json({
              success: false,
              message: 'The last administrator cannot be demoted',
            });
          }
        }
      }

      user.role = role;
    }

    await user.save();

    return res.status(200).json({
      success: true,
      message: 'User updated successfully',
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role,
      },
    });
  } catch (error) {
    console.error('Update user error:', error);

    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: 'This email address is already registered.',
      });
    }

    return res.status(500).json({
      success: false,
      message: 'Failed to update user',
    });
  }
};

const deleteUser = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid user ID',
      });
    }

    const user = await User.findById(req.params.id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
      });
    }

    if (String(req.user._id) === String(user._id)) {
      return res.status(403).json({
        success: false,
        message: 'You cannot delete your own account',
      });
    }

    if (user.role === 'admin') {
      const adminCount = await User.countDocuments({
        role: 'admin',
      });

      if (adminCount <= 1) {
        return res.status(400).json({
          success: false,
          message: 'The last administrator cannot be deleted',
        });
      }
    }

    const linkedRecords = await hasLinkedRecords(user._id);

    if (linkedRecords) {
      return res.status(409).json({
        success: false,
        message:
          'This user has linked asset or request records and cannot be deleted. Existing records must be preserved.',
      });
    }

    await user.deleteOne();

    return res.status(200).json({
      success: true,
      message: 'User deleted successfully',
    });
  } catch (error) {
    console.error('Delete user error:', error);

    return res.status(500).json({
      success: false,
      message: 'Failed to delete user',
    });
  }
};

const searchUsers = async (req, res) => {
  try {
    const { search, role } = req.query;
    const filter = {};

    if (search) {
      const searchRegex = new RegExp(
        search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'),
        'i'
      );

      filter.$or = [{ name: searchRegex }, { email: searchRegex }];
    }

    if (role) {
      if (!['admin', 'user', 'technician'].includes(role)) {
        return res.status(400).json({
          success: false,
          message: 'Invalid user role filter',
        });
      }

      filter.role = role;
    }

    const users = await User.find(filter)
      .select('-password')
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: users.length,
      users,
    });
  } catch (error) {
    console.error('Search users error:', error);

    return res.status(500).json({
      success: false,
      message: 'Failed to search users',
    });
  }
};

module.exports = {
  createUser,
  getAllUsers,
  getUserById,
  updateUser,
  deleteUser,
  searchUsers,
};
