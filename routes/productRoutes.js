import express from "express";
import multer from "multer";
import {
  addProduct,
  getAllProducts,
  getProductById,
  updateProduct,
  deleteProduct,
  getProductsByCategory,
} from "../controllers/productController.js";

const router = express.Router();

// ⚡ Multer setup
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, "uploads/products");
  },
  filename: function (req, file, cb) {
    cb(null, Date.now() + "-" + file.originalname);
  },
});
const upload = multer({ storage });

// ✅ Routes
router.post("/", upload.single("productImage"), addProduct); // Add
router.get("/", getAllProducts); // Get All
router.get("/:id", getProductById); // Get By ID
router.put("/:id", upload.single("productImage"), updateProduct); // Update
router.delete("/:id", deleteProduct); // Delete
router.get("/category/:category", getProductsByCategory);
export default router;
