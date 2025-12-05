import { Request, Response } from "express";

export const uploadMedia = (req: Request, res: Response) => {
  if (!req.file) {
    return res.status(400).json({ message: "No file uploaded" });
  }

  const fileUrl = `${req.protocol}://${req.get("host")}/uploads/${req.file.filename}`;

  return res.status(201).json({
    message: "File uploaded successfully",
    url: fileUrl,
  });
};
