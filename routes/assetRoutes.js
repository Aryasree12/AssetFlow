const express = require('express');
const router = express.Router();

const {
  createAsset,
  getAllAssets,
  searchAssets,
  updateAsset,
  deleteAsset,
  assignAsset,
  unassignAsset,
} = require('../controllers/assetController');

const { protect, adminOnly } = require('../middleware/authMiddleware');

router.get('/test', (req, res) => {
  res.send('Asset route is working!');
});

router.post('/', protect, adminOnly, createAsset);

router.get('/search', protect, adminOnly, searchAssets);

router.get('/', protect, adminOnly, getAllAssets);

router.put('/:id/assign', protect, adminOnly, assignAsset);

router.put('/:id/unassign', protect, adminOnly, unassignAsset);

router.put('/:id', protect, adminOnly, updateAsset);

router.delete('/:id', protect, adminOnly, deleteAsset);

module.exports = router;
