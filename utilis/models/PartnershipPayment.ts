import mongoose, { Schema, models } from 'mongoose';

const partnershipPaymentSchema = new Schema(
  {
    partnershipId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Partnership',
      required: true,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    branchId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Branch',
      required: true,
    },
    categoryName: { type: String, required: true },
    amount: { type: Number, required: true, min: 1 },
    // The month this payment covers, e.g. "2026-12"
    month: { type: String, required: true },
    note: { type: String, trim: true, default: '' },
    status: {
      type: String,
      enum: ['confirmed', 'voided'],
      default: 'confirmed',
    },
    // Audit trail
    recordedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    voidedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    voidedAt: { type: Date, default: null },
    voidReason: { type: String, trim: true, default: '' },
  },
  { timestamps: true }
);

// A partnership can only have one confirmed payment per month
partnershipPaymentSchema.index(
  { partnershipId: 1, month: 1 },
  { unique: true, partialFilterExpression: { status: 'confirmed' } }
);

// Fast lookups for "this branch, this month"
partnershipPaymentSchema.index({ branchId: 1, month: 1, status: 1 });

const PartnershipPayment =
  models.PartnershipPayment || mongoose.model('PartnershipPayment', partnershipPaymentSchema);

export default PartnershipPayment;