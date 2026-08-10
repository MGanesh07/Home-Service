const express = require('express');
const router = express.Router();
const {
  getWorkers,
  getWorkerById,
  getWorkerDashboard,
  toggleAvailability,
} = require('../controllers/workerController');
const { protect, workerOnly } = require('../middleware/auth');

router.get('/', protect, getWorkers);
router.get('/dashboard', protect, workerOnly, getWorkerDashboard);
router.put('/availability', protect, workerOnly, toggleAvailability);
router.get('/:id', protect, getWorkerById);

module.exports = router;
