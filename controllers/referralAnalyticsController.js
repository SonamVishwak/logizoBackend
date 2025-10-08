import User from "../models/User.js";

// Utility to get date range
const getDateRange = (filterType) => {
  const now = new Date();
  let startDate;
  if (filterType === "daily") {
    startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  } else if (filterType === "weekly") {
    const firstDayOfWeek = now.getDate() - now.getDay();
    startDate = new Date(now.getFullYear(), now.getMonth(), firstDayOfWeek);
  } else if (filterType === "monthly") {
    startDate = new Date(now.getFullYear(), now.getMonth(), 1);
  } else {
    startDate = new Date(0); // no filter
  }
  return startDate;
};

// ==============================
// API 1: Top Referrers
// ==============================
export const getTopReferrers = async (req, res) => {
  try {
    const { filter = "all" } = req.query; // daily | weekly | monthly | all
    const startDate = getDateRange(filter);

    const topReferrers = await User.aggregate([
      {
        $match: {
          referredBy: { $ne: null },
          ...(filter !== "all" && { createdAt: { $gte: startDate } }),
        },
      },
      {
        $group: {
          _id: "$referredBy",
          totalReferrals: { $sum: 1 },
        },
      },
      { $sort: { totalReferrals: -1 } },
      { $limit: 100 },
      {
        $lookup: {
          from: "users", // reference to the same users collection
          localField: "_id",
          foreignField: "_id",
          as: "referrerInfo",
        },
      },
      { $unwind: "$referrerInfo" },
      {
        $project: {
          _id: 0,
          referrerId: "$_id",
          referrerName: "$referrerInfo.fullName",
          referrerEmail: "$referrerInfo.email",
          referrerImage: "$referrerInfo.profileImage", // ✅ added image
          totalReferrals: 1,
          joinedAt: "$referrerInfo.createdAt",
        },
      },
    ]);

    res.status(200).json({
      success: true,
      filter,
      data: topReferrers,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// ==============================
// API 2: Prime Conversion of Referrals
// ==============================
export const getTopPrimeReferrers = async (req, res) => {
  try {
    const { filter = "all" } = req.query;
    const startDate = getDateRange(filter);

    const matchStage = {
      referredBy: { $ne: null },
      isPrime: 1,
    };

    if (filter !== "all" && startDate) {
      matchStage.createdAt = { $gte: startDate };
    }

    const leaderboard = await User.aggregate([
      { $match: matchStage },
      {
        $group: {
          _id: "$referredBy", // group by referrer
          totalPrimeReferrals: { $sum: 1 },
        },
      },
      { $sort: { totalPrimeReferrals: -1 } },
      { $limit: 100 },
      {
        $lookup: {
          from: "users",
          localField: "_id",
          foreignField: "_id",
          as: "referrerInfo",
        },
      },
      { $unwind: "$referrerInfo" },
      {
        $project: {
          _id: 0,
          referrerId: "$_id",
          referrerName: "$referrerInfo.fullName",
          referrerEmail: "$referrerInfo.email",
          referrerImage: {
            $ifNull: [
              "$referrerInfo.profileImage",
              "https://cdn-icons-png.flaticon.com/512/149/149071.png",
            ],
          },
          totalPrimeReferrals: 1,
          isPrime: "$referrerInfo.isPrime",
          createdAt: "$referrerInfo.createdAt",
        },
      },
    ]);

    res.status(200).json({
      success: true,
      filter,
      data: leaderboard,
    });
  } catch (error) {
    console.error("Leaderboard Error:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};
