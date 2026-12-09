import mongoose from 'mongoose';

const itemResultSchema = new mongoose.Schema(
  {
    trackingNumber: { type: String, required: true, trim: true, uppercase: true },
    requestedCourier: { type: String, default: '' },
    detectedCourier: { type: String, default: '' },
    courierName: { type: String, default: '' },
    success: { type: Boolean, default: false },
    status: { type: String, default: '' },
    statusMessage: { type: String, default: '' },
    origin: { type: String, default: '' },
    destination: { type: String, default: '' },
    estimatedDelivery: { type: Date, default: null },
    dataSource: { type: String, default: '' },
    isDemonstrationData: { type: Boolean, default: true },
    shipmentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Shipment', default: null },
    error: { type: String, default: '' },
  },
  { _id: false }
);

const trackingRequestSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      index: true,
    },
    requestType: {
      type: String,
      enum: ['single', 'multi', 'bulk_manual', 'bulk_csv'],
      default: 'single',
      index: true,
    },
    status: {
      type: String,
      enum: ['queued', 'processing', 'completed', 'failed'],
      default: 'queued',
      index: true,
    },
    totalCount: {
      type: Number,
      required: true,
      min: 1,
    },
    processedCount: {
      type: Number,
      default: 0,
    },
    successCount: {
      type: Number,
      default: 0,
    },
    failedCount: {
      type: Number,
      default: 0,
    },
    sourceFileName: {
      type: String,
      default: '',
    },
    results: {
      type: [itemResultSchema],
      default: [],
    },
    ipAddress: {
      type: String,
      default: '',
    },
    completedAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

trackingRequestSchema.index({ user: 1, createdAt: -1 });
trackingRequestSchema.index({ status: 1, createdAt: -1 });

export default mongoose.model('TrackingRequest', trackingRequestSchema);
