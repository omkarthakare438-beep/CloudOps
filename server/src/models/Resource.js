const mongoose = require('mongoose');

const resourceSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    hostname: { type: String, required: true, trim: true },
    os: { type: String, trim: true },
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    status: { type: String, enum: ['online', 'offline', 'inactive'], default: 'offline' },
    lastSeen: { type: Date },
  },
  { timestamps: true }
);

resourceSchema.index({ owner: 1 });
resourceSchema.index({ status: 1 });
resourceSchema.index({ lastSeen: 1 });

module.exports = mongoose.model('Resource', resourceSchema);
