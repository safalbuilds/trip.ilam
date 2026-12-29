import mongoose from "mongoose";

export const connectDB = async () => {
  try {
    await mongoose.connect(process.env.DB as string);
    console.log("Database connected successfully");
  } catch (err) {
    console.log("Couldn't connect to Database as ", err);
  }
};
