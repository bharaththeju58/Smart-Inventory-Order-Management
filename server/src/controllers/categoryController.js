import { asyncHandler } from '../middleware/errorMiddleware.js';
import {
  createCategory,
  getCategoryById,
  listCategories,
  toggleCategoryStatus,
  updateCategory,
} from '../services/categoryService.js';
import { sendSuccess } from '../utils/response.js';

export const getCategories = asyncHandler(async (req, res) => {
  const categories = await listCategories(req.query);
  return sendSuccess(res, {
    message: 'Categories retrieved successfully',
    data: categories,
  });
});

export const getCategory = asyncHandler(async (req, res) => {
  const category = await getCategoryById(req.params.id);
  return sendSuccess(res, {
    message: 'Category retrieved successfully',
    data: category,
  });
});

export const createCategoryHandler = asyncHandler(async (req, res) => {
  const category = await createCategory(req.body);
  return sendSuccess(res, {
    statusCode: 201,
    message: 'Category created successfully',
    data: category,
  });
});

export const updateCategoryHandler = asyncHandler(async (req, res) => {
  const category = await updateCategory(req.params.id, req.body);
  return sendSuccess(res, {
    message: 'Category updated successfully',
    data: category,
  });
});

export const updateCategoryStatusHandler = asyncHandler(async (req, res) => {
  const category = await toggleCategoryStatus(req.params.id, req.body.isActive);
  return sendSuccess(res, {
    message: `Category ${category.isActive ? 'activated' : 'deactivated'} successfully`,
    data: category,
  });
});
