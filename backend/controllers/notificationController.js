const Notification = require('../models/Notification');

exports.list = async (req, res, next) => {
  try {
    const page = Math.max(Number(req.query.page) || 1, 1);
    const limit = Math.min(Math.max(Number(req.query.limit) || 20, 1), 50);
    const [notifications, unreadCount] = await Promise.all([
      Notification.find({ recipient: req.user._id }).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
      Notification.countDocuments({ recipient: req.user._id, readAt: null }),
    ]);
    res.json({ success: true, notifications, unreadCount, page });
  } catch (error) { next(error); }
};

exports.markRead = async (req, res, next) => {
  try {
    const filter = req.params.id === 'all'
      ? { recipient: req.user._id, readAt: null }
      : { _id: req.params.id, recipient: req.user._id };
    await Notification.updateMany(filter, { $set: { readAt: new Date() } });
    res.json({ success: true });
  } catch (error) { next(error); }
};
