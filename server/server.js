require('dotenv').config();
const http = require('http');
const path = require('path');
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const { Server } = require('socket.io');

const connectDB = require('./config/db');
const { startExpiryCron } = require('./utils/expiryCron');
const Donation = require('./models/Donation');

const authRoutes = require('./routes/authRoutes');
const listingRoutes = require('./routes/listingRoutes');
const donationRoutes = require('./routes/donationRoutes');
const urgentNeedRoutes = require('./routes/urgentNeedRoutes');
const feedbackRoutes = require('./routes/feedbackRoutes');
const notificationRoutes = require('./routes/notificationRoutes');
const adminRoutes = require('./routes/adminRoutes');
const paymentRoutes = require('./routes/paymentRoutes');
const subscriptionRoutes = require('./routes/subscriptionRoutes');
const compostRoutes = require('./routes/compostRoutes');

const app = express();
app.set('trust proxy', 1);
const server = http.createServer(app);

const defaultOrigins = [
  'http://localhost:5173',
  'https://client-ycsd.vercel.app',
  'https://client-rho-peach-11.vercel.app',
];

const envOrigins = (process.env.CLIENT_URL || '')
  .split(',')
  .map((url) => url.trim().replace(/\/+$/, ''))
  .filter(Boolean);

const allowedOrigins = Array.from(new Set([...defaultOrigins, ...envOrigins]));

const corsOriginCheck = (origin, callback) => {
  if (!origin) return callback(null, true);
  const normalized = origin.replace(/\/+$/, '');
  if (allowedOrigins.includes(normalized) || allowedOrigins.includes('*')) {
    return callback(null, true);
  }
  return callback(null, false);
};

const io = new Server(server, {
  cors: {
    origin: corsOriginCheck,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
    credentials: true,
  },
});

app.set('io', io);

io.on('connection', (socket) => {
  socket.on('join_user_room', (userId) => {
    if (userId) {
      socket.join(`user_${userId}`);
    }
  });

  socket.on('join:donation', (donationId) => {
    if (donationId) {
      socket.join(donationId);
    }
  });

  socket.on('location:update', async ({ donationId, role, lat, lng, timestamp }) => {
    if (!donationId || lat === undefined || lng === undefined) return;
    const payload = {
      donationId,
      role: role || 'volunteer',
      lat: Number(lat),
      lng: Number(lng),
      timestamp: timestamp || new Date().toISOString(),
    };
    io.to(donationId).emit('location:updated', payload);

    if (role === 'volunteer') {
      try {
        await Donation.findByIdAndUpdate(donationId, {
          $set: {
            volunteerLiveLocation: {
              lat: payload.lat,
              lng: payload.lng,
              updatedAt: new Date(payload.timestamp),
            },
          },
        });
      } catch {
        // ignore transient DB write error during live tracking
      }
    }
  });
});

// Middleware
app.use(
  cors({
    origin: corsOriginCheck,
    credentials: true,
  })
);
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// Serve uploaded files statically
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Health check
app.get('/', (req, res) => {
  res.json({ status: 'ok', service: 'HarvestLink API', timestamp: new Date().toISOString() });
});

app.get('/api/health', (req, res) => {
  const dbReady = mongoose.connection.readyState === 1;
  res.status(dbReady ? 200 : 503).json({
    status: dbReady ? 'ok' : 'degraded',
    database: dbReady ? 'connected' : 'disconnected',
    timestamp: new Date().toISOString(),
  });
});

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/listings', listingRoutes);
app.use('/api/donations', donationRoutes);
app.use('/api/urgent-needs', urgentNeedRoutes);
app.use('/api/feedback', feedbackRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/subscriptions', subscriptionRoutes);
app.use('/api/compost', compostRoutes);

// Global error handler
app.use((err, req, res, next) => {
  console.error(`[ERROR] ${req.method} ${req.originalUrl}:`, err.message);
  console.error(err.stack);
  res.status(err.status || 500).json({
    message: err.message || 'Internal Server Error',
  });
});

process.on('unhandledRejection', (reason) => {
  console.error('🚨 Unhandled Promise Rejection:', reason);
});

process.on('uncaughtException', (err) => {
  console.error('🚨 Uncaught Exception:', err.message, '\n', err.stack);
});

const PORT = process.env.PORT || 5000;

if (!process.env.JWT_SECRET) {
  console.error('❌ FATAL: JWT_SECRET is not set in environment variables.');
  process.exit(1);
}

connectDB().then(() => {
  startExpiryCron(io);
  server.listen(PORT, () => {
    console.log(`🚀 Server running on http://localhost:${PORT}`);
  });
});
