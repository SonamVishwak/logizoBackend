import mongoose from "mongoose";

const notificationSchema = new mongoose.Schema(
  {
    title: { type: String, required: true },
    message: { type: String, required: true },
    link: { type: String }, // optional redirect link
    image: { type: String }, // optional notification image
    read: { type: Boolean, default: false },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User" }, // optional if you want per-user notifications
  },
  { timestamps: true }
);

export default mongoose.model("Notification", notificationSchema);
