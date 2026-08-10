const User = require('../models/User');
const Booking = require('../models/Booking');

// GET /api/workers  — list available workers
const getWorkers = async (req, res, next) => {
  try {
    const { category } = req.query;
    const query = { role: 'worker', isAvailable: true };
    if (category) query.serviceCategory = category;

    const workers = await User.find(query)
      .select('-password -socketId')
      .sort({ rating: -1 });

    res.json({ success: true, workers });
  } catch (err) {
    next(err);
  }
};

// GET /api/workers/:id
const getWorkerById = async (req, res, next) => {
  try {
    const worker = await User.findOne({ _id: req.params.id, role: 'worker' }).select(
      '-password -socketId'
    );
    if (!worker) {
      return res.status(404).json({ success: false, message: 'Worker not found' });
    }
    res.json({ success: true, worker });
  } catch (err) {
    next(err);
  }
};

// GET /api/workers/dashboard  — worker's current active job
const getWorkerDashboard = async (req, res, next) => {
  try {
    const activeJob = await Booking.findOne({
      workerId: req.user._id,
      status: { $in: ['ASSIGNED', 'ON_THE_WAY', 'ARRIVED', 'IN_PROGRESS'] },
    })
      .populate('serviceId', 'name category icon estimatedDuration')
      .populate('userId', 'name phone email')
      .sort({ createdAt: -1 });

    const recentJobs = await Booking.find({
      workerId: req.user._id,
      status: { $in: ['COMPLETED', 'CANCELLED'] },
    })
      .populate('serviceId', 'name category icon')
      .populate('userId', 'name')
      .sort({ updatedAt: -1 })
      .limit(10);

    const stats = {
      totalJobs: req.user.totalJobs,
      rating: req.user.rating,
      isAvailable: req.user.isAvailable,
    };

    res.json({ success: true, activeJob, recentJobs, stats });
  } catch (err) {
    next(err);
  }
};

// PUT /api/workers/availability
const toggleAvailability = async (req, res, next) => {
  try {
    const { isAvailable } = req.body;
    const worker = await User.findByIdAndUpdate(
      req.user._id,
      { isAvailable },
      { new: true }
    ).select('-password -socketId');

    res.json({ success: true, isAvailable: worker.isAvailable, message: `You are now ${isAvailable ? 'Online' : 'Offline'}` });
  } catch (err) {
    next(err);
  }
};

module.exports = { getWorkers, getWorkerById, getWorkerDashboard, toggleAvailability };
