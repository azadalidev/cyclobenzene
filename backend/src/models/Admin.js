import mongoose from 'mongoose';

const providerConfigSchema = new mongoose.Schema(
  {
    providerKey: {
      type: String,
      required: true,
      enum: ['aftership', 'easypost', 'dhl_direct', 'fedex_direct', 'ups_direct'],
    },
    displayName: { type: String, required: true },
    enabled: { type: Boolean, default: false },
    mode: { type: String, enum: ['sandbox', 'production'], default: 'sandbox' },
    supportsTracking: { type: Boolean, default: true },
    supportsShipmentCreation: { type: Boolean, default: false },
    encryptedApiKey: { type: String, default: '', select: false },
    encryptedApiSecret: { type: String, default: '', select: false },
    keyLastFour: { type: String, default: '' },
    baseUrl: { type: String, default: '' },
    updatedAt: { type: Date, default: Date.now },
    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { _id: false }
);

const adminSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
    },
    adminLevel: {
      type: String,
      enum: ['super_admin', 'operations_admin', 'support_admin'],
      default: 'super_admin',
    },
    permissions: {
      manageUsers: { type: Boolean, default: true },
      manageShipments: { type: Boolean, default: true },
      manageCouriers: { type: Boolean, default: true },
      manageApiConfigs: { type: Boolean, default: true },
      viewLogs: { type: Boolean, default: true },
    },
    providerConfigs: {
      type: [providerConfigSchema],
      default: [],
    },
    auditNotes: {
      type: String,
      maxlength: 500,
      default: '',
    },
    lastAdminActionAt: {
      type: Date,
    },
  },
  { timestamps: true }
);

adminSchema.index({ adminLevel: 1 });

export default mongoose.model('Admin', adminSchema);
