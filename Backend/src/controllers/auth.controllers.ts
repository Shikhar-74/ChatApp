import { Request, Response } from "express";
import {User} from "../models/users";
import bcrypt from "bcryptjs";
import { generateToken } from "../utils/generateToken";

// ---------------- SIGNUP ----------------
export const signup = async (req: Request, res: Response) => {
  try {
    const { name, email, password } = req.body;

    // check required fields
    if (!name || !email || !password) {
      return res.status(400).json({ message: "All fields are required" });
    }

    // check if user already exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res
        .status(400)
        .json({ message: "User already registered with this email" });
    }

    // hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // create user
    const newUser = await User.create({
      name,
      email,
      password: hashedPassword,
    });

    // token
    const token = generateToken(newUser._id.toString());

    res.status(201).json({
      message: "Signup successful",
      token,
      user: {
        id: newUser._id,
        name: newUser.name,
        email: newUser.email,
        profileImage: newUser.profilePic
      }
    });
  } catch (error) {
    res.status(500).json({ message: "Signup error", error });
  }
};

// ---------------- LOGIN ----------------
export const login = async (req: Request, res: Response) => {
  try {
    const { email, password } = req.body;

    // 1. Check required fields
    if (!email || !password) {
      return res.status(400).json({ message: "Email & Password required" });
    }

    // 2. Find user
    const user = await User.findOne({ email });
    if (!user) {
      return res.status(400).json({ message: "User not found" });
    }

    // 3. Compare password (THIS IS WHERE YOU ADD IT)
    const isMatch = await bcrypt.compare(password, user.password!);
    // -----------------------------------------------↑↑ THIS LINE HERE

    if (!isMatch) {
      return res.status(400).json({ message: "Invalid password" });
    }

    // 4. Generate token
    const token = generateToken(user._id.toString());

    res.json({
      message: "Login successful",
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        profileImage: user.profilePic
      }
    });
  } catch (error) {
    res.status(500).json({ message: "Login error", error });
  }
};


export const getProfile = async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user.id;

    const user = await User.findById(userId).select("-password");

    res.json({ user });
  } catch (error) {
    res.status(500).json({ message: "Error fetching profile", error });
  }
};