import {
  getUsersService,
  toggleBlockUserService,
} from "../services/adminService.js";

// List users
export const getAllUsers = async (req, res, next) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const search = req.query.search ? req.query.search.trim() : "";

    const { users, totalUsers, totalPages } = await getUsersService({
      page,
      limit,
      search,
    });

    res.status(200).json({
      success: true,
      users,
      pagination: {
        totalUsers,
        currentPage: page,
        totalPages,
        limit,
      },
    });
  } catch (error) {
    next(error);
  }
};

// block/unblock user
export const toggleBlockUser = async (req, res, next) => {
  try {
    const { id } = req.params;
    const result = await toggleBlockUserService(id);

    res.status(200).json({
      success: true,
      message: result.message,
      isBlocked: result.isBlocked,
    });
  } catch (error) {
    if (error.statusCode) res.status(error.statusCode);
    next(error);
  }
};
