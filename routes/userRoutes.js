const express = require('express');
const router = express.Router();

const {
  createUser,
  getAllUsers,
  getUserById,
  updateUser,
  deleteUser,
  searchUsers,
} = require('../controllers/userController');

const { protect, adminOnly } = require('../middleware/authMiddleware');

router.post('/', protect, adminOnly, createUser);

router.get('/search', protect, adminOnly, searchUsers);

router.get('/', protect, adminOnly, getAllUsers);

router.get('/:id', protect, adminOnly, getUserById);

router.put('/:id', protect, adminOnly, updateUser);

router.delete('/:id', protect, adminOnly, deleteUser);

module.exports = router;
