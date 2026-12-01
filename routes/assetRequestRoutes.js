const express = require('express');
const router = express.Router();

const {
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
} = require('../controllers/assetRequestController');

const {
  protect,
  adminOnly,
  technicianOnly,
} = require('../middleware/authMiddleware');

// Employee routes
router.get('/my', protect, getMyRequests);
router.post('/', protect, createRequest);

// Admin routes
router.get('/technicians', protect, adminOnly, getTechnicians);
router.get('/', protect, adminOnly, getAllRequests);

router.put('/:id/status', protect, adminOnly, updateRequestStatus);
router.put('/:id/fulfill', protect, adminOnly, fulfillRequest);

router.put('/:id/assign-technician', protect, adminOnly, assignTechnician);

router.delete('/:id', protect, adminOnly, deleteRequest);

// Technician routes
router.get(
  '/my-assigned-repairs',
  protect,
  technicianOnly,
  getMyAssignedRepairs
);

router.put('/:id/start-repair', protect, technicianOnly, startRepair);

router.put('/:id/complete-repair', protect, technicianOnly, completeRepair);

module.exports = router;
