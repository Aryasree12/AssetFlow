const mongoose = require('mongoose');

const assetRequestSchema = new mongoose.Schema(
  {
    requestId: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },

    employee: {
      type: String,
      required: true,
      trim: true,
    },

    employeeId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },

    requestType: {
      type: String,
      enum: ['New Asset', 'Repair Existing Asset'],
      default: 'New Asset',
    },

    department: {
      type: String,
      required: true,
      trim: true,
    },

    asset: {
      type: String,
      required: true,
      trim: true,
    },

    assetId: {
      type: String,
      trim: true,
      required: function () {
        return this.requestType === 'Repair Existing Asset';
      },
    },

    fulfillmentStatus: {
      type: String,
      enum: ['Not Started', 'Awaiting Asset', 'Fulfilled', 'Not Applicable'],
      default: 'Not Started',
    },

    fulfilledAsset: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Asset',
      default: null,
    },

    fulfilledAt: {
      type: Date,
      default: null,
    },

    fulfilledBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },

    assignedTechnician: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },

    repairStatus: {
      type: String,
      enum: ['Not Assigned', 'Assigned', 'In Progress', 'Completed'],
      default: 'Not Assigned',
    },

    technicianNotes: {
      type: String,
      default: '',
      trim: true,
    },

    startedAt: {
      type: Date,
      default: null,
    },

    completedAt: {
      type: Date,
      default: null,
    },

    completedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },

    date: {
      type: Date,
      default: Date.now,
    },

    reason: {
      type: String,
      required: true,
      trim: true,
    },

    status: {
      type: String,
      enum: ['Pending', 'Approved', 'Rejected'],
      default: 'Pending',
    },
  },
  {
    timestamps: true,
  }
);

const AssetRequest = mongoose.model('AssetRequest', assetRequestSchema);

module.exports = AssetRequest;
