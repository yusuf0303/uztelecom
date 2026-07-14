const mongoose = require('mongoose');

const logSchema = new mongoose.Schema({
  user_id: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  branch_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Branch', required: true },
  date: { type: String, required: true }, // Format: YYYY-MM-DD
  type: { type: String, enum: ['check_in', 'lunch_out', 'lunch_in', 'check_out'], required: true },
  timestamp: { type: Date, required: true },
  photo_url: { type: String, required: true },
  latitude: { type: Number, required: true },
  longitude: { type: Number, required: true },
  is_inside_geofence: { type: Boolean, required: true },
  distance_meters: { type: Number, default: 0 }
}, { timestamps: true });

module.exports = mongoose.model('Log', logSchema);
