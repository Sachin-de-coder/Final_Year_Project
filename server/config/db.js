const mongoose = require('mongoose');

const connectDB = async () => {
  try {
    if (!process.env.MONGO_URI || process.env.MONGO_URI.includes('<db_username>')) {
      console.warn(
        '⚠️  MONGO_URI is not configured with real credentials in /server/.env. Please update <db_username> and <db_password>.'
      );
    }
    const conn = await mongoose.connect(process.env.MONGO_URI, {
      dbName: 'smart_food_waste',
    });
    console.log(`✅ MongoDB Connected: ${conn.connection.host} (DB: ${conn.connection.name})`);
  } catch (error) {
    console.error(`❌ MongoDB Connection Error: ${error.message}`);
    process.exit(1);
  }
};

module.exports = connectDB;
