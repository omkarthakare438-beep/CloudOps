const mongoose = require('mongoose');

const metricSchema = new mongoose.Schema(
  {
    resource: { type: mongoose.Schema.Types.ObjectId, ref: 'Resource', required: true },
    cpu: { type: Number, required: true, min: 0, max: 100 },
    memory: { type: Number, required: true, min: 0, max: 100 },
    disk: { type: Number, required: true, min: 0, max: 100 },
    hostname: { type: String, required: true },
    agentVersion: { type: String },
    collectedAt: { type: Date, required: true },
    receivedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

metricSchema.index({ resource: 1, collectedAt: -1 });

module.exports = mongoose.model('Metric', metricSchema);
