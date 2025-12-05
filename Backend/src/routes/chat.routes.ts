import { Router } from "express";
import { authenticateUser } from "../middleware/auth.middleware";
import { getChatList } from "../controllers/chat.controller";

const router = Router();

router.get("/", authenticateUser, getChatList);

export default router;
