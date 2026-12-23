import mongoose from 'mongoose';

const enquirySchema = new mongoose.Schema({
  customerName: { type: String, required: true, trim: true, maxlength: 120 },
  phone: { type: String, required: true, trim: true, maxlength: 32 },
  email: { type: String, trim: true, lowercase: true, maxlength: 254 },
  eventType: { type: String, required: true, trim: true, maxlength: 100 },
  eventDate: { type: Date },
  guestCount: { type: Number, min: 1, max: 100000 },
  message: { type: String, trim: true, maxlength: 5000 },
  status: { type: String, enum: ['new', 'contacted', 'confirmed', 'closed'], default: 'new' },
}, { timestamps: true, versionKey: false });

export default mongoose.models.Enquiry || mongoose.model('Enquiry', enquirySchema);
