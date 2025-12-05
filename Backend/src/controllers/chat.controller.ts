import { Request, Response } from "express";
import { Message } from "../models/message";
import { User } from "../models/users";
import mongoose from "mongoose";

export const getChatList = async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user.id.toString();  // ensure string

    const chats = await Message.aggregate([
      {
        $match: {
          $or: [
            { senderId: userId.toString },
            { receiverId: userId.toString }
          ]
        }
      },

      { $sort: { createdAt: -1 } },

      {
        $group: {
          _id: {
            $cond: [
              { $eq: ["$senderId", { $literal: userId.toString }] },
              "$receiverId",
              "$senderId"
            ]
          },
          lastMessage: { $first: "$messageText" },
          lastMessageTime: { $first: "$createdAt" }
        }
      }
    ]);

    const chatList = await Promise.all(
      chats.map(async (chat) => {
        let friendObjectId;

        if (mongoose.Types.ObjectId.isValid(chat._id.toString())) {
          friendObjectId = new mongoose.Types.ObjectId(chat._id.toString());
        } else {
          friendObjectId = chat._id;
        }

        const friend = await User.findById(friendObjectId).select("name profilePic");

        return {
          friendId: chat._id,
          name: friend?.name || "Unknown",
          profilePic: friend?.profilePic || "",
          lastMessage: chat.lastMessage,
          lastMessageTime: chat.lastMessageTime
        };
      })
    );

    res.json({
      message: "Chat list fetched",
      chats: chatList
    });

  } catch (error) {
    console.log(error);
    res.status(500).json({ message: "Chat list error", error });
  }
};
