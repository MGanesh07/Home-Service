const Booking = require('../models/Booking');
const User = require('../models/User');

const TIMEOUT_MS = 30000; // 30 seconds
const MAX_RETRIES = 2;
const WORKERS_PER_BATCH = 5;

class BookingManager {
  constructor(io) {
    this.io = io;
    // Map: bookingId -> { timer, retryCount, notifiedWorkers: Set }
    this.pendingRequests = new Map();
  }

  // === START A NEW SEARCH ===
  async startSearch(bookingId) {
    this.pendingRequests.set(bookingId.toString(), {
      retryCount: 0,
      notifiedWorkers: new Set(),
      timer: null,
    });
    await this._dispatchToWorkers(bookingId.toString());
  }

  // === FIND AND DISPATCH TO NEXT BATCH OF WORKERS ===
  async _dispatchToWorkers(bookingId) {
    const pending = this.pendingRequests.get(bookingId);
    if (!pending) return;

    const booking = await Booking.findById(bookingId).populate('serviceId');
    if (!booking || booking.status !== 'SEARCHING') {
      this._cleanup(bookingId);
      return;
    }

    // Find available workers not yet notified
    const excludeIds = [...pending.notifiedWorkers];
    const workers = await User.find({
      role: 'worker',
      isAvailable: true,
      socketId: { $ne: null },
      _id: { $nin: excludeIds },
      serviceCategory: booking.serviceId.category,
    })
      .sort({ rating: -1, totalJobs: -1 })
      .limit(WORKERS_PER_BATCH);

    // If no workers found with category match, try any available worker
    let finalWorkers = workers;
    if (workers.length === 0) {
      finalWorkers = await User.find({
        role: 'worker',
        isAvailable: true,
        socketId: { $ne: null },
        _id: { $nin: excludeIds },
      })
        .sort({ rating: -1 })
        .limit(WORKERS_PER_BATCH);
    }

    if (finalWorkers.length === 0) {
      if (pending.retryCount >= MAX_RETRIES) {
        await this._noWorkersFound(bookingId, booking);
      } else {
        // Wait and retry
        pending.retryCount++;
        pending.timer = setTimeout(() => this._onTimeout(bookingId), TIMEOUT_MS);
      }
      return;
    }

    // Track notified workers
    finalWorkers.forEach((w) => pending.notifiedWorkers.add(w._id.toString()));

    // Emit to each worker
    const requestPayload = {
      bookingId: booking._id,
      service: booking.serviceId,
      address: booking.address,
      price: booking.price,
      notes: booking.notes,
      scheduledTime: booking.scheduledTime,
    };

    finalWorkers.forEach((worker) => {
      if (worker.socketId) {
        this.io.to(worker.socketId).emit('receive_request', requestPayload);
      }
    });

    // Start 30-second timer
    if (pending.timer) clearTimeout(pending.timer);
    pending.timer = setTimeout(() => this._onTimeout(bookingId), TIMEOUT_MS);
  }

  // === TIMEOUT HANDLER ===
  async _onTimeout(bookingId) {
    const pending = this.pendingRequests.get(bookingId);
    if (!pending) return;

    // Check if booking still searching
    const booking = await Booking.findById(bookingId);
    if (!booking || booking.status !== 'SEARCHING') {
      this._cleanup(bookingId);
      return;
    }

    if (pending.retryCount >= MAX_RETRIES) {
      await this._noWorkersFound(bookingId, booking);
    } else {
      pending.retryCount++;
      await this._dispatchToWorkers(bookingId);
    }
  }

  // === WORKER ACCEPTS REQUEST ===
  async acceptRequest(bookingId, workerId) {
    const pending = this.pendingRequests.get(bookingId.toString());

    // Atomic update — only succeeds if booking is still SEARCHING
    const estimatedArrival = `${Math.floor(Math.random() * 10) + 5}-${Math.floor(Math.random() * 10) + 15} mins`;

    const updated = await Booking.findOneAndUpdate(
      { _id: bookingId, status: 'SEARCHING' },
      {
        status: 'ASSIGNED',
        workerId,
        estimatedArrival,
      },
      { new: true }
    )
      .populate('serviceId', 'name category icon estimatedDuration')
      .populate('workerId', 'name phone rating totalJobs hourlyRate serviceCategory experience bio')
      .populate('userId', 'name email phone');

    if (!updated) {
      return { success: false, message: 'Request already taken by another worker' };
    }

    // Cancel the pending timer
    this._cleanup(bookingId.toString());

    // Notify other workers who received this request
    if (pending) {
      pending.notifiedWorkers.forEach((wId) => {
        if (wId !== workerId.toString()) {
          // Emit to worker's room
          this.io.to(`worker_${wId}`).emit('request_taken', {
            bookingId,
            message: 'This request was accepted by another professional.',
          });
        }
      });
    }

    return { success: true, booking: updated };
  }

  // === NO WORKERS AVAILABLE ===
  async _noWorkersFound(bookingId, booking) {
    await Booking.findByIdAndUpdate(bookingId, {
      status: 'CANCELLED',
      cancelReason: 'No available professionals found. Please try again.',
    });

    this.io.to(`user_${booking.userId}`).emit('no_workers_available', {
      bookingId,
      message: 'No professionals available right now. Please try again later.',
    });

    this._cleanup(bookingId);
  }

  // === CLEANUP ===
  _cleanup(bookingId) {
    const pending = this.pendingRequests.get(bookingId);
    if (pending && pending.timer) {
      clearTimeout(pending.timer);
    }
    this.pendingRequests.delete(bookingId);
  }

  // === CANCEL BOOKING ===
  async cancelBooking(bookingId, reason = 'Cancelled by user') {
    this._cleanup(bookingId.toString());
    const booking = await Booking.findByIdAndUpdate(
      bookingId,
      { status: 'CANCELLED', cancelReason: reason },
      { new: true }
    ).populate('workerId', 'name');

    return booking;
  }
}

module.exports = BookingManager;
