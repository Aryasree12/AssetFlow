const mongoose = require('mongoose');

const notificationSettingsSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
    },

    requests: {
      type: Boolean,
      default: true,
    },

    maintenance: {
      type: Boolean,
      default: true,
    },

    updates: {
      type: Boolean,
      default: false,
    },

    email: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  }
);

const NotificationSettings = mongoose.model(
  'NotificationSettings',
  notificationSettingsSchema
);

module.exports = NotificationSettings;
