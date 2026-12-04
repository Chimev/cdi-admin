import mongoose, { Schema, models } from 'mongoose';

const partnershipCategorySchema = new Schema(
  {
    branchId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Branch',
      required: true, // every category belongs to one branch
    },
    name: {
      type: String,
      required: true,
      trim: true, // e.g. "King", "Priest"
    },
    description: {
      type: String,
      trim: true,
      default: '',
    },
    // Amounts in naira (whole numbers). null = not offered
    monthlyAmount: {
      type: Number,
      default: null,
      min: 1,
    },
    oneTimeAmount: {
      type: Number,
      default: null,
      min: 1,
    },
    isActive: {
      type: Boolean,
      default: true, // hidden from members when false, never deleted
    },
  },
  { timestamps: true }
);

// The same branch can't have two categories with the same name
partnershipCategorySchema.index({ branchId: 1, name: 1 }, { unique: true });

const PartnershipCategory =
  models.PartnershipCategory || mongoose.model('PartnershipCategory', partnershipCategorySchema);

export default PartnershipCategory;