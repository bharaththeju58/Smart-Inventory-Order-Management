import { asyncHandler } from '../middleware/errorMiddleware.js';
import {
  createSupplier,
  getSupplierById,
  listSuppliers,
  toggleSupplierStatus,
  updateSupplier,
} from '../services/supplierService.js';
import { sendSuccess } from '../utils/response.js';

export const getSuppliers = asyncHandler(async (req, res) => {
  const suppliers = await listSuppliers(req.query);
  return sendSuccess(res, {
    message: 'Suppliers retrieved successfully',
    data: suppliers,
  });
});

export const getSupplier = asyncHandler(async (req, res) => {
  const supplier = await getSupplierById(req.params.id);
  return sendSuccess(res, {
    message: 'Supplier retrieved successfully',
    data: supplier,
  });
});

export const createSupplierHandler = asyncHandler(async (req, res) => {
  const supplier = await createSupplier(req.body);
  return sendSuccess(res, {
    statusCode: 201,
    message: 'Supplier created successfully',
    data: supplier,
  });
});

export const updateSupplierHandler = asyncHandler(async (req, res) => {
  const supplier = await updateSupplier(req.params.id, req.body);
  return sendSuccess(res, {
    message: 'Supplier updated successfully',
    data: supplier,
  });
});

export const updateSupplierStatusHandler = asyncHandler(async (req, res) => {
  const supplier = await toggleSupplierStatus(req.params.id, req.body.isActive);
  return sendSuccess(res, {
    message: `Supplier ${supplier.isActive ? 'activated' : 'deactivated'} successfully`,
    data: supplier,
  });
});
