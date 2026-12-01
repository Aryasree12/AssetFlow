const mongoose = require('mongoose');
const AssetRequest = require('../models/AssetRequest');
const Asset = require('../models/Asset');
const User = require('../models/User');

const getAllRequests = async (req, res) => {
  try {
    const requests = await AssetRequest.find()
      .populate('fulfilledAsset', 'assetId name')
      .populate('employeeId', 'name email')
      .populate('assignedTechnician', 'name email')
      .populate('fulfilledBy', 'name email')
      .populate('completedBy', 'name email')
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: requests.length,
      requests,
    });
  } catch (error) {
    console.error('Get requests error:', error);

    return res.status(500).json({
      success: false,
      message: 'Failed to fetch asset requests',
    });
  }
};

const getMyRequests = async (req, res) => {
  try {
    const requests = await AssetRequest.find({
      employeeId: req.user._id,
    })
      .populate('fulfilledAsset', 'assetId name')
      .populate('assignedTechnician', 'name email')
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: requests.length,
      requests,
    });
  } catch (error) {
    console.error('Get employee requests error:', error);

    return res.status(500).json({
      success: false,
      message: 'Failed to fetch your requests',
    });
  }
};

const createRequest = async (req, res) => {
  try {
    if (req.user.role !== 'user') {
      return res.status(403).json({
        success: false,
        message: 'Only employees can submit asset requests',
      });
    }

    const {
      requestType = 'New Asset',
      department,
      asset,
      assetId,
      date,
      reason,
    } = req.body;

    if (!department || !reason) {
      return res.status(400).json({
        success: false,
        message: 'Please fill in all required fields',
      });
    }

    if (!['New Asset', 'Repair Existing Asset'].includes(requestType)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid request type',
      });
    }

    let selectedAsset = null;
    let assetName = asset;

    if (requestType === 'Repair Existing Asset') {
      if (!assetId || typeof assetId !== 'string') {
        return res.status(400).json({
          success: false,
          message: 'Please enter the existing Asset ID',
        });
      }

      selectedAsset = await Asset.findOne({
        assetId: assetId.trim(),
      });

      if (!selectedAsset) {
        return res.status(404).json({
          success: false,
          message: 'Asset ID not found in the system',
        });
      }

      if (selectedAsset.status !== 'Assigned' || !selectedAsset.assignedUser) {
        return res.status(400).json({
          success: false,
          message: 'This asset is not currently assigned to an employee',
        });
      }

      if (String(selectedAsset.assignedUser) !== String(req.user._id)) {
        return res.status(403).json({
          success: false,
          message:
            'You can only request repairs for assets assigned to your account',
        });
      }

      const existingRepair = await AssetRequest.findOne({
        assetId: selectedAsset.assetId,
        requestType: 'Repair Existing Asset',
        status: 'Approved',
        repairStatus: { $ne: 'Completed' },
      });

      if (existingRepair) {
        return res.status(409).json({
          success: false,
          message: 'A repair request for this asset is already active',
        });
      }

      assetName = selectedAsset.name;
    } else if (!asset || typeof asset !== 'string' || !asset.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Please enter the requested asset',
      });
    }

    const latestRequest = await AssetRequest.findOne({
      requestId: /^REQ-\d+$/,
    }).sort({ createdAt: -1 });

    const lastNumber = latestRequest
      ? parseInt(latestRequest.requestId.split('-')[1], 10)
      : 0;

    const requestId = `REQ-${String(lastNumber + 1).padStart(3, '0')}`;

    const request = await AssetRequest.create({
      requestId,
      employee: req.user.name,
      employeeId: req.user._id,
      requestType,
      department,
      asset: assetName,
      assetId: selectedAsset ? selectedAsset.assetId : undefined,
      date: date || new Date(),
      reason: reason.trim(),
      status: 'Pending',
      fulfillmentStatus:
        requestType === 'New Asset' ? 'Not Started' : 'Not Applicable',
      repairStatus: 'Not Assigned',
    });

    return res.status(201).json({
      success: true,
      message: 'Asset request created successfully',
      request,
    });
  } catch (error) {
    console.error('Create request error:', error);

    return res.status(500).json({
      success: false,
      message: 'Failed to create asset request',
    });
  }
};

const updateRequestStatus = async (req, res) => {
  try {
    const { status } = req.body;

    if (!['Pending', 'Approved', 'Rejected'].includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid request status',
      });
    }

    const request = await AssetRequest.findById(req.params.id);

    if (!request) {
      return res.status(404).json({
        success: false,
        message: 'Asset request not found',
      });
    }

    if (request.status !== 'Pending') {
      return res.status(400).json({
        success: false,
        message: 'Only pending requests can be approved or rejected',
      });
    }

    if (
      status === 'Approved' &&
      request.requestType === 'Repair Existing Asset'
    ) {
      const asset = await Asset.findOne({
        assetId: request.assetId,
      });

      if (!asset) {
        return res.status(404).json({
          success: false,
          message: 'The requested asset could not be found',
        });
      }

      if (
        asset.status !== 'Assigned' ||
        String(asset.assignedUser) !== String(request.employeeId)
      ) {
        return res.status(400).json({
          success: false,
          message: 'The asset assignment could not be verified',
        });
      }

      asset.status = 'Maintenance';
      await asset.save();

      request.fulfillmentStatus = 'Not Applicable';
      request.repairStatus = 'Not Assigned';
    } else if (status === 'Approved' && request.requestType === 'New Asset') {
      request.fulfillmentStatus = 'Awaiting Asset';
    } else if (status === 'Rejected') {
      request.fulfillmentStatus = 'Not Applicable';
    }

    request.status = status;
    await request.save();

    return res.status(200).json({
      success: true,
      message: 'Request status updated successfully',
      request,
    });
  } catch (error) {
    console.error('Update request error:', error);

    return res.status(500).json({
      success: false,
      message: 'Failed to update asset request status',
    });
  }
};

const fulfillRequest = async (req, res) => {
  try {
    const { assetId } = req.body;

    if (!assetId || typeof assetId !== 'string' || !assetId.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Please provide the registered Asset ID',
      });
    }

    const request = await AssetRequest.findById(req.params.id);

    if (!request) {
      return res.status(404).json({
        success: false,
        message: 'Asset request not found',
      });
    }

    if (request.requestType !== 'New Asset') {
      return res.status(400).json({
        success: false,
        message: 'Only new asset requests can be fulfilled here',
      });
    }

    if (request.status !== 'Approved') {
      return res.status(400).json({
        success: false,
        message: 'Only approved requests can be fulfilled',
      });
    }

    if (request.fulfillmentStatus === 'Fulfilled') {
      return res.status(400).json({
        success: false,
        message: 'This request has already been fulfilled',
      });
    }

    const asset = await Asset.findOne({
      assetId: assetId.trim(),
    });

    if (!asset) {
      return res.status(404).json({
        success: false,
        message: 'Registered asset not found. Please check the Asset ID.',
      });
    }

    if (
      asset.status !== 'Available' ||
      asset.assignedUser ||
      (asset.assignedTo && asset.assignedTo !== 'Unassigned')
    ) {
      return res.status(400).json({
        success: false,
        message: 'This asset is not available for assignment',
      });
    }

    let employee = null;

    if (request.employeeId) {
      employee = await User.findById(request.employeeId);
    }

    if (!employee) {
      const escapedName = request.employee
        .trim()
        .replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

      const matchingEmployees = await User.find({
        name: new RegExp(`^${escapedName}$`, 'i'),
      });

      if (matchingEmployees.length === 0) {
        return res.status(404).json({
          success: false,
          message: 'Employee account not found',
        });
      }

      if (matchingEmployees.length > 1) {
        return res.status(409).json({
          success: false,
          message:
            'Multiple employees have this name. Employee linking needs verification.',
        });
      }

      employee = matchingEmployees[0];
      request.employeeId = employee._id;
    }

    if (employee.role !== 'user') {
      return res.status(400).json({
        success: false,
        message: 'This request does not belong to an employee account',
      });
    }

    const alreadyLinked = await AssetRequest.findOne({
      fulfilledAsset: asset._id,
      fulfillmentStatus: 'Fulfilled',
    });

    if (alreadyLinked) {
      return res.status(400).json({
        success: false,
        message: 'This asset is already linked to another fulfilled request',
      });
    }

    asset.assignedUser = employee._id;
    asset.assignedTo = employee.name;
    asset.assignedAt = new Date();
    asset.assignedBy = req.user._id;
    asset.status = 'Assigned';

    await asset.save();

    request.fulfilledAsset = asset._id;
    request.fulfilledAt = new Date();
    request.fulfilledBy = req.user._id;
    request.fulfillmentStatus = 'Fulfilled';

    await request.save();

    return res.status(200).json({
      success: true,
      message: 'Asset request fulfilled and asset assigned successfully',
      request,
      asset,
    });
  } catch (error) {
    console.error('Fulfill request error:', error);

    return res.status(500).json({
      success: false,
      message: 'Failed to fulfill asset request',
    });
  }
};

const getTechnicians = async (req, res) => {
  try {
    const technicians = await User.find({
      role: 'technician',
    }).select('name email phone');

    return res.status(200).json({
      success: true,
      count: technicians.length,
      technicians,
    });
  } catch (error) {
    console.error('Get technicians error:', error);

    return res.status(500).json({
      success: false,
      message: 'Failed to fetch technicians',
    });
  }
};

const assignTechnician = async (req, res) => {
  try {
    const { technicianId } = req.body;

    if (!technicianId || !mongoose.isValidObjectId(technicianId)) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid technician ID',
      });
    }

    const request = await AssetRequest.findById(req.params.id);

    if (!request) {
      return res.status(404).json({
        success: false,
        message: 'Asset request not found',
      });
    }

    if (
      request.requestType !== 'Repair Existing Asset' ||
      request.status !== 'Approved'
    ) {
      return res.status(400).json({
        success: false,
        message: 'Only approved repair requests can be assigned to technicians',
      });
    }

    if (
      request.repairStatus === 'In Progress' ||
      request.repairStatus === 'Completed'
    ) {
      return res.status(400).json({
        success: false,
        message: 'This repair has already started or been completed',
      });
    }

    const technician = await User.findOne({
      _id: technicianId,
      role: 'technician',
    });

    if (!technician) {
      return res.status(404).json({
        success: false,
        message: 'Technician account not found',
      });
    }

    request.assignedTechnician = technician._id;
    request.repairStatus = 'Assigned';

    await request.save();

    const updatedRequest = await AssetRequest.findById(request._id)
      .populate('employeeId', 'name email')
      .populate('assignedTechnician', 'name email');

    return res.status(200).json({
      success: true,
      message: 'Repair request assigned to technician successfully',
      request: updatedRequest,
    });
  } catch (error) {
    console.error('Assign technician error:', error);

    return res.status(500).json({
      success: false,
      message: 'Failed to assign technician',
    });
  }
};

const getMyAssignedRepairs = async (req, res) => {
  try {
    const requests = await AssetRequest.find({
      assignedTechnician: req.user._id,
      requestType: 'Repair Existing Asset',
      status: 'Approved',
      repairStatus: { $in: ['Assigned', 'In Progress'] },
    })
      .populate('employeeId', 'name email')
      .populate('assignedTechnician', 'name email')
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: requests.length,
      requests,
    });
  } catch (error) {
    console.error('Get assigned repairs error:', error);

    return res.status(500).json({
      success: false,
      message: 'Failed to fetch assigned repair requests',
    });
  }
};

const startRepair = async (req, res) => {
  try {
    const request = await AssetRequest.findOne({
      _id: req.params.id,
      assignedTechnician: req.user._id,
      requestType: 'Repair Existing Asset',
      status: 'Approved',
    });

    if (!request) {
      return res.status(404).json({
        success: false,
        message: 'Assigned repair request not found',
      });
    }

    if (request.repairStatus !== 'Assigned') {
      return res.status(400).json({
        success: false,
        message: 'Only assigned repairs can be started',
      });
    }

    request.repairStatus = 'In Progress';
    request.startedAt = new Date();

    await request.save();

    return res.status(200).json({
      success: true,
      message: 'Repair started successfully',
      request,
    });
  } catch (error) {
    console.error('Start repair error:', error);

    return res.status(500).json({
      success: false,
      message: 'Failed to start repair',
    });
  }
};

const completeRepair = async (req, res) => {
  try {
    const { technicianNotes } = req.body;

    if (
      !technicianNotes ||
      typeof technicianNotes !== 'string' ||
      !technicianNotes.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: 'Please enter the repair work performed',
      });
    }

    const request = await AssetRequest.findOne({
      _id: req.params.id,
      assignedTechnician: req.user._id,
      requestType: 'Repair Existing Asset',
      status: 'Approved',
    });

    if (!request) {
      return res.status(404).json({
        success: false,
        message: 'Assigned repair request not found',
      });
    }

    if (request.repairStatus !== 'In Progress') {
      return res.status(400).json({
        success: false,
        message: 'Start the repair before completing it',
      });
    }

    const asset = await Asset.findOne({
      assetId: request.assetId,
    });

    if (!asset) {
      return res.status(404).json({
        success: false,
        message: 'Associated asset not found',
      });
    }

    if (asset.status !== 'Maintenance') {
      return res.status(400).json({
        success: false,
        message: 'The associated asset is not currently under maintenance',
      });
    }

    const wasAssigned =
      Boolean(asset.assignedUser) ||
      (asset.assignedTo && asset.assignedTo !== 'Unassigned');

    asset.status = wasAssigned ? 'Assigned' : 'Available';

    await asset.save();

    request.technicianNotes = technicianNotes.trim();
    request.repairStatus = 'Completed';
    request.completedAt = new Date();
    request.completedBy = req.user._id;

    await request.save();

    return res.status(200).json({
      success: true,
      message: 'Repair completed successfully',
      request,
      asset,
    });
  } catch (error) {
    console.error('Complete repair error:', error);

    return res.status(500).json({
      success: false,
      message: 'Failed to complete repair',
    });
  }
};

const deleteRequest = async (req, res) => {
  try {
    const request = await AssetRequest.findById(req.params.id);

    if (!request) {
      return res.status(404).json({
        success: false,
        message: 'Asset request not found',
      });
    }

    if (
      request.repairStatus === 'In Progress' ||
      request.repairStatus === 'Completed'
    ) {
      return res.status(400).json({
        success: false,
        message: 'A repair that has started or completed cannot be deleted',
      });
    }

    await request.deleteOne();

    return res.status(200).json({
      success: true,
      message: 'Asset request deleted successfully',
    });
  } catch (error) {
    console.error('Delete request error:', error);

    return res.status(500).json({
      success: false,
      message: 'Failed to delete asset request',
    });
  }
};

module.exports = {
  getAllRequests,
  getMyRequests,
  createRequest,
  updateRequestStatus,
  fulfillRequest,
  getTechnicians,
  assignTechnician,
  getMyAssignedRepairs,
  startRepair,
  completeRepair,
  deleteRequest,
};
