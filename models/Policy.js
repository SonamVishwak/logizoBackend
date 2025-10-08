import mongoose from "mongoose";

const policySchema = new mongoose.Schema(
  {
    type: {
      type: String,
      enum: ["terms", "privacy", "shipping", "refund", "cancellation"],
      required: true,
      unique: true, // ensures only one document per type
    },
    content: {
      type: String,
      required: true,
    },
  },
  { timestamps: true }
);

export default mongoose.model("Policy", policySchema);
