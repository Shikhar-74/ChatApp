import express from "express";
import dotenv from "dotenv";
import cors from "cors";
import { connect_db } from "./config/database";
import authRoutes from "./routes/auth.routes";

dotenv.config();

const app = express();

// ---------- MIDDLEWARE ----------
app.use(cors());
app.use(express.json());

// ---------- DATABASE ----------
connect_db();

// ---------- ROUTES ----------
app.use("/auth", authRoutes);

// ---------- TEST ROUTE ----------
app.get("/", (req, res) => {
  res.send("Chat Backend Running ");
});

// ---------- SERVER ----------
const PORT = process.env.PORT || 4000;

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
