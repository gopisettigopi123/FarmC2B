const Notification = require('../models/Notification');

exports.createNotification = async ({ recipient, actor, type, title, body, link, metadata }) => {
  if (!recipient) return null;
  const notification = await Notification.create({ recipient, actor, type, title, body, link, metadata });
  const io = global.__farmC2BIo;
  if (io) io.to(recipient.toString()).emit('notification', notification);
  return notification;
};
