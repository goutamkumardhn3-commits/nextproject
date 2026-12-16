import { isValidObjectId } from "mongoose";
import { Router } from "express";
import { z } from "zod";

import requireAuth from "../middleware/require-auth";
import Record from "../models/record.model";

const recordSchema = z.object({
  title: z.string().trim().min(1).max(120),
  description: z.string().trim().max(1000).default(""),
  status: z.enum(["active", "in_progress", "completed"]).default("active"),
});

const recordRouter = Router();

recordRouter.use(requireAuth);

recordRouter.get("/", async (_req, res) => {
  try {
    const records = await Record.find({ user: res.locals.userId })
      .sort({ updatedAt: -1 })
      .lean();

    res.status(200).json({ records });
  } catch (error) {
    console.error("Record list failed:", error);
    res.status(500).json({ message: "Unable to load your records." });
  }
});

recordRouter.post("/", async (req, res) => {
  const result = recordSchema.safeParse(req.body);
  if (!result.success) {
    res.status(400).json({ message: "Please provide a valid record." });
    return;
  }

  try {
    const record = await Record.create({
      ...result.data,
      user: res.locals.userId,
    });

    res.status(201).json({ record });
  } catch (error) {
    console.error("Record creation failed:", error);
    res.status(500).json({ message: "Unable to create the record." });
  }
});

recordRouter.put("/:id", async (req, res) => {
  if (!isValidObjectId(req.params.id)) {
    res.status(400).json({ message: "Invalid record ID." });
    return;
  }

  const result = recordSchema.safeParse(req.body);
  if (!result.success) {
    res.status(400).json({ message: "Please provide a valid record." });
    return;
  }

  try {
    const record = await Record.findOneAndUpdate(
      { _id: req.params.id, user: res.locals.userId },
      { $set: result.data },
      { new: true, runValidators: true }
    ).lean();

    if (!record) {
      res.status(404).json({ message: "Record not found." });
      return;
    }

    res.status(200).json({ record });
  } catch (error) {
    console.error("Record update failed:", error);
    res.status(500).json({ message: "Unable to update the record." });
  }
});

recordRouter.delete("/:id", async (req, res) => {
  if (!isValidObjectId(req.params.id)) {
    res.status(400).json({ message: "Invalid record ID." });
    return;
  }

  try {
    const record = await Record.findOneAndDelete({
      _id: req.params.id,
      user: res.locals.userId,
    });

    if (!record) {
      res.status(404).json({ message: "Record not found." });
      return;
    }

    res.status(200).json({ message: "Record deleted successfully." });
  } catch (error) {
    console.error("Record deletion failed:", error);
    res.status(500).json({ message: "Unable to delete the record." });
  }
});

export default recordRouter;
