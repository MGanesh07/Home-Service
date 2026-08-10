const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Booking = require('../models/Booking');
const BookingManager = require('../utils/BookingManager');

let bookingManager;

const socketHandler = (io) => {
  bookingManager = new BookingManager(io);

  // Expose bookingManager globally so controllers can use it
  global.bookingManager = bookingManager;

  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth.token;
      if (!token) return next(new Error('Authentication error'));

      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      const user = await User.findById(decoded.id).select('-password');
      if (!user) return next(new Error('User not found'));

      socket.user = user;
      next();
    } catch (err) {
      next(new Error('Invalid token'));
    }
  });

  io.on('connection', async (socket) => {
    const user = socket.user;
    console.log(`🔌 Connected: ${user.name} (${user.role}) [${socket.id}]`);

    // Store socket ID
    await User.findByIdAndUpdate(user._id, { socketId: socket.id });

    // Join personal room
    if (user.role === 'user') {
      socket.join(`user_${user._id}`);
    } else if (user.role === 'worker') {
      socket.join(`worker_${user._id}`);
    }

    // ── WORKER: Accept a booking request ──────────────────────────
    socket.on('accept_request', async ({ bookingId }) => {
      try {
        const result = await bookingManager.acceptRequest(bookingId, user._id);

        if (!result.success) {
          socket.emit('request_taken', { bookingId, message: result.message });
          return;
        }

        const booking = result.booking;

        // Notify the user
        io.to(`user_${booking.userId._id || booking.userId}`).emit('booking_confirmed', {
          bookingId: booking._id,
          status: booking.status,
          worker: booking.workerId,
          service: booking.serviceId,
          estimatedArrival: booking.estimatedArrival,
          price: booking.price,
          address: booking.address,
        });

        // Confirm to the accepting worker
        socket.emit('job_assigned', {
          bookingId: booking._id,
          user: booking.userId,
          service: booking.serviceId,
          address: booking.address,
          price: booking.price,
          notes: booking.notes,
          estimatedArrival: booking.estimatedArrival,
        });

        console.log(`✅ Booking ${bookingId} assigned to ${user.name}`);
      } catch (err) {
        console.error('accept_request error:', err);
        socket.emit('error_event', { message: 'Failed to accept request' });
      }
    });

    // ── WORKER: Update job status ─────────────────────────────────
    socket.on('update_status', async ({ bookingId, status }) => {
      try {
        const validStatuses = ['ON_THE_WAY', 'ARRIVED', 'IN_PROGRESS', 'COMPLETED'];
        if (!validStatuses.includes(status)) {
          return socket.emit('error_event', { message: 'Invalid status' });
        }

        const updateData = { status };
        if (status === 'COMPLETED') {
          updateData.completedAt = new Date();
          // Increment worker's total jobs
          await User.findByIdAndUpdate(user._id, { $inc: { totalJobs: 1 } });
        }

        const booking = await Booking.findOneAndUpdate(
          { _id: bookingId, workerId: user._id },
          updateData,
          { new: true }
        ).populate('serviceId', 'name icon');

        if (!booking) {
          return socket.emit('error_event', { message: 'Booking not found' });
        }

        // Notify the user
        io.to(`user_${booking.userId}`).emit('status_update', {
          bookingId: booking._id,
          status: booking.status,
          service: booking.serviceId,
          completedAt: booking.completedAt,
        });

        // Echo back to worker
        socket.emit('status_updated', { bookingId, status });

        console.log(`📍 Booking ${bookingId} status → ${status}`);
      } catch (err) {
        console.error('update_status error:', err);
        socket.emit('error_event', { message: 'Failed to update status' });
      }
    });

    // ── CANCEL BOOKING ────────────────────────────────────────────
    socket.on('cancel_booking', async ({ bookingId, reason }) => {
      try {
        const cancelReason = reason || (user.role === 'user' ? 'Cancelled by customer' : 'Cancelled by worker');
        const booking = await bookingManager.cancelBooking(bookingId, cancelReason);

        if (!booking) {
          return socket.emit('error_event', { message: 'Booking not found' });
        }

        // Notify both parties
        io.to(`user_${booking.userId}`).emit('booking_cancelled', {
          bookingId: booking._id,
          reason: cancelReason,
          cancelledBy: user.role,
        });

        if (booking.workerId) {
          io.to(`worker_${booking.workerId._id || booking.workerId}`).emit('booking_cancelled', {
            bookingId: booking._id,
            reason: cancelReason,
            cancelledBy: user.role,
          });
        }

        console.log(`❌ Booking ${bookingId} cancelled by ${user.name}`);
      } catch (err) {
        console.error('cancel_booking error:', err);
        socket.emit('error_event', { message: 'Failed to cancel booking' });
      }
    });

    // ── WORKER: Toggle availability ───────────────────────────────
    socket.on('toggle_availability', async ({ isAvailable }) => {
      try {
        await User.findByIdAndUpdate(user._id, { isAvailable });
        socket.emit('availability_updated', { isAvailable });
        console.log(`👷 ${user.name} is now ${isAvailable ? 'ONLINE' : 'OFFLINE'}`);
      } catch (err) {
        socket.emit('error_event', { message: 'Failed to update availability' });
      }
    });

    // ── DISCONNECT ────────────────────────────────────────────────
    socket.on('disconnect', async () => {
      try {
        await User.findByIdAndUpdate(user._id, {
          socketId: null,
          ...(user.role === 'worker' ? { isAvailable: false } : {}),
        });
        console.log(`🔴 Disconnected: ${user.name}`);
      } catch (err) {
        console.error('disconnect error:', err);
      }
    });
  });
};

module.exports = socketHandler;
module.exports.getBookingManager = () => bookingManager;
