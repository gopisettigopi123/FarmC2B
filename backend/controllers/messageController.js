const Message = require('../models/Message');

// @desc    Get conversation between two users
// @route   GET /api/messages/:userId/:productId?
// @access  Private
exports.getConversation = async (req, res, next) => {
  try {
    const { userId, productId } = req.params;
    const myId = req.user._id.toString();

    // Use robust query to fetch two-way conversation
    const query = {
      $or: [
        { sender: myId, receiver: userId },
        { sender: userId, receiver: myId }
      ]
    };

    const messages = await Message.find(query)
      .populate('sender', 'name avatar role')
      .populate('receiver', 'name avatar role')
      .sort({ createdAt: 1 });

    // Mark messages as read
    const updateQuery = { receiver: myId, isRead: false, ...query };
    delete updateQuery.$or;
    updateQuery.sender = userId; // Specifically the ones sent by the other user
    await Message.updateMany(updateQuery, { isRead: true });

    res.json({ success: true, messages });
  } catch (error) {
    next(error);
  }
};

// @desc    Send a message
// @route   POST /api/messages
// @access  Private
exports.sendMessage = async (req, res, next) => {
  try {
    const { receiverId, content, messageType, productId } = req.body;
    const senderId = req.user._id.toString();

    if (messageType && messageType !== 'text') {
      return res.status(400).json({ success: false, message: 'Use the quotations API to negotiate prices' });
    }
    if (typeof content !== 'string' || !content.trim()) {
      return res.status(400).json({ success: false, message: 'Message content is required' });
    }
    
    if (senderId === receiverId) {
      return res.status(400).json({ success: false, message: 'You cannot send a message to yourself.' });
    }

    const usersStr = [senderId, receiverId].sort().join('_');
    const convoId = usersStr;

    const message = await Message.create({
      sender: senderId,
      receiver: receiverId,
      conversationId: convoId,
      content: content.trim(),
      messageType: 'text',
      product: productId || undefined,
    });

    await message.populate('sender', 'name avatar role');
    await message.populate('receiver', 'name avatar role');

    req.app.get('io')
      .to(message.receiver._id.toString())
      .to(message.sender._id.toString())
      .emit('receiveMessage', message);
    res.status(201).json({ success: true, message });
  } catch (error) {
    next(error);
  }
};

// @desc    Send a voice message
// @route   POST /api/messages/voice
// @access  Private
exports.sendVoiceMessage = async (req, res, next) => {
  try {
    const { receiverId, productId } = req.body;
    const senderId = req.user._id.toString();

    if (senderId === receiverId) {
      return res.status(400).json({ success: false, message: 'You cannot send a voice message to yourself.' });
    }
    
    const usersStr = [senderId, receiverId].sort().join('_');
    const convoId = usersStr;

    if (!req.file) {
      return res.status(400).json({ success: false, message: 'No voice file provided' });
    }

    const voiceUrl = `/uploads/${req.file.filename}`;

    const message = await Message.create({
      sender: senderId,
      receiver: receiverId,
      conversationId: convoId,
      content: voiceUrl,
      messageType: 'voice',
      product: productId || undefined,
    });

    await message.populate('sender', 'name avatar role');
    await message.populate('receiver', 'name avatar role');

    req.app.get('io')
      .to(message.receiver._id.toString())
      .to(message.sender._id.toString())
      .emit('receiveMessage', message);
    res.status(201).json({ success: true, message });
  } catch (error) {
    next(error);
  }
};

// @desc    Get all conversations for a user
// @route   GET /api/messages/conversations
// @access  Private
exports.getConversations = async (req, res, next) => {
  try {
    const myId = req.user._id.toString();

    // Get latest message per conversation natively grouped by User pairs (squashes legacy product splits)
    const conversations = await Message.aggregate([
      { $match: { $or: [{ sender: req.user._id }, { receiver: req.user._id }] } },
      { $sort: { createdAt: -1 } },
      {
        $group: {
          _id: {
            $cond: [
              { $gt: ['$sender', '$receiver'] },
              { $concat: [{ $toString: '$sender' }, '_', { $toString: '$receiver' }] },
              { $concat: [{ $toString: '$receiver' }, '_', { $toString: '$sender' }] }
            ]
          },
          lastMessage: { $first: '$$ROOT' },
          unreadCount: {
            $sum: {
              $cond: [{ $and: [{ $eq: ['$isRead', false] }, { $eq: ['$receiver', req.user._id] }] }, 1, 0],
            },
          },
        },
      },
      { $sort: { 'lastMessage.createdAt': -1 } },
    ]);

    // Collect last messages to populate securely off aggregation
    const User = require('../models/User');
    const Product = require('../models/Product');
    const lastMessages = conversations.map(c => c.lastMessage);
    
    await User.populate(lastMessages, [
      { path: 'sender', select: 'name avatar role' },
      { path: 'receiver', select: 'name avatar role' }
    ]);
    
    await Product.populate(lastMessages, [
      { path: 'product', select: 'name images category' }
    ]);

    res.json({ success: true, conversations: conversations });
  } catch (error) {
    next(error);
  }
};

// @desc    Respond to offer
// @route   PUT /api/messages/:id/offer
// @access  Private
exports.respondToOffer = async (req, res, next) => {
  res.status(410).json({
    success: false,
    message: 'Legacy message offers are disabled. Use the quotations endpoint for price negotiation.',
  });
};
