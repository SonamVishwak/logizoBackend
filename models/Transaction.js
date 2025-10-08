// models/Transaction.js
import mongoose from "mongoose";

const transactionSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  amount: { type: Number, required: true },
  type: {
    type: String,
    enum: ["REFERRAL", "CREDIT", "DEBIT"],
    default: "REFERRAL",
  },
  description: { type: String },
  fromUser: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    default: null,
  },
  level: { type: Number, default: null }, // referral level (1..20)
  referralType: {
    type: String,
    enum: ["SELF", "TEAM"],
    default: "TEAM",
  },
  createdAt: { type: Date, default: Date.now },
});

const Transaction = mongoose.model("Transaction", transactionSchema);
export default Transaction;
