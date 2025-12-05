import { Router } from "express";
import { sendMessage, getMessages } from "../controllers/message.controller";
import { authenticateUser } from "../middleware/auth.middleware";

const router = Router();

router.post("/send", authenticateUser, sendMessage);
router.get("/:friendId", authenticateUser, getMessages);

export default router;
