import mongoose from 'mongoose';

const partySchema = new mongoose.Schema(
  {
    name: { type: String, trim: true, default: '' },
    company: { type: String, trim: true, default: '' },
    email: { type: String, trim: true, default: '' },
    phone: { type: String, trim: true, default: '' },
    street1: { type: String, trim: true, default: '' },
    street2: { type: String, trim: true, default: '' },
    city: { type: String, trim: true, default: '' },
    state: { type: String, trim: true, default: '' },
    postalCode: { type: String, trim: true, default: '' },
    country: { type: String, trim: true, uppercase: true, default: '' },
  },
  { _id: false }
);

const locationSchema = new mongoose.Schema(
  {
    city: { type: String, trim: true, default: '' },
    state: { type: String, trim: true, default: '' },
    country: { type: String, trim: true, default: '' },
    countryCode: { type: String, trim: true, uppercase: true, default: '' },
    postalCode: { type: String, trim: true, default: '' },
  },
  { _id: false }
);

const packageSchema = new mongoose.Schema(
  {
    weight: { type: Number, min: 0 },
    weightUnit: { type: String, enum: ['kg', 'lb', 'g', 'oz'], default: 'kg' },
    length: { type: Number, min: 0 },
    width: { type: Number, min: 0 },
    height: { type: Number, min: 0 },
    dimensionUnit: { type: String, enum: ['cm', 'in'], default: 'cm' },
    declaredValue: { type: Number, min: 0 },
    currency: { type: String, uppercase: true, default: 'USD' },
    description: { type: String, trim: true, maxlength: 240, default: '' },
  },
  { _id: false }
);

const shipmentSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      index: true,
      default: null,
    },
    trackingNumber: {
      type: String,
      required: [true, 'Tracking number is required'],
      trim: true,
      uppercase: true,
      index: true,
    },
    courier: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Courier',
      default: null,
    },
    courierSlug: {
      type: String,
      trim: true,
      lowercase: true,
      default: 'unknown',
      index: true,
    },
    courierName: {
      type: String,
      trim: true,
      default: 'Unknown Courier',
    },
    serviceLevel: {
      type: String,
      trim: true,
      default: '',
    },
    status: {
      type: String,
      enum: [
        'pending',
        'info_received',
        'in_transit',
        'out_for_delivery',
        'delivered',
        'delayed',
        'exception',
        'failed_attempt',
        'expired',
      ],
      default: 'pending',
      index: true,
    },
    statusMessage: {
      type: String,
      trim: true,
      default: '',
    },
    origin: {
      type: locationSchema,
      default: () => ({}),
    },
    destination: {
      type: locationSchema,
      default: () => ({}),
    },
    sender: {
      type: partySchema,
      default: () => ({}),
    },
    receiver: {
      type: partySchema,
      default: () => ({}),
    },
    parcel: {
      type: packageSchema,
      default: () => ({}),
    },
    estimatedDelivery: {
      type: Date,
      default: null,
    },
    deliveredAt: {
      type: Date,
      default: null,
    },
    signedBy: {
      type: String,
      trim: true,
      default: '',
    },
    isException: {
      type: Boolean,
      default: false,
      index: true,
    },
    exceptionReason: {
      type: String,
      trim: true,
      default: '',
    },
    dataSource: {
      type: String,
      enum: ['aftership', 'easypost', 'direct_api', 'demonstration'],
      required: true,
      default: 'demonstration',
      index: true,
    },
    isDemonstrationData: {
      type: Boolean,
      default: true,
      index: true,
    },
    createdVia: {
      type: String,
      enum: ['tracked', 'bulk_track', 'authorized_creation'],
      default: 'tracked',
      index: true,
    },
    providerShipmentId: {
      type: String,
      trim: true,
      default: '',
    },
    labelUrl: {
      type: String,
      trim: true,
      default: '',
    },
    shippingRate: {
      amount: { type: Number },
      currency: { type: String, default: 'USD' },
    },
    geoMatch: {
      originCountryCode: { type: String, default: '' },
      destinationCountryCode: { type: String, default: '' },
      corridorType: {
        type: String,
        enum: ['domestic', 'international', 'undetermined'],
        default: 'undetermined',
      },
      suggestedCouriers: { type: [String], default: [] },
      confidenceBasis: { type: String, default: '' },
    },
    referenceNote: {
      type: String,
      trim: true,
      maxlength: 200,
      default: '',
    },
    lastTrackedAt: {
      type: Date,
      default: Date.now,
    },
  },
  { timestamps: true }
);

shipmentSchema.index({ user: 1, trackingNumber: 1, courierSlug: 1 });
shipmentSchema.index({ user: 1, status: 1, updatedAt: -1 });
shipmentSchema.index({ createdAt: -1 });

export default mongoose.model('Shipment', shipmentSchema);
