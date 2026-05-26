import mongoose from "mongoose";

const PRIORITIES = ["low", "medium", "high", "urgent"];
const STATUSES = ["open", "in_progress", "resolved", "closed"];

const ticketSchema = new mongoose.Schema(
  {
    subject: {
      type: String,
      required: [true, "Subject is required"],
      trim: true,
    },
    description: {
      type: String,
      required: [true, "Description is required"],
      trim: true,
    },
    customerEmail: {
      type: String,
      required: [true, "Customer email is required"],
      trim: true,
      lowercase: true,
      match: [/^\S+@\S+\.\S+$/, "Customer email must be a valid email address"],
    },
    priority: {
      type: String,
      enum: {
        values: PRIORITIES,
        message: "Priority must be one of: low, medium, high, urgent",
      },
      required: [true, "Priority is required"],
    },
    status: {
      type: String,
      enum: {
        values: STATUSES,
        message: "Status must be one of: open, in_progress, resolved, closed",
      },
      default: "open",
    },
    resolvedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: true },
    versionKey: false,
  }
);

export { PRIORITIES, STATUSES };
export default mongoose.model("Ticket", ticketSchema);
