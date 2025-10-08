import User from "../models/User.js";

export const getAllUserRanks = async (req, res) => {
  try {
    const levels = [
      { name: "Riser", minPrimeRefs: 10 },
      { name: "Influencer", minPrimeRefs: 50 },
      { name: "Achiever", minPrimeRefs: 250 },
      { name: "Leader", minPrimeRefs: 1250 },
      { name: "Builder", minPrimeRefs: 6250 },
      { name: "Master", minPrimeRefs: 31250 },
    ];

    // Step 1: fetch all prime users who have a referrer
    const primeUsers = await User.find({
      isPrime: 1,
      referredBy: { $ne: null },
    }).lean();

    // Step 2: build a map { referrerId: primeCount }
    const primeReferralMap = {};
    primeUsers.forEach((user) => {
      const refId = user.referredBy.toString();
      if (!primeReferralMap[refId]) primeReferralMap[refId] = 0;
      primeReferralMap[refId]++;
    });

    // Step 3: keep only users who have >=10 prime referrals
    const eligibleUserIds = Object.keys(primeReferralMap).filter(
      (userId) => primeReferralMap[userId] >= 10
    );

    if (eligibleUserIds.length === 0) {
      return res.status(200).json({ success: true, data: [] });
    }

    // Step 4: fetch user details for eligible users
    const users = await User.find({ _id: { $in: eligibleUserIds } }).lean();

    // Step 5: map results with primeRefCount and level
    const results = users.map((user) => {
      const primeRefCount = primeReferralMap[user._id.toString()] || 0;

      let userLevel = "No Level";
      for (let i = levels.length - 1; i >= 0; i--) {
        if (primeRefCount >= levels[i].minPrimeRefs) {
          userLevel = levels[i].name;
          break;
        }
      }

      return {
        userId: user._id,
        fullName: user.fullName,
        email: user.email,
        primeReferrals: primeRefCount,
        level: userLevel,
      };
    });

    res.status(200).json({ success: true, data: results });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: "Server Error" });
  }
};

const levels = [
  { name: "Riser", minPrimeRefs: 10 },
  { name: "Influencer", minPrimeRefs: 50 },
  { name: "Achiever", minPrimeRefs: 250 },
  { name: "Leader", minPrimeRefs: 1250 },
  { name: "Builder", minPrimeRefs: 6250 },
  { name: "Master", minPrimeRefs: 31250 },
];
export const getPrimeReferralsLevel = async (req, res) => {
  try {
    const { userId } = req.params;

    // Validate user exists
    const user = await User.findById(userId);
    if (!user) return res.status(404).json({ message: "User not found" });

    // Count prime referrals
    const primeReferralsCount = await User.countDocuments({
      referredBy: user._id,
      isPrime: 1,
    });

    // Determine level
    let userLevel = "Unranked";
    for (let i = levels.length - 1; i >= 0; i--) {
      if (primeReferralsCount >= levels[i].minPrimeRefs) {
        userLevel = levels[i].name;
        break;
      }
    }

    return res.json({
      userId,
      primeReferralsCount,
      level: userLevel,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
};
