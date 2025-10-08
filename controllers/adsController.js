import Ads from "../models/Ads.js";

// CREATE Ads
export const createAd = async (req, res) => {
  try {
    const { text } = req.body;
    if (!req.file) return res.status(400).json({ message: "Image required" });

    const ad = await Ads.create({
      text,
      image: req.file.path, // multer saves path
    });

    res.status(201).json(ad);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
};

// GET All Ads
export const getAds = async (req, res) => {
  try {
    const ads = await Ads.find().sort({ createdAt: -1 });
    res.json(ads);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
};

// DELETE Ads
export const deleteAd = async (req, res) => {
  try {
    const { id } = req.params;
    const ad = await Ads.findByIdAndDelete(id);
    if (!ad) return res.status(404).json({ message: "Ad not found" });
    res.json({ message: "Ad deleted successfully" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
};
