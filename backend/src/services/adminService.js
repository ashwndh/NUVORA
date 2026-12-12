import User from "../models/userModel.js";
import { getSignedS3Url } from "../utils/s3Helper.js";

// fetch users with search, sort, and pagination
export const getUsersService = async ({ page, limit, search }) => {
  const query = { role: "user" };

  if (search) {
    query.$or = [
      { name: { $regex: search, $options: "i" } },
      { email: { $regex: search, $options: "i" } },
      { phone: { $regex: search, $options: "i" } },
    ];
  }

  const totalUsers = await User.countDocuments(query);

  const users = await User.find(query)
    .select("-password")
    .sort({ createdAt: -1 })
    .skip((page - 1) * limit)
    .limit(limit);

  const signedUsers = await Promise.all(
    users.map(async (u) => {
      const obj = u.toObject();
      if (obj.profileImage) {
        obj.profileImage = await getSignedS3Url(obj.profileImage);
      }
      return obj;
    }),
  );

  return {
    users: signedUsers,
    totalUsers,
    totalPages: Math.ceil(totalUsers / limit),
  };
};

// toggle block/unblock status
export const toggleBlockUserService = async (userId) => {
  const user = await User.findById(userId);

  if (!user) {
    const error = new Error("User not found");
    error.statusCode = 404;
    throw error;
  }

  if (user.role === "admin") {
    const error = new Error("Cannot block an admin");
    error.statusCode = 400;
    throw error;
  }

  user.isBlocked = !user.isBlocked;
  await user.save();

  return {
    user,
    message: user.isBlocked
      ? `${user.name} successfully blocked`
      : `${user.name} successfully unblocked`,
    isBlocked: user.isBlocked,
  };
};
