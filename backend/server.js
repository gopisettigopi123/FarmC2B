const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const jwt = require('jsonwebtoken');
const dotenv = require('dotenv');
const cors = require('cors');
const morgan = require('morgan');
const path = require('path');

dotenv.config();

const connectDB = require('./config/db');
const errorHandler = require('./middleware/errorHandler');
const User = require('./models/User');
const Message = require('./models/Message');
const mongoose = require('mongoose');

// Routes
const authRoutes = require('./routes/authRoutes');
const productRoutes = require('./routes/productRoutes');
const orderRoutes = require('./routes/orderRoutes');
const messageRoutes = require('./routes/messageRoutes');
const reviewRoutes = require('./routes/reviewRoutes');
const poolRoutes = require('./routes/poolRoutes');
const requirementRoutes = require('./routes/requirementRoutes');
const quotationRoutes = require('./routes/quotationRoutes');
const notificationRoutes = require('./routes/notificationRoutes');
const adminRoutes = require('./routes/adminRoutes');
const transportRoutes = require('./routes/transportRoutes');
const purchaseRequestRoutes = require('./routes/purchaseRequestRoutes');

// Connect to MongoDB
connectDB();

const app = express();
const server = http.createServer(app);

// Socket.io setup
const io = new Server(server, {
  cors: {
    origin: process.env.CLIENT_URL || 'http://localhost:5173',
    methods: ['GET', 'POST'],
  },
});
app.set('io', io);
global.__farmC2BIo = io;

const onlineUsers = new Map();

io.use(async (socket, next) => {
  let decoded;
  try {
    decoded = jwt.verify(socket.handshake.auth?.token, process.env.JWT_SECRET);
  } catch {
    return next(new Error('Unauthorized'));
  }

  try {
    const user = await User.findById(decoded.id).select('_id isActive');
    if (!user || !user.isActive) {
      return next(new Error('Unauthorized'));
    }
    socket.data.userId = user._id.toString();
    next();
  } catch (error) {
    next(error);
  }
});

io.on('connection', (socket) => {
  const userId = socket.data.userId;
  socket.join(userId);
  if (!onlineUsers.has(userId)) onlineUsers.set(userId, new Set());
  onlineUsers.get(userId).add(socket.id);
  io.emit('onlineUsers', [...onlineUsers.keys()]);

  socket.on('typing', (data = {}) => {
    if (!data || typeof data !== 'object') return;
    const { receiverId, isTyping } = data;
    if (typeof receiverId !== 'string' || !mongoose.isValidObjectId(receiverId)) return;
    const recipientId = new mongoose.Types.ObjectId(receiverId).toString();
    if (recipientId === userId) return;
    io.to(recipientId).emit('typing', { senderId: userId, isTyping: Boolean(isTyping) });
  });

  socket.on('joinShipment', async (shipmentId) => {
    if (!mongoose.isValidObjectId(shipmentId)) return;
    const Shipment = require('./models/Shipment');
    const shipment = await Shipment.findById(shipmentId).populate('orders', 'buyer farmer').populate('driver', 'user');
    if (!shipment) return;
    const allowed = shipment.orders.some((order) => [order.buyer, order.farmer].some((id) => id?.toString() === userId)) || shipment.driver?.user?.toString() === userId;
    if (allowed) socket.join(`shipment:${shipmentId}`);
  });

  socket.on('disconnect', () => {
    const sockets = onlineUsers.get(userId);
    if (sockets) {
      sockets.delete(socket.id);
      if (sockets.size === 0) onlineUsers.delete(userId);
      io.emit('onlineUsers', [...onlineUsers.keys()]);
    }
  });
});

// Middleware
app.use(cors({ origin: process.env.CLIENT_URL || 'http://localhost:5173', credentials: true }));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(morgan(process.env.NODE_ENV === 'development' ? 'dev' : 'combined'));

// Rate limiting by route group
// Serve uploaded files
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// API routes
app.use('/api/auth', authRoutes);
app.use('/api/products', productRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/messages', messageRoutes);
app.use('/api/reviews', reviewRoutes);
app.use('/api/pools', poolRoutes);
app.use('/api/requirements', requirementRoutes);
app.use('/api/quotations', quotationRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/transport', transportRoutes);
app.use('/api/purchase-requests', purchaseRequestRoutes);

// Health check
app.get('/api/health', (req, res) => {
  res.json({ success: true, message: 'FarmC2B API is running', timestamp: new Date().toISOString() });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({ success: false, message: `Route ${req.originalUrl} not found` });
});

// Global error handler
app.use(errorHandler);

const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
  console.log(`FarmC2B server running on http://localhost:${PORT}`);
  console.log(`📡 Socket.io ready`);
  console.log(`🌍 Environment: ${process.env.NODE_ENV}`);
});
