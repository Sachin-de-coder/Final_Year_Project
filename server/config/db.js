const mongoose = require('mongoose');

const connectDB = async () => {
  if (!process.env.MONGO_URI || process.env.MONGO_URI.includes('<db_username>')) {
    console.error('❌ MONGO_URI is missing or contains placeholder credentials.');
    process.exit(1);
  }

  mongoose.connection.on('error', (err) => {
    console.error('❌ MongoDB runtime connection error:', err.message);
  });

  mongoose.connection.on('disconnected', () => {
    console.warn('⚠️  MongoDB disconnected. Attempting automatic reconnect...');
  });

  try {
    const conn = await mongoose.connect(process.env.MONGO_URI, {
      dbName: 'smart_food_waste',
      maxPoolSize: 10,
      serverSelectionTimeoutMS: 10000,
      socketTimeoutMS: 45000,
      connectTimeoutMS: 10000,
    });
    console.log(`✅ MongoDB Connected: ${conn.connection.host} (DB: ${conn.connection.name})`);
  } catch (error) {
    console.error('❌ MongoDB Initial Connection Error:', error.message);
    console.error(error.stack);
    process.exit(1);
  }
};

module.exports = connectDB;
