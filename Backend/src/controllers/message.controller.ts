import { Request, Response } from "express";
import { Message } from "../models/message";
import { User } from "../models/users";
import { io } from "../server";   // adjust path if needed


// ------------------ SEND MESSAGE ------------------
export const sendMessage = async (req: Request, res: Response) => {
  try {
    const senderId = (req as any).user.id;   // logged-in user
    const { receiverId, messageText, messageType, mediaUrl } = req.body;

    if (!receiverId) {
      return res.status(400).json({ message: "ReceiverId required" });
    }

    if (!messageText && !mediaUrl) {
      return res.status(400).json({ message: "Message or Media required" });
    }

    // Create new message
    const newMessage = await Message.create({
      senderId,
      receiverId,
      messageText: messageText || "",
      messageType: messageType || "text",
      mediaUrl: mediaUrl || "",
    });
    io.to(receiverId).emit("receive_message", newMessage);
    res.status(201).json({
      message: "Message sent",
      data: newMessage,
    });
  } catch (error) {
    res.status(500).json({ message: "Send message error", error });
  }
};

// ------------------ GET CHAT HISTORY ------------------
export const getMessages = async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user.id;      // logged-in user
    const friendId = req.params.friendId;

    if (!friendId) {
      return res.status(400).json({ message: "FriendId required" });
    }

    // Find messages between two users (both directions)
    const messages = await Message.find({
      $or: [
        { senderId: userId, receiverId: friendId },
        { senderId: friendId, receiverId: userId },
      ],
    }).sort({ createdAt: 1 }); // sort oldest → newest

    res.json({
      message: "Messages fetched",
      data: messages,
    });
  } catch (error) {
    res.status(500).json({ message: "Fetch messages error", error });
  }
};
