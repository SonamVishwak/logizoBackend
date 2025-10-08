import express from "express";
import multer from "multer";
import { createAd, getAds, deleteAd } from "../controllers/adsController.js";

const router = express.Router();

// Multer setup
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, "uploads/ads/"),
  filename: (req, file, cb) => cb(null, Date.now() + "-" + file.originalname),
});
const upload = multer({ storage });

// Routes
router.post("/", upload.single("image"), createAd);
router.get("/", getAds);
router.delete("/:id", deleteAd);

export default router;
