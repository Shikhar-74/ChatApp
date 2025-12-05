import mongoose from "mongoose";

const messageSchema = new mongoose.Schema(
  {
    senderId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    receiverId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    messageText: { type: String },
    messageType: { type: String, default: "text" }, // text, image, video
    mediaUrl: { type: String },

    // NEW FIELDS
    status: {
      type: String,
      enum: ["sent", "delivered", "seen"],
      default: "sent",
    },
    seenAt: { type: Date },
  },
  { timestamps: true }
);

export const Message = mongoose.model("Message", messageSchema);
