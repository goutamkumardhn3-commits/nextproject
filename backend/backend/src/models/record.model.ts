import mongoose, { Schema } from "mongoose";

const recordSchema = new Schema(
  {
    user: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    description: {
      type: String,
      default: "",
      trim: true,
      maxlength: 1000,
    },
    status: {
      type: String,
      enum: ["active", "in_progress", "completed"],
      default: "active",
      required: true,
    },
  },
  { timestamps: true }
);

const Record =
  mongoose.models.Record || mongoose.model("Record", recordSchema);

export default Record;
