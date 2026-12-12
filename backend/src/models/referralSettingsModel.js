import mongoose from "mongoose";

const referralSettingsSchema = new mongoose.Schema(
  {
    referrerReward: {
      type: Number,
      default: 500,
      min: 0,
    },
    referredUserReward: {
      type: Number,
      default: 500,
      min: 0,
    },
    maxRewardsPerUser: {
      type: Number,
      default: 10,
      min: 1,
    },
  },
  { timestamps: true },
);

const ReferralSettings = mongoose.model(
  "ReferralSettings",
  referralSettingsSchema,
);
export default ReferralSettings;
