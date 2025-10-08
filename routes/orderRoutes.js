import express from "express";
import {
  createOrder,
  verifyPayment,
  getOrdersByUser,
  getOrdersByStatus,
  updateOrderStatus,
} from "../controllers/orderController.js";

const router = express.Router();

// Routes
router.post("/create-order", createOrder);
router.post("/verify-payment", verifyPayment);
router.get("/:userId", getOrdersByUser);
router.get("/status/:status", getOrdersByStatus);
router.put("/:id/status", updateOrderStatus);
export default router;
