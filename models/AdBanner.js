import mongoose from "mongoose";

const adBannerSchema = new mongoose.Schema(
  {
    image: { type: String, required: true }, // image path or URL
    link: { type: String, required: true }, // link associated with the image
  },
  { timestamps: true }
);

export default mongoose.model("AdBanner", adBannerSchema);
