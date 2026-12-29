import mongoose from "mongoose";

export const connectDB = async () => {
  try {
    await mongoose.connect(process.env.DB as string);
    console.log("Database connected successfully as db connection string is ", process.env.DB);
  } catch (err) {
    console.log(err);
  }
};
