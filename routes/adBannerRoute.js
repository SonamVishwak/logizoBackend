import express from "express";
import {
  addAdBanner,
  getAdBanners,
  deleteAdBanner,
} from "../controllers/adBannerController.js";
import uploadAdImage from "../middleware/uploadAdImage.js";

const router = express.Router();

// ✅ Add new banner (image + link)
router.post("/", uploadAdImage.single("image"), addAdBanner);

// ✅ Get all banners
router.get("/", getAdBanners);

// ✅ Delete banner
router.delete("/:id", deleteAdBanner);

export default router;
