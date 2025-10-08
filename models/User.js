import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
  {
    email: {
      type: String,
      unique: true,
      lowercase: true,
      trim: true,
    },
    password: { type: String }, // optional: hash before save
    fullName: { type: String },
    phone: { type: String, unique: true, sparse: true },
    referralCode: { type: String, unique: true, index: true }, // eg: LZ000001
    referredBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    }, // referrer user id
    kycDocumentType: { type: String },
    kycDocumentNumber: { type: String },
    aadharNumber: { type: String },
    documentImage: { type: String }, // store path or URL
    profileImage: { type: String }, // store path or URL
    gender: { type: String, enum: ["male", "female", "other"], default: null }, // ✅ added
    dob: { type: Date, default: null }, // ✅ added date of birth
    status: { type: Number, enum: [0, 1, 2], default: 0 }, // 0 = deactive (default), 1 = active, 2= rejected
    isPrime: { type: Number, enum: [0, 1], default: 0 }, // 0 = non-prime, 1 = prime
    membershipAmount: { type: String },
    walletBalance: { type: Number, default: 0 },
    coins: { type: Number, default: 0 }, // ✅ coins balance
    otp: { type: String, default: null },
    otpExpiry: { type: Date, default: null },
    isVerified: { type: Boolean, default: false },
    createdAt: { type: Date, default: Date.now },
    trustedDevices: [
      {
        deviceId: { type: String }, // store device unique ID
        addedAt: { type: Date, default: Date.now },
      },
    ],
  },
  { timestamps: true }
);

export default mongoose.model("User", userSchema);
