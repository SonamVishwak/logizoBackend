import mongoose from "mongoose";

const adsSchema = new mongoose.Schema(
  {
    text: {
      type: String,
      required: false, // optional
    },
    image: {
      type: String,
      required: true, // required
    },
  },
  { timestamps: true }
);

export default mongoose.model("Ads", adsSchema);
