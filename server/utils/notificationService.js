const Notification = require('../models/Notification');

const createNotification = async ({ io, recipientId, type, message, relatedEntityId = null }) => {
  try {
    const notification = await Notification.create({
      recipientId,
      type,
      message,
      relatedEntityId,
    });

    if (io) {
      io.to(`user_${recipientId}`).emit('notification', notification);
    }

    return notification;
  } catch (error) {
    console.error('Error creating notification:', error.message);
    return null;
  }
};

const notifyMultipleUsers = async ({ io, recipientIds, type, message, relatedEntityId = null }) => {
  if (!recipientIds || recipientIds.length === 0) return [];
  const docs = recipientIds.map((id) => ({
    recipientId: id,
    type,
    message,
    relatedEntityId,
  }));

  try {
    const created = await Notification.insertMany(docs);
    if (io) {
      created.forEach((notif) => {
        io.to(`user_${notif.recipientId}`).emit('notification', notif);
      });
    }
    return created;
  } catch (error) {
    console.error('Error creating bulk notifications:', error.message);
    return [];
  }
};

module.exports = { createNotification, notifyMultipleUsers };
