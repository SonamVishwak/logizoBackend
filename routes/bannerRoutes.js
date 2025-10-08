import express from "express";
import multer from "multer";
import path from "path";
import {
  createBanner,
  getBanners,
  deleteBanner,
} from "../controllers/bannerController.js";

const router = express.Router();

// Multer storage config
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, "uploads/banners");
  },
  filename: function (req, file, cb) {
    const ext = path.extname(file.originalname);
    cb(null, Date.now() + ext);
  },
});

const upload = multer({ storage });

// Routes
router.post("/", upload.single("image"), createBanner);
router.get("/", getBanners);
router.delete("/:id", deleteBanner);

export default router;
