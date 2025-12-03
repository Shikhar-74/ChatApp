import mongoose from "mongoose"
const message_schema = new mongoose.Schema({
    senderId: String,
    receiverId: String,
    message: String,
    type: { type: String, default: "text" },
    createdAt: { type: Date, default: Date.now }
})