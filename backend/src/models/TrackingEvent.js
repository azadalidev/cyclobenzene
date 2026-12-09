import mongoose from 'mongoose';

const trackingEventSchema = new mongoose.Schema(
  {
    shipment: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Shipment',
      required: true,
      index: true,
    },
    trackingNumber: {
      type: String,
      required: true,
      uppercase: true,
      trim: true,
      index: true,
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
      ],
      required: true,
    },
    substatus: {
      type: String,
      trim: true,
      default: '',
    },
    description: {
      type: String,
      required: true,
      trim: true,
    },
    location: {
      city: { type: String, trim: true, default: '' },
      state: { type: String, trim: true, default: '' },
      country: { type: String, trim: true, default: '' },
      countryCode: { type: String, trim: true, uppercase: true, default: '' },
      postalCode: { type: String, trim: true, default: '' },
      rawLocation: { type: String, trim: true, default: '' },
    },
    timestamp: {
      type: Date,
      required: true,
      index: true,
    },
    isException: {
      type: Boolean,
      default: false,
    },
    providerEventId: {
      type: String,
      trim: true,
      default: '',
    },
  },
  { timestamps: true }
);

trackingEventSchema.index({ shipment: 1, timestamp: -1 });

export default mongoose.model('TrackingEvent', trackingEventSchema);
