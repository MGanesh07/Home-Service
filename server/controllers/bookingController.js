const Booking = require('../models/Booking');
const Service = require('../models/Service');

// POST /api/bookings  — Create a new booking
const createBooking = async (req, res, next) => {
  try {
    const { serviceId, address, notes, scheduledDate } = req.body;

    if (!serviceId) {
      return res.status(400).json({ success: false, message: 'Service is required' });
    }

    if (!address?.trim()) {
      return res.status(400).json({ success: false, message: 'Address is required' });
    }

    const service = await Service.findById(serviceId);
    if (!service) {
      return res.status(404).json({ success: false, message: 'Service not found' });
    }

    // Parse scheduled date — default to tomorrow if not provided
    let parsedDate = new Date();
    parsedDate.setDate(parsedDate.getDate() + 1);
    if (scheduledDate) {
      const d = new Date(scheduledDate);
      if (!isNaN(d.getTime())) parsedDate = d;
    }

    const booking = await Booking.create({
      userId: req.user._id,
      serviceId,
      status: 'SEARCHING',
      price: service.basePrice,
      address: address?.trim(),
      notes: notes || '',
      scheduledTime: parsedDate,
    });

    // Start searching for available workers
    if (global.bookingManager) {
      global.bookingManager.startSearch(booking._id.toString());
    }

    // Populate for response
    const populated = await Booking.findById(booking._id)
      .populate('serviceId', 'name category icon estimatedDuration basePrice')
      .populate('userId', 'name email phone');

    res.status(201).json({
      success: true,
      message: 'Booking confirmed. We will contact you shortly.',
      booking: populated,
    });
  } catch (err) {
    next(err);
  }
};

// GET /api/bookings/my  — User's booking history
const getMyBookings = async (req, res, next) => {
  try {
    const bookings = await Booking.find({ userId: req.user._id })
      .populate('serviceId', 'name category icon estimatedDuration')
      .populate('workerId', 'name phone rating totalJobs serviceCategory')
      .sort({ createdAt: -1 });

    res.json({ success: true, bookings });
  } catch (err) {
    next(err);
  }
};

// GET /api/bookings/:id  — Single booking details
const getBookingById = async (req, res, next) => {
  try {
    const booking = await Booking.findOne({
      _id: req.params.id,
      $or: [{ userId: req.user._id }, { workerId: req.user._id }],
    })
      .populate('serviceId', 'name category icon estimatedDuration basePrice')
      .populate('workerId', 'name phone rating totalJobs serviceCategory experience bio hourlyRate')
      .populate('userId', 'name email phone');

    if (!booking) {
      return res.status(404).json({ success: false, message: 'Booking not found' });
    }

    res.json({ success: true, booking });
  } catch (err) {
    next(err);
  }
};

// PUT /api/bookings/:id/cancel  — Cancel a booking
const cancelBooking = async (req, res, next) => {
  try {
    const { reason } = req.body;
    const booking = await Booking.findOne({
      _id: req.params.id,
      $or: [{ userId: req.user._id }, { workerId: req.user._id }],
    });

    if (!booking) {
      return res.status(404).json({ success: false, message: 'Booking not found' });
    }

    if (['COMPLETED', 'CANCELLED'].includes(booking.status)) {
      return res.status(400).json({ success: false, message: 'Cannot cancel this booking' });
    }

    const cancelReason = reason || `Cancelled by ${req.user.role}`;

    if (global.bookingManager) {
      await global.bookingManager.cancelBooking(booking._id.toString(), cancelReason);
    } else {
      await Booking.findByIdAndUpdate(booking._id, {
        status: 'CANCELLED',
        cancelReason,
      });
    }

    res.json({ success: true, message: 'Booking cancelled successfully' });
  } catch (err) {
    next(err);
  }
};

// GET /api/bookings/active — Active booking for current user
const getActiveBooking = async (req, res, next) => {
  try {
    const query =
      req.user.role === 'worker'
        ? { workerId: req.user._id, status: { $in: ['ASSIGNED', 'ON_THE_WAY', 'ARRIVED', 'IN_PROGRESS'] } }
        : { userId: req.user._id, status: { $in: ['SEARCHING', 'ASSIGNED', 'ON_THE_WAY', 'ARRIVED', 'IN_PROGRESS'] } };

    const booking = await Booking.findOne(query)
      .populate('serviceId', 'name category icon estimatedDuration basePrice')
      .populate('workerId', 'name phone rating totalJobs serviceCategory experience bio hourlyRate')
      .populate('userId', 'name email phone')
      .sort({ createdAt: -1 });

    res.json({ success: true, booking });
  } catch (err) {
    next(err);
  }
};

module.exports = { createBooking, getMyBookings, getBookingById, cancelBooking, getActiveBooking };
