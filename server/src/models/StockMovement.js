import mongoose from 'mongoose';

export const MOVEMENT_TYPE = {
  RECEIPT: 'RECEIPT',
  ADJUSTMENT_INCREASE: 'ADJUSTMENT_INCREASE',
  ADJUSTMENT_DECREASE: 'ADJUSTMENT_DECREASE',
  ISSUE: 'ISSUE',
  ORDER_DEDUCTION: 'ORDER_DEDUCTION',
  ORDER_RESTORATION: 'ORDER_RESTORATION',
};

const stockMovementSchema = new mongoose.Schema(
  {
    productId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
      required: true,
    },
    movementType: {
      type: String,
      enum: Object.values(MOVEMENT_TYPE),
      required: true,
    },
    quantity: {
      type: Number,
      required: true,
      min: [1, 'Movement quantity must be at least 1'],
      validate: {
        validator: Number.isInteger,
        message: 'Movement quantity must be a whole number',
      },
    },
    previousQuantity: {
      type: Number,
      required: true,
      min: [0, 'Previous quantity cannot be negative'],
    },
    newQuantity: {
      type: Number,
      required: true,
      min: [0, 'New quantity cannot be negative'],
    },
    referenceId: {
      type: String,
      trim: true,
      default: '',
    },
    reason: {
      type: String,
      required: [true, 'Movement reason is required'],
      trim: true,
      maxlength: [300, 'Reason cannot exceed 300 characters'],
    },
    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
    toJSON: {
      transform(_doc, ret) {
        delete ret.__v;
        return ret;
      },
    },
  }
);

stockMovementSchema.index({ productId: 1, createdAt: -1 });
stockMovementSchema.index({ createdAt: -1 });
stockMovementSchema.index({ movementType: 1 });
stockMovementSchema.index({ updatedBy: 1 });

export const StockMovement =
  mongoose.models.StockMovement || mongoose.model('StockMovement', stockMovementSchema);
export default StockMovement;
