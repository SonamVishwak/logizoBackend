import express from "express";
import {
  createNotification,
  getAllNotifications,
  getUserNotifications,
  markAsRead,
  deleteNotification,
  updateNotification,
} from "../controllers/notificationController.js";

const router = express.Router();

// Create notification
router.post("/", createNotification);

// Get all notifications
router.get("/", getAllNotifications);

// Get notifications for specific user
router.get("/user/:userId", getUserNotifications);

// Mark as read
router.put("/:id/read", markAsRead);

// Delete notification
router.delete("/:id", deleteNotification);
router.put("/:id", updateNotification);
export default router;
