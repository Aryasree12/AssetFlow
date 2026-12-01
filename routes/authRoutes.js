const express = require('express');

const router = express.Router();

const {
  registerUser,
  loginUser,
  changePassword,
} = require('../controllers/authController');

const { protect, adminOnly } = require('../middleware/authMiddleware');

router.post('/register', registerUser);

router.post('/login', loginUser);

router.post('/change-password', protect, changePassword);

router.get('/profile', protect, (req, res) => {
  res.status(200).json({
    message: 'User profile fetched successfully',
    user: req.user,
  });
});

router.get('/admin-test', protect, adminOnly, (req, res) => {
  res.status(200).json({
    message: 'Welcome Admin! Access granted.',
  });
});

module.exports = router;
