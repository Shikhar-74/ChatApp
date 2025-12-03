import { Router } from "express";
import { signup, login, getProfile } from "../controllers/auth.controllers";
import { authenticateUser } from "../middleware/auth.middleware";

const router = Router();

// ----------- AUTH ROUTES --------------
router.post("/signup", signup);
router.post("/login", login);

// Protected Route (token required)
router.get("/me", authenticateUser, getProfile);

export default router;
