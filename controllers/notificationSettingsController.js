const NotificationSettings = require('../models/notificationSettingsModel');

const getNotificationSettings = async (req, res) => {
  try {
    let settings = await NotificationSettings.findOne({
      user: req.user._id,
    });

    if (!settings) {
      settings = await NotificationSettings.create({
        user: req.user._id,
      });
    }

    return res.status(200).json({
      success: true,
      settings,
    });
  } catch (error) {
    console.error('Get notification settings error:', error);

    return res.status(500).json({
      success: false,
      message: 'Failed to fetch notification settings',
    });
  }
};

const updateNotificationSettings = async (req, res) => {
  try {
    const { requests, maintenance, updates, email } = req.body;

    if (
      typeof requests !== 'boolean' ||
      typeof maintenance !== 'boolean' ||
      typeof updates !== 'boolean' ||
      typeof email !== 'boolean'
    ) {
      return res.status(400).json({
        success: false,
        message: 'Invalid notification preferences',
      });
    }

    const settings = await NotificationSettings.findOneAndUpdate(
      { user: req.user._id },
      {
        $set: {
          requests,
          maintenance,
          updates,
          email,
        },
      },
      {
        new: true,
        upsert: true,
        runValidators: true,
        setDefaultsOnInsert: true,
      }
    );

    return res.status(200).json({
      success: true,
      message: 'Notification preferences saved successfully',
      settings,
    });
  } catch (error) {
    console.error('Update notification settings error:', error);

    return res.status(500).json({
      success: false,
      message: 'Failed to update notification preferences',
    });
  }
};

module.exports = {
  getNotificationSettings,
  updateNotificationSettings,
};
