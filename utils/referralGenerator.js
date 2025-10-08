// utils/referralGenerator.js
import Counter from "../models/Counter.js";

async function generateReferralCode(prefix = "L", pad = 6) {
  // atomic increment
  const counter = await Counter.findOneAndUpdate(
    { name: "referralCode" },
    { $inc: { seq: 1 } }, // ye already +1 karega
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );

  // ✅ Agar counter abhi-abhi create hua hai to usko 100 par reset karo
  if (counter.seq === 1) {
    counter.seq = 100;
    await counter.save();

    // phir dobara increment karo taaki agla code 101 bane
    return `${prefix}${String(101).padStart(pad, "0")}`;
  }

  const seqNum = counter.seq; // abhi jo value mili hai wahi use karni hai
  const numStr = seqNum.toString().padStart(pad, "0");
  return `${prefix}${numStr}`; // L000101
}

export default generateReferralCode;
