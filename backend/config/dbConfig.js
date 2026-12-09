const mongoose = require("mongoose");
const { ensureSingleAdmin } = require("./seedAdmin");

const connectDB = async () => {
  const mongoUri = process.env.MONGO_URI || process.env.MONGODB_URI;

  if (!mongoUri) {
    console.error("MongoDB not connected: MONGO_URI is missing in backend/.env");
    return;
  }

  if (mongoUri.includes("<db_password>")) {
    console.error(
      "MongoDB not connected: replace <db_password> in backend/.env with your MongoDB Atlas password."
    );
    return;
  }

  try {
    const conn = await mongoose.connect(mongoUri, {
      dbName: "pulseworksDB",
      serverSelectionTimeoutMS: 10000,
    });
    console.log(`MongoDB connected: ${conn.connection.db.databaseName}`);
    await ensureSingleAdmin();
  } catch (error) {
    console.error("Error connecting to MongoDB:", error.message);
  }
};

module.exports = connectDB;
