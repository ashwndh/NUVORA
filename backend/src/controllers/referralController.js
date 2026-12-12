import User from "../models/userModel.js";
import ReferralSettings from "../models/referralSettingsModel.js";

const getOrCreateSettings = async () => {
  let settings = await ReferralSettings.findOne();
  if (!settings) {
    settings = await ReferralSettings.create({
      referrerReward: 500,
      referredUserReward: 500,
      maxRewardsPerUser: 10,
    });
  }
  return settings;
};

// GET /api/admin/referrals
export const getAdminReferrals = async (req, res, next) => {
  try {
    const {
      search = "",
      status = "all",
      dateFilter = "all",
      page = 1,
      limit = 10,
    } = req.query;
    const settings = await getOrCreateSettings();

    const referredUsers = await User.find({ referredBy: { $ne: null } })
      .populate("referredBy", "name email referralCode")
      .sort({ createdAt: -1 })
      .lean();

    const now = new Date();
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);

    // Overall KPI stats (before search/status filter)
    const totalReferrals = referredUsers.length;
    const thisMonthCount = referredUsers.filter(
      (u) => new Date(u.createdAt) >= monthStart,
    ).length;
    const successfulReferrals = referredUsers.filter(
      (u) => u.referralRewardClaimed,
    ).length;
    const pendingReferrals = totalReferrals - successfulReferrals;
    const completionRate =
      totalReferrals > 0
        ? Math.round((successfulReferrals / totalReferrals) * 100)
        : 0;
    const combinedReward =
      (settings.referrerReward || 0) + (settings.referredUserReward || 0);
    const totalRewardsPaid = successfulReferrals * combinedReward;

    // Format rows
    let rows = referredUsers.map((u) => ({
      _id: u._id,
      referralCode: u.referredBy?.referralCode || "-",
      referrerName: u.referredBy?.name || "Unknown",
      referrerEmail: u.referredBy?.email || "",
      referredUserName: u.name,
      referredUserEmail: u.email,
      createdAt: u.createdAt,
      status: u.referralRewardClaimed ? "COMPLETED" : "PENDING",
      reward: u.referralRewardClaimed ? combinedReward : 0,
    }));

    // Apply filters
    if (status === "completed") {
      rows = rows.filter((r) => r.status === "COMPLETED");
    } else if (status === "pending") {
      rows = rows.filter((r) => r.status === "PENDING");
    }

    if (dateFilter === "this_month") {
      rows = rows.filter((r) => new Date(r.createdAt) >= monthStart);
    }

    if (search.trim()) {
      const q = search.trim().toLowerCase();
      rows = rows.filter(
        (r) =>
          r.referralCode.toLowerCase().includes(q) ||
          r.referrerName.toLowerCase().includes(q) ||
          r.referredUserName.toLowerCase().includes(q),
      );
    }

    const totalFiltered = rows.length;
    const pageNum = Math.max(1, Number(page) || 1);
    const limitNum = Math.max(1, Number(limit) || 10);
    const paginated = rows.slice((pageNum - 1) * limitNum, pageNum * limitNum);

    res.status(200).json({
      success: true,
      stats: {
        totalReferrals,
        thisMonthCount,
        successfulReferrals,
        pendingReferrals,
        completionRate,
        totalRewardsPaid,
        rewardPerReferral: combinedReward,
      },
      referrals: paginated,
      pagination: {
        total: totalFiltered,
        page: pageNum,
        limit: limitNum,
        totalPages: Math.max(1, Math.ceil(totalFiltered / limitNum)),
      },
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/admin/referral-settings
export const getReferralSettings = async (req, res, next) => {
  try {
    const settings = await getOrCreateSettings();
    res.status(200).json({ success: true, settings });
  } catch (error) {
    next(error);
  }
};

// PUT /api/admin/referral-settings
export const updateReferralSettings = async (req, res, next) => {
  try {
    const { referrerReward, referredUserReward, maxRewardsPerUser } = req.body;
    const settings = await getOrCreateSettings();

    if (referrerReward !== undefined)
      settings.referrerReward = Math.max(0, Number(referrerReward) || 0);
    if (referredUserReward !== undefined)
      settings.referredUserReward = Math.max(
        0,
        Number(referredUserReward) || 0,
      );
    if (maxRewardsPerUser !== undefined)
      settings.maxRewardsPerUser = Math.max(1, Number(maxRewardsPerUser) || 1);

    await settings.save();
    res.status(200).json({
      success: true,
      message: "Referral settings updated successfully",
      settings,
    });
  } catch (error) {
    next(error);
  }
};
// GET /api/users/referrals
export const getUserReferrals = async (req, res, next) => {
  try {
    const settings = await getOrCreateSettings();
    const currentUser = await User.findById(req.user._id)
      .populate("referredBy", "name")
      .lean();
    if (!currentUser) {
      return res
        .status(404)
        .json({ success: false, message: "User not found" });
    }

    const invitedUsers = await User.find({ referredBy: req.user._id })
      .select("name email createdAt referralRewardClaimed")
      .sort({ createdAt: -1 })
      .lean();

    const successfulReferrals = invitedUsers.filter(
      (u) => u.referralRewardClaimed,
    ).length;
    const pendingReferrals = invitedUsers.length - successfulReferrals;

    const totalEarned = (currentUser.walletTransactions || [])
      .filter(
        (t) =>
          t.type === "credit" &&
          t.description?.toLowerCase().includes("referral"),
      )
      .reduce((sum, t) => sum + (t.amount || 0), 0);

    const history = invitedUsers.map((u) => ({
      _id: u._id,
      name: u.name,
      email: u.email,
      createdAt: u.createdAt,
      status: u.referralRewardClaimed ? "Completed" : "Pending",
      reward: u.referralRewardClaimed ? settings.referrerReward || 500 : 0,
    }));

    res.status(200).json({
      success: true,
      referralCode: currentUser.referralCode || "",
      myReferralBonus: currentUser.referredBy
        ? {
            invitedBy: currentUser.referredBy.name,
            status: currentUser.referralRewardClaimed ? "Completed" : "Pending",
            amount: settings.referredUserReward || 500,
          }
        : null,
      rewardsConfig: {
        referrerReward: settings.referrerReward || 500,
        referredUserReward: settings.referredUserReward || 500,
        maxRewardsPerUser: settings.maxRewardsPerUser || 10,
      },
      stats: {
        totalInvited: invitedUsers.length,
        successfulReferrals,
        pendingReferrals,
        totalEarned,
      },
      history,
    });
  } catch (error) {
    next(error);
  }
};
