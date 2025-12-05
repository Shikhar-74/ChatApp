import express from "express";
import dotenv from "dotenv";
import cors from "cors";
import http from "http";
import path from "path";
import { Server } from "socket.io";

import { connect_db } from "./config/database";
import authRoutes from "./routes/auth.routes";
import messageRoutes from "./routes/message.routes";
import chatRoutes from "./routes/chat.routes";
import mediaRoutes from "./routes/media.routes";
import { Message } from "./models/message";
import { User } from "./models/users";
import { Call } from "./models/call";

dotenv.config();

const app = express();

// ---------- MIDDLEWARE ----------
app.use(cors());
app.use(express.json());

app.use("/uploads", express.static(path.join(__dirname, "..", "uploads")));

// ---------- DATABASE ----------
connect_db();

// ---------- ROUTES ----------
app.use("/auth", authRoutes);
app.use("/messages", messageRoutes);
app.use("/chat-list", chatRoutes);
app.use("/media", mediaRoutes);

// ---------- TEST ROUTE ----------
app.get("/", (req, res) => {
  res.send("Chat Backend Running 🚀");
});

// ---------- HTTP + SOCKET SERVER ----------
const PORT = process.env.PORT || 4000;

// Create HTTP server
const server = http.createServer(app);

// Create Socket.IO server
export const io = new Server(server, {
  cors: {
    origin: "*",
  },
});

// 🔥 ONLINE USERS MAP (GLOBAL - OUTSIDE CONNECTION)
let onlineUsers = new Map(); // userId → socketId

// ---------- SOCKET CONNECTION ----------
io.on("connection", (socket) => {
  console.log("🔌 User connected:", socket.id);

  // ------------------ JOIN ROOM (For messaging) ------------------
  socket.on("join", (userId) => {
    socket.join(userId);
    console.log("User joined room:", userId);
  });

  // ------------------ TYPING INDICATOR ------------------
  socket.on("typing", ({ senderId, receiverId }) => {
    io.to(receiverId).emit("typing", senderId);
  });

  socket.on("stop_typing", ({ senderId, receiverId }) => {
    io.to(receiverId).emit("stop_typing", senderId);
  });

  // ------------------ MESSAGE STATUS: DELIVERED ------------------
  socket.on("message_delivered", async ({ messageId, senderId }) => {
    try {
      await Message.findByIdAndUpdate(messageId, { status: "delivered" });
      io.to(senderId).emit("message_status_updated", {
        messageId,
        status: "delivered",
      });
    } catch (error) {
      console.error("message_delivered error:", error);
    }
  });

  // ------------------ MESSAGE STATUS: SEEN ------------------
  socket.on("message_seen", async ({ messageId, senderId }) => {
    try {
      await Message.findByIdAndUpdate(messageId, {
        status: "seen",
        seenAt: new Date(),
      });
      io.to(senderId).emit("message_status_updated", {
        messageId,
        status: "seen",
      });
    } catch (error) {
      console.error("message_seen error:", error);
    }
  });

  // ------------------ WEBRTC: OFFER ------------------
  socket.on("webrtc_offer", ({ senderId, receiverId, sdp }) => {
    console.log("📡 WebRTC offer from", senderId, "to", receiverId);
    io.to(receiverId).emit("webrtc_offer", {
      senderId,
      receiverId,
      sdp,
    });
  });

  // ------------------ WEBRTC: ANSWER ------------------
  socket.on("webrtc_answer", ({ senderId, receiverId, sdp }) => {
    console.log("📡 WebRTC answer from", senderId, "to", receiverId);
    io.to(receiverId).emit("webrtc_answer", {
      senderId,
      receiverId,
      sdp,
    });
  });

  // ------------------ WEBRTC: ICE CANDIDATE ------------------
  socket.on("webrtc_ice_candidate", ({ senderId, receiverId, candidate }) => {
    io.to(receiverId).emit("webrtc_ice_candidate", {
      senderId,
      receiverId,
      candidate,
    });
  });

  // ------------------ ONLINE / OFFLINE STATUS ------------------
  socket.on("online", async (userId) => {
    try {
      onlineUsers.set(userId, socket.id);
      console.log("🟢 User online:", userId);

      await User.findByIdAndUpdate(userId, { isOnline: true });

      io.emit("online_users", Array.from(onlineUsers.keys()));
    } catch (error) {
      console.error("online event error:", error);
    }
  });

  // ------------------ VIDEO CALL: START CALL ------------------
  socket.on("start_call", async ({ callerId, receiverId }) => {
    try {
      console.log("📞 Call started:", callerId, "->", receiverId);

      let callId = null;
      try {
        const call = await Call.create({
          callerId,
          receiverId,
          status: "ringing",
        });
        callId = call._id.toString();
      } catch (err) {
        console.error("Call DB create error:", err);
      }

      io.to(receiverId).emit("incoming_call", {
        callerId,
        receiverId,
        callId,
      });
    } catch (error) {
      console.error("start_call error:", error);
    }
  });

  // ------------------ VIDEO CALL: ACCEPT CALL ------------------
  socket.on("accept_call", async ({ callerId, receiverId, callId }) => {
    try {
      console.log("✅ Call accepted by:", receiverId);

      if (callId) {
        await Call.findByIdAndUpdate(callId, {
          status: "accepted",
          startedAt: new Date(),
        }).catch(() => {});
      }

      io.to(callerId).emit("call_accepted", {
        callerId,
        receiverId,
        callId,
      });
    } catch (error) {
      console.error("accept_call error:", error);
    }
  });

  // ------------------ VIDEO CALL: REJECT CALL ------------------
  socket.on("reject_call", async ({ callerId, receiverId, callId, reason }) => {
    try {
      console.log("❌ Call rejected by:", receiverId);

      if (callId) {
        await Call.findByIdAndUpdate(callId, {
          status: "rejected",
          endedAt: new Date(),
        }).catch(() => {});
      }

      io.to(callerId).emit("call_rejected", {
        callerId,
        receiverId,
        reason: reason || "User rejected the call",
        callId,
      });
    } catch (error) {
      console.error("reject_call error:", error);
    }
  });

  // ------------------ VIDEO CALL: END CALL ------------------
  socket.on("end_call", async ({ callerId, receiverId, callId }) => {
    try {
      console.log("📴 Call ended");

      if (callId) {
        await Call.findByIdAndUpdate(callId, {
          status: "ended",
          endedAt: new Date(),
        }).catch(() => {});
      }

      io.to(callerId).emit("call_ended", { callerId, receiverId, callId });
      io.to(receiverId).emit("call_ended", { callerId, receiverId, callId });
    } catch (error) {
      console.error("end_call error:", error);
    }
  });

  // ------------------ DISCONNECT ------------------
  socket.on("disconnect", async () => {
    let disconnectedUserId = null;

    for (const [userId, socketId] of onlineUsers.entries()) {
      if (socketId === socket.id) {
        onlineUsers.delete(userId);
        disconnectedUserId = userId;
        break;
      }
    }

    if (disconnectedUserId) {
      try {
        await User.findByIdAndUpdate(disconnectedUserId, {
          isOnline: false,
          lastSeen: new Date(),
        });

        console.log("🔴 User offline:", disconnectedUserId);
      } catch (error) {
        console.error("disconnect update error:", error);
      }
    }

    io.emit("online_users", Array.from(onlineUsers.keys()));
    console.log("❌ User disconnected:", socket.id);
  });
});

// ---------- START SERVER ----------
server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
