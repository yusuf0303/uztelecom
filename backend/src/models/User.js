const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  telegram_id: { type: String, required: true, unique: true },
  full_name: { type: String, required: true, trim: true },
  phone_number: { type: String, required: true },
  branch_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Branch', default: null },
  role: { type: String, enum: ['employee', 'admin'], default: 'employee' },
  status: { type: String, enum: ['pending', 'active', 'inactive'], default: 'pending' }
}, { timestamps: true });

module.exports = mongoose.model('User', userSchema);
