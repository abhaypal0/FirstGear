import { getDashboardSummary } from "../services/dashboard.service.js";

import { asyncHandler } from "../utils/asyncHandler.js";

// ================= GET DASHBOARD =================

export const getDashboard = asyncHandler(async (req, res) => {
  const { period = "today" } = req.query;

  const dashboard = await getDashboardSummary({
    period,
  });

  return res.status(200).json({
    success: true,

    message: "Dashboard statistics fetched successfully",

    dashboard,
  });
});
