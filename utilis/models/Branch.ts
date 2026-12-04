import mongoose, { Schema, models } from 'mongoose';

const branchSchema = new Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      unique: true, // e.g. "CDI Abakaliki"
    },
    location: {
      type: String,
      trim: true,
      default: '',
    },
    // Where partnership money for this branch is paid
    partnershipAccount: {
      bankName: { type: String, trim: true, default: '' },
      accountName: { type: String, trim: true, default: '' },
      accountNumber: { type: String, trim: true, default: '' },
    },
    // Branch admin's WhatsApp, for payment questions
    whatsapp: {
      type: String,
      trim: true,
      default: '',
    },
    isActive: {
      type: Boolean,
      default: true, // hidden from the app when false, never deleted
    },
  },
  { timestamps: true }
);

const Branch = models.Branch || mongoose.model('Branch', branchSchema);

export default Branch;