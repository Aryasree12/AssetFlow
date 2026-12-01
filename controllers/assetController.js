const Asset = require('../models/Asset');
const AssetRequest = require('../models/AssetRequest');
const User = require('../models/User');
const mongoose = require('mongoose');

const createAsset = async (req, res) => {
  try {
    const {
      assetId,
      name,
      category,
      brand,
      model,
      serialNumber,
      department,
      status,
      purchaseDate,
      warrantyExpiry,
      location,
    } = req.body;

    if (
      !assetId ||
      typeof assetId !== 'string' ||
      !assetId.trim() ||
      !name ||
      typeof name !== 'string' ||
      !name.trim() ||
      !category
    ) {
      return res.status(400).json({
        success: false,
        message: 'Asset ID, name and category are required',
      });
    }

    if (status && status !== 'Available') {
      return res.status(400).json({
        success: false,
        message: 'New assets must be created with Available status',
      });
    }

    const asset = await Asset.create({
      assetId: assetId.trim(),
      name: name.trim(),
      category,
      brand: brand?.trim() || '',
      model: model?.trim() || '',
      serialNumber: serialNumber?.trim() || undefined,
      department: department?.trim() || '',
      purchaseDate: purchaseDate || null,
      warrantyExpiry: warrantyExpiry || null,
      location: location?.trim() || '',
      status: 'Available',
      assignedTo: 'Unassigned',
      assignedUser: null,
      assignedAt: null,
      assignedBy: null,
    });

    return res.status(201).json({
      success: true,
      message: 'Asset created successfully',
      asset,
    });
  } catch (error) {
    console.error('Create asset error:', error);

    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: 'Asset ID or Serial Number already exists',
      });
    }

    return res.status(400).json({
      success: false,
      message: error.message || 'Failed to create asset',
    });
  }
};

const getAllAssets = async (req, res) => {
  try {
    const assets = await Asset.find()
      .populate('assignedUser', 'name email')
      .populate('assignedBy', 'name email')
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: assets.length,
      assets,
    });
  } catch (error) {
    console.error('Get assets error:', error);

    return res.status(500).json({
      success: false,
      message: 'Failed to fetch assets',
    });
  }
};

const searchAssets = async (req, res) => {
  try {
    const { search, category, department, status } = req.query;
    const filter = {};

    if (search) {
      const searchRegex = new RegExp(
        search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'),
        'i'
      );

      filter.$or = [{ assetId: searchRegex }, { name: searchRegex }];
    }

    if (category) filter.category = category;
    if (department) filter.department = department;
    if (status) filter.status = status;

    const assets = await Asset.find(filter)
      .populate('assignedUser', 'name email')
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: assets.length,
      assets,
    });
  } catch (error) {
    console.error('Search assets error:', error);

    return res.status(500).json({
      success: false,
      message: 'Failed to search assets',
    });
  }
};

const updateAsset = async (req, res) => {
  try {
    const asset = await Asset.findOne({
      assetId: req.params.id,
    });

    if (!asset) {
      return res.status(404).json({
        success: false,
        message: 'Asset not found',
      });
    }

    const allowedFields = [
      'name',
      'category',
      'brand',
      'model',
      'serialNumber',
      'department',
      'purchaseDate',
      'warrantyExpiry',
      'location',
    ];

    for (const field of allowedFields) {
      if (Object.prototype.hasOwnProperty.call(req.body, field)) {
        const value = req.body[field];

        if (
          ['name', 'category'].includes(field) &&
          (!value || (typeof value === 'string' && !value.trim()))
        ) {
          return res.status(400).json({
            success: false,
            message: `${field} is required`,
          });
        }

        if (field === 'serialNumber') {
          asset.serialNumber =
            typeof value === 'string' && value.trim()
              ? value.trim()
              : undefined;
        } else if (field === 'purchaseDate' || field === 'warrantyExpiry') {
          asset[field] = value || null;
        } else if (typeof value === 'string') {
          asset[field] = value.trim();
        } else {
          asset[field] = value;
        }
      }
    }

    if (Object.prototype.hasOwnProperty.call(req.body, 'status')) {
      const requestedStatus = req.body.status;

      const allowedStatuses = [
        'Available',
        'Assigned',
        'Maintenance',
        'Retired',
      ];

      if (!allowedStatuses.includes(requestedStatus)) {
        return res.status(400).json({
          success: false,
          message: 'Invalid asset status',
        });
      }

      if (requestedStatus !== asset.status) {
        if (requestedStatus === 'Assigned') {
          return res.status(400).json({
            success: false,
            message: 'Use the asset assignment function to assign an asset',
          });
        }

        if (
          asset.status === 'Assigned' &&
          ['Available', 'Maintenance', 'Retired'].includes(requestedStatus)
        ) {
          return res.status(409).json({
            success: false,
            message:
              'Unassign the asset or process its repair request before changing its status',
          });
        }

        if (asset.status === 'Maintenance') {
          const activeRepair = await AssetRequest.findOne({
            assetId: asset.assetId,
            requestType: 'Repair Existing Asset',
            status: 'Approved',
            repairStatus: { $ne: 'Completed' },
          });

          if (activeRepair) {
            return res.status(409).json({
              success: false,
              message:
                'This asset has an active repair request. Complete the repair first.',
            });
          }

          if (requestedStatus === 'Available') {
            asset.status = asset.assignedUser ? 'Assigned' : 'Available';
          } else if (requestedStatus === 'Retired') {
            if (asset.assignedUser) {
              return res.status(409).json({
                success: false,
                message: 'Unassign the employee before retiring this asset',
              });
            }

            asset.status = 'Retired';
          }
        } else if (asset.status === 'Available') {
          if (
            requestedStatus === 'Maintenance' ||
            requestedStatus === 'Retired'
          ) {
            asset.status = requestedStatus;
          }
        } else if (asset.status === 'Retired') {
          if (requestedStatus === 'Available') {
            asset.status = 'Available';
          }
        }
      }
    }

    await asset.save();

    const updatedAsset = await Asset.findById(asset._id)
      .populate('assignedUser', 'name email')
      .populate('assignedBy', 'name email');

    return res.status(200).json({
      success: true,
      message: 'Asset updated successfully',
      asset: updatedAsset,
    });
  } catch (error) {
    console.error('Update asset error:', error);

    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: 'Serial Number already exists',
      });
    }

    return res.status(400).json({
      success: false,
      message: error.message || 'Failed to update asset',
    });
  }
};

const deleteAsset = async (req, res) => {
  try {
    const asset = await Asset.findOne({
      assetId: req.params.id,
    });

    if (!asset) {
      return res.status(404).json({
        success: false,
        message: 'Asset not found',
      });
    }

    if (
      asset.assignedUser ||
      asset.status === 'Assigned' ||
      asset.status === 'Maintenance'
    ) {
      return res.status(409).json({
        success: false,
        message:
          'Assigned or maintenance assets cannot be deleted. Resolve their assignment or maintenance first.',
      });
    }

    const linkedRequest = await AssetRequest.findOne({
      $or: [{ assetId: asset.assetId }, { fulfilledAsset: asset._id }],
    });

    if (linkedRequest) {
      return res.status(409).json({
        success: false,
        message:
          'This asset has request or maintenance history and cannot be deleted.',
      });
    }

    await asset.deleteOne();

    return res.status(200).json({
      success: true,
      message: 'Asset deleted successfully',
    });
  } catch (error) {
    console.error('Delete asset error:', error);

    return res.status(500).json({
      success: false,
      message: 'Failed to delete asset',
    });
  }
};

const assignAsset = async (req, res) => {
  try {
    const { userId } = req.body;

    if (!userId || !mongoose.Types.ObjectId.isValid(userId)) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid user ID',
      });
    }

    const user = await User.findById(userId);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
      });
    }

    if (user.role !== 'user') {
      return res.status(400).json({
        success: false,
        message: 'Assets can only be assigned to Employee accounts',
      });
    }

    const asset = await Asset.findOne({
      assetId: req.params.id,
    });

    if (!asset) {
      return res.status(404).json({
        success: false,
        message: 'Asset not found',
      });
    }

    if (asset.status !== 'Available') {
      return res.status(400).json({
        success: false,
        message: 'Only available assets can be assigned',
      });
    }

    if (asset.assignedUser || asset.assignedTo !== 'Unassigned') {
      return res.status(400).json({
        success: false,
        message: 'Asset is already assigned or requires ownership verification',
      });
    }

    const activeRepair = await AssetRequest.findOne({
      assetId: asset.assetId,
      requestType: 'Repair Existing Asset',
      status: { $in: ['Pending', 'Approved'] },
      repairStatus: { $ne: 'Completed' },
    });

    if (activeRepair) {
      return res.status(409).json({
        success: false,
        message:
          'This asset has an active repair request and cannot be reassigned',
      });
    }

    asset.assignedUser = user._id;
    asset.assignedTo = user.name;
    asset.assignedAt = new Date();
    asset.assignedBy = req.user._id;
    asset.status = 'Assigned';

    await asset.save();

    const updatedAsset = await Asset.findById(asset._id)
      .populate('assignedUser', 'name email')
      .populate('assignedBy', 'name email');

    return res.status(200).json({
      success: true,
      message: 'Asset assigned successfully',
      asset: updatedAsset,
    });
  } catch (error) {
    console.error('Assign asset error:', error);

    return res.status(500).json({
      success: false,
      message: 'Failed to assign asset',
    });
  }
};

const unassignAsset = async (req, res) => {
  try {
    const asset = await Asset.findOne({
      assetId: req.params.id,
    });

    if (!asset) {
      return res.status(404).json({
        success: false,
        message: 'Asset not found',
      });
    }

    if (asset.status === 'Maintenance') {
      return res.status(409).json({
        success: false,
        message: 'An asset under maintenance cannot be unassigned',
      });
    }

    if (asset.status === 'Retired') {
      return res.status(400).json({
        success: false,
        message: 'A retired asset cannot be unassigned',
      });
    }

    if (!asset.assignedUser || asset.status !== 'Assigned') {
      return res.status(400).json({
        success: false,
        message: 'This asset is not currently assigned',
      });
    }

    const activeRepair = await AssetRequest.findOne({
      assetId: asset.assetId,
      requestType: 'Repair Existing Asset',
      status: { $in: ['Pending', 'Approved'] },
      repairStatus: { $ne: 'Completed' },
    });

    if (activeRepair) {
      return res.status(409).json({
        success: false,
        message:
          'This asset has an active repair request and cannot be unassigned',
      });
    }

    asset.assignedUser = null;
    asset.assignedTo = 'Unassigned';
    asset.assignedAt = null;
    asset.assignedBy = null;
    asset.status = 'Available';

    await asset.save();

    return res.status(200).json({
      success: true,
      message: 'Asset unassigned successfully',
      asset,
    });
  } catch (error) {
    console.error('Unassign asset error:', error);

    return res.status(500).json({
      success: false,
      message: 'Failed to unassign asset',
    });
  }
};

module.exports = {
  createAsset,
  getAllAssets,
  searchAssets,
  updateAsset,
  deleteAsset,
  assignAsset,
  unassignAsset,
};
