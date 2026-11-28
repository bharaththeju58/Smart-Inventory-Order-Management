import { asyncHandler } from '../middleware/errorMiddleware.js';
import {
  createProduct,
  getProductById,
  listProducts,
  toggleProductStatus,
  updateProduct,
} from '../services/productService.js';
import { sendSuccess } from '../utils/response.js';

export const getProducts = asyncHandler(async (req, res) => {
  const { products, pagination } = await listProducts(req.query);
  return sendSuccess(res, {
    message: 'Products retrieved successfully',
    data: products,
    pagination,
  });
});

export const getProduct = asyncHandler(async (req, res) => {
  const product = await getProductById(req.params.id);
  return sendSuccess(res, {
    message: 'Product retrieved successfully',
    data: product,
  });
});

export const createProductHandler = asyncHandler(async (req, res) => {
  const product = await createProduct(req.body, req.user._id);
  return sendSuccess(res, {
    statusCode: 201,
    message: 'Product created successfully',
    data: product,
  });
});

export const updateProductHandler = asyncHandler(async (req, res) => {
  const product = await updateProduct(req.params.id, req.body);
  return sendSuccess(res, {
    message: 'Product updated successfully',
    data: product,
  });
});

export const updateProductStatusHandler = asyncHandler(async (req, res) => {
  const product = await toggleProductStatus(req.params.id, req.body.isActive);
  return sendSuccess(res, {
    message: `Product ${product.isActive ? 'activated' : 'deactivated'} successfully`,
    data: product,
  });
});
