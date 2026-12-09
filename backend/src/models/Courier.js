import mongoose from 'mongoose';

const serviceSchema = new mongoose.Schema(
  {
    code: { type: String, required: true, trim: true },
    name: { type: String, required: true, trim: true },
    estimatedDays: { type: String, default: '' },
    international: { type: Boolean, default: true },
  },
  { _id: false }
);

const courierSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Courier name is required'],
      trim: true,
    },
    slug: {
      type: String,
      required: [true, 'Courier slug is required'],
      unique: true,
      lowercase: true,
      trim: true,
    },
    code: {
      type: String,
      required: true,
      uppercase: true,
      trim: true,
    },
    countryCode: {
      type: String,
      uppercase: true,
      trim: true,
      default: 'GLOBAL',
    },
    supportedRegions: {
      type: [String],
      default: ['Global'],
    },
    supportedCountries: {
      type: [String],
      default: [],
    },
    website: {
      type: String,
      trim: true,
      default: '',
    },
    trackingUrlTemplate: {
      type: String,
      trim: true,
      default: '',
    },
    trackingNumberPatterns: {
      type: [String],
      default: [],
    },
    patternConfidenceNote: {
      type: String,
      default: '',
    },
    supportsUpuCountrySuffix: {
      type: Boolean,
      default: false,
    },
    providerMappings: {
      aftershipSlug: { type: String, default: '' },
      easypostCarrier: { type: String, default: '' },
      directApiCode: { type: String, default: '' },
    },
    services: {
      type: [serviceSchema],
      default: [],
    },
    supportsShipmentCreation: {
      type: Boolean,
      default: false,
    },
    isPopular: {
      type: Boolean,
      default: false,
      index: true,
    },
    isActive: {
      type: Boolean,
      default: true,
      index: true,
    },
  },
  { timestamps: true }
);

courierSchema.index({ name: 'text', slug: 1 });
courierSchema.index({ supportedCountries: 1, isActive: 1 });

export default mongoose.model('Courier', courierSchema);
