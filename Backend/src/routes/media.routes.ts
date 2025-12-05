import { Router } from "express";
import { authenticateUser } from "../middleware/auth.middleware";
import { upload } from "../middleware/upload.middleware";
import { uploadMedia } from "../controllers/media.controller";

const router = Router();

// "file" field name use karna hoga frontend se
router.post("/upload", authenticateUser, upload.single("file"), uploadMedia);

export default router;
