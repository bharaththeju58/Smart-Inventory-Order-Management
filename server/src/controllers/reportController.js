import { asyncHandler } from '../middleware/errorMiddleware.js';
import {
  getDashboardSummary,
  getInventoryReport,
  getOrderReport,
  getSalesReport,
  getTopProductsReport,
} from '../services/reportService.js';
import { sendSuccess } from '../utils/response.js';

export const getDashboardReport = asyncHandler(async (req, res) => {
  const data = await getDashboardSummary(req.query);
  return sendSuccess(res, {
    message: 'Dashboard metrics retrieved successfully',
    data,
  });
});

export const getSalesReportHandler = asyncHandler(async (req, res) => {
  const data = await getSalesReport(req.query);
  return sendSuccess(res, {
    message: 'Sales report retrieved successfully',
    data,
  });
});

export const getInventoryReportHandler = asyncHandler(async (req, res) => {
  const data = await getInventoryReport(req.query);
  return sendSuccess(res, {
    message: 'Inventory report retrieved successfully',
    data,
  });
});

export const getOrderReportHandler = asyncHandler(async (req, res) => {
  const data = await getOrderReport(req.query);
  return sendSuccess(res, {
    message: 'Order report retrieved successfully',
    data,
  });
});

export const getTopProductsReportHandler = asyncHandler(async (req, res) => {
  const data = await getTopProductsReport(req.query);
  return sendSuccess(res, {
    message: 'Product performance report retrieved successfully',
    data,
  });
});
