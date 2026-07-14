const mongoose = require('mongoose');

const branchSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  latitude: { type: Number, required: true },
  longitude: { type: Number, required: true },
  geofence_radius_meters: { type: Number, default: 50 }
}, { timestamps: true });

module.exports = mongoose.model('Branch', branchSchema);
