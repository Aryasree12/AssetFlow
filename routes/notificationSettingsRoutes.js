const express = require('express');
const router = express.Router();

const {
  getNotificationSettings,
  updateNotificationSettings,
} = require('../controllers/notificationSettingsController');

const { protect, adminOnly } = require('../middleware/authMiddleware');

router.get('/', protect, adminOnly, getNotificationSettings);

router.put('/', protect, adminOnly, updateNotificationSettings);

module.exports = router;
