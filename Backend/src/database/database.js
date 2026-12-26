import mongoose from "mongoose";
import { config } from "../config/config.js";

const connectDB = async () => {
  try {
    await mongoose.connect(config.MONGOOSE_URL);
    console.log("database connected");
  } catch (error) {
    console.error("Failed to connect to database:", error.message);
    throw error;
  }
};

export default connectDB;
