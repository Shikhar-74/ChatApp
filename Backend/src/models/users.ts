import mongoose from "mongoose";

const userschema = new mongoose.Schema({
  name: String,
  email: String,
  password: String,
  profilePic: String,

  isOnline: { type: Boolean, default: false },   // NEW
  lastSeen: Date,                                // already there
  createdAt: { type: Date, default: Date.now },
});

export const User = mongoose.model("User", userschema);
