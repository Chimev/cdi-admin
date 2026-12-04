import mongoose, { Schema, models } from 'mongoose';

const partnershipSchema = new Schema(
  {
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
    categoryId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'PartnershipCategory',
      required: true,
    },
    // Copies taken when the member joins, so later price or name
    // changes on the category don't change what this member agreed to
    categoryName: { type: String, required: true },
    amount: { type: Number, required: true, min: 1 },
    frequency: {
      type: String,
      enum: ['monthly', 'one-time'],
      required: true,
    },
    status: {
      type: String,
      enum: ['active', 'completed', 'cancelled'],
      default: 'active',
    },
    // First month this partnership covers, e.g. "2026-12"
    startMonth: { type: String, required: true },
    endedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

// The database itself refuses a second active partnership for the same member
partnershipSchema.index(
  { userId: 1 },
  { unique: true, partialFilterExpression: { status: 'active' } }
);

// Fast lookups for the admin: "all active partners in this branch"
partnershipSchema.index({ branchId: 1, status: 1 });

const Partnership = models.Partnership || mongoose.model('Partnership', partnershipSchema);

export default Partnership;