// controllers/transactionController.js
import User from "../models/User.js";
import Transaction from "../models/Transaction.js";

export const getReferralTransactions = async (req, res) => {
  try {
    const { userId } = req.params;

    // Fetch user details
    const user = await User.findById(userId).select(
      "name email referralCode walletBalance"
    );
    if (!user) {
      return res
        .status(404)
        .json({ success: false, message: "User not found" });
    }

    // Fetch referral transactions for this user
    const transactions = await Transaction.find({
      user: userId,
      type: "REFERRAL",
    })
      .populate("fromUser") // populate entire fromUser document
      .sort({ createdAt: -1 }); // latest first

    return res.json({
      success: true,
      user,
      transactions,
      totalTransactions: transactions.length,
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ success: false, message: "Server error" });
  }
};

// -------------------------
// Get SELF referrals for a user (level 1)
// -------------------------
export const getSelfReferrals = async (req, res) => {
  try {
    const { userId } = req.params;

    // Find transactions of type SELF referral
    const transactions = await Transaction.find({
      user: userId,
      referralType: "SELF",
    }).populate("fromUser", "fullName email referralCode isVerified"); // ✅ Include fullName

    const selfReferrals = transactions.map((tx) => ({
      userId: tx.fromUser._id,
      fullName: tx.fromUser.fullName, // ✅ Include fullName
      email: tx.fromUser.email,
      referralCode: tx.fromUser.referralCode,
      isVerified: tx.fromUser.isVerified,
      amountEarned: tx.amount,
      date: tx.createdAt,
      profileImage: tx.fromUser.profileImage || null, // optional profile pic
    }));

    res.json({ success: true, selfReferrals });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
};

// -------------------------
// Get TEAM referrals for a user (level 2-20)
// -------------------------
export const getTeamReferrals = async (req, res) => {
  const { userId } = req.params;

  try {
    const levels = []; // to store level-wise data

    // Helper function to recursively get referrals
    const getLevelUsers = async (parentIds, level) => {
      if (level > 20 || !parentIds || parentIds.length === 0) return [];

      // Fetch users referred by parentIds
      const users = await User.find({ referredBy: { $in: parentIds } }).lean();

      // Separate standard and prime counts
      const standardUsers = users.filter((u) => u.isPrime === 0);
      const primeUsers = users.filter((u) => u.isPrime === 1);

      // Push level summary
      levels.push({
        level,
        standard: standardUsers.length,
        prime: primeUsers.length,
        users, // include all users' details
      });

      // Recurse for next level
      const nextLevelParentIds = users.map((u) => u._id);
      await getLevelUsers(nextLevelParentIds, level + 1);
    };

    // Start with level 1
    await getLevelUsers([userId], 1);

    // Return the result
    return res.json({
      success: true,
      message: "Team fetched successfully",
      levels,
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const getLeaderboard = async (req, res) => {
  try {
    const { userId } = req.params;
    const { filter } = req.query; // "day", "week", "month"

    let dateFilter = {};
    if (filter === "day") {
      const start = new Date();
      start.setHours(0, 0, 0, 0);
      const end = new Date();
      end.setHours(23, 59, 59, 999);
      dateFilter = { createdAt: { $gte: start, $lte: end } };
    } else if (filter === "week") {
      const start = new Date();
      start.setDate(start.getDate() - 7);
      dateFilter = { createdAt: { $gte: start } };
    } else if (filter === "month") {
      const start = new Date();
      start.setMonth(start.getMonth() - 1);
      dateFilter = { createdAt: { $gte: start } };
    }

    let teamReferrals = [];
    let currentLevelUsers = [userId];
    let level = 1;

    // Traverse up to 20 levels
    while (currentLevelUsers.length > 0 && level <= 20) {
      const nextLevelUsers = await User.find({
        referredBy: { $in: currentLevelUsers },
        ...dateFilter,
      }).select("email fullName referralCode isVerified isPrime createdAt");

      // Filter users who have referred 10+ users
      const filteredUsers = [];
      for (let u of nextLevelUsers) {
        const referralCount = await User.countDocuments({ referredBy: u._id });
        if (referralCount >= 10) filteredUsers.push(u);
      }

      const formatted = filteredUsers.map((u) => ({
        userId: u._id,
        email: u.email,
        fullName: u.fullName,
        referralCode: u.referralCode,
        isVerified: u.isVerified,
        isPrime: u.isPrime === 1,
        level,
        date: u.createdAt,
      }));

      teamReferrals.push(...formatted);
      currentLevelUsers = filteredUsers.map((u) => u._id);
      level++;
    }

    res.json({ success: true, teamReferrals });
  } catch (err) {
    console.error("getTeamReferrals error:", err.message);
    res.status(500).json({ success: false, error: err.message });
  }
};

export const getFullTeam = async (req, res) => {
  try {
    const { userId } = req.params;

    // Use a set to avoid duplicates
    const visited = new Set();
    const teamUsers = [];

    // Recursive function to fetch referrals
    const fetchReferrals = async (userIds) => {
      if (!userIds.length) return;

      const users = await User.find({ referredBy: { $in: userIds } }).select(
        "_id fullName email referralCode profileImage isPrime"
      );

      const newUserIds = [];

      for (const user of users) {
        if (!visited.has(user._id.toString())) {
          visited.add(user._id.toString());
          teamUsers.push(user);
          newUserIds.push(user._id);
        }
      }

      if (newUserIds.length > 0) {
        await fetchReferrals(newUserIds);
      }
    };

    // Start from the given user
    await fetchReferrals([userId]);

    res.json({ success: true, teamUsers });
  } catch (err) {
    console.error("getFullTeam error:", err.message);
    res.status(500).json({ success: false, error: err.message });
  }
};

const getReferralTree = async (userId, level = 1, maxLevel = 20) => {
  if (level > maxLevel) return {};

  // Get all direct referrals of this user
  const referrals = await User.find({ referredBy: userId }).lean();

  // Segregate prime vs standard
  const prime = referrals.filter((u) => u.isPrime === 1);
  const standard = referrals.filter((u) => u.isPrime === 0);

  let result = {
    [`level${level}`]: {
      prime: prime.map((u) => ({
        id: u._id,
        name: u.fullName,
        email: u.email,
        isPrime: u.isPrime,
      })),
      standard: standard.map((u) => ({
        id: u._id,
        name: u.fullName,
        email: u.email,
        isPrime: u.isPrime,
      })),
    },
  };

  // Recursively fetch next levels
  for (const r of referrals) {
    const subTree = await getReferralTree(r._id, level + 1, maxLevel);
    result = { ...result, ...subTree };
  }

  return result;
};

export const getTeam = async (req, res) => {
  try {
    const { userId } = req.params;
    const teamData = await getReferralTree(userId, 1, 20);

    res.json({
      success: true,
      userId,
      team: teamData,
    });
  } catch (error) {
    console.error("Error in getTeam:", error);
    res.status(500).json({ success: false, message: "Server Error" });
  }
};

export const getUsersAtLevel = async (
  userId,
  targetLevel,
  currentLevel = 1
) => {
  if (currentLevel > targetLevel) return { prime: [], standard: [] };

  // Get direct referrals
  const referrals = await User.find({ referredBy: userId }).lean();

  if (currentLevel === targetLevel) {
    // segregate prime vs standard
    const prime = referrals
      .filter((u) => u.isPrime === 1)
      .map((u) => ({
        id: u._id,
        name: u.fullName,
        email: u.email,
        profile: u.profileImage,
        referralCode: u.referralCode,
        isPrime: u.isPrime,
      }));

    const standard = referrals
      .filter((u) => u.isPrime === 0)
      .map((u) => ({
        id: u._id,
        name: u.fullName,
        email: u.email,
        profile: u.profileImage,
        referralCode: u.referralCode,
        isPrime: u.isPrime,
      }));

    return { prime, standard };
  }

  // If currentLevel < targetLevel, go deeper
  let primeUsers = [];
  let standardUsers = [];

  for (const r of referrals) {
    const subLevelUsers = await getUsersAtLevel(
      r._id,
      targetLevel,
      currentLevel + 1
    );
    primeUsers = [...primeUsers, ...subLevelUsers.prime];
    standardUsers = [...standardUsers, ...subLevelUsers.standard];
  }

  return { prime: primeUsers, standard: standardUsers };
};

export const getTeamByLevel = async (req, res) => {
  try {
    const { userId, level } = req.params;
    const levelNum = parseInt(level);

    if (isNaN(levelNum) || levelNum < 1) {
      return res.status(400).json({ success: false, message: "Invalid level" });
    }

    // Check user exists
    const mainUser = await User.findById(userId).lean();
    if (!mainUser) {
      return res
        .status(404)
        .json({ success: false, message: "User not found" });
    }

    // Fetch users at the requested level
    const teamData = await getUsersAtLevel(userId, levelNum);

    res.json({
      success: true,
      user: {
        id: mainUser._id,
        name: mainUser.fullName,
        email: mainUser.email,
        profile: mainUser.profileImage,
        referralCode: mainUser.referralCode,
      },
      level: levelNum,
      team: teamData,
    });
  } catch (err) {
    console.error("Error fetching team:", err);
    res.status(500).json({ success: false, message: "Server error" });
  }
};
