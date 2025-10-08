import AdBanner from "../models/AdBanner.js";

// ✅ Add new banner
export const addAdBanner = async (req, res) => {
  try {
    const { link } = req.body;

    if (!req.file) {
      return res
        .status(400)
        .json({ success: false, message: "Image is required" });
    }

    const newBanner = new AdBanner({
      image: `uploads/ads/${req.file.filename}`,
      link,
    });

    await newBanner.save();

    res.status(201).json({
      success: true,
      message: "Ad banner added successfully",
      banner: newBanner,
    });
  } catch (err) {
    console.error("Add AdBanner Error:", err);
    res.status(500).json({ success: false, message: "Server error" });
  }
};

// ✅ Get all banners
export const getAdBanners = async (req, res) => {
  try {
    const banners = await AdBanner.find().sort({ createdAt: -1 });
    res.json({ success: true, banners });
  } catch (err) {
    res.status(500).json({ success: false, message: "Server error" });
  }
};

// ✅ Delete a banner
export const deleteAdBanner = async (req, res) => {
  try {
    const { id } = req.params;
    const banner = await AdBanner.findByIdAndDelete(id);
    if (!banner) {
      return res
        .status(404)
        .json({ success: false, message: "Banner not found" });
    }
    res.json({ success: true, message: "Banner deleted successfully" });
  } catch (err) {
    res.status(500).json({ success: false, message: "Server error" });
  }
};
