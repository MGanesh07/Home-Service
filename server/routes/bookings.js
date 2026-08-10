const express = require('express');
const router = express.Router();
const {
  createBooking,
  getMyBookings,
  getBookingById,
  cancelBooking,
  getActiveBooking,
} = require('../controllers/bookingController');
const { protect, userOnly } = require('../middleware/auth');

router.post('/', protect, userOnly, createBooking);
router.get('/my', protect, getMyBookings);
router.get('/active', protect, getActiveBooking);
router.get('/:id', protect, getBookingById);
router.put('/:id/cancel', protect, cancelBooking);

module.exports = router;
