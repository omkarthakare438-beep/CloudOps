const mongoose = require('mongoose');

const alertSchema = new mongoose.Schema(
  {
    resource: { type: mongoose.Schema.Types.ObjectId, ref: 'Resource', required: true },
    rule: { type: mongoose.Schema.Types.ObjectId, ref: 'AlertRule', required: true },
    metric: { type: String, enum: ['cpu', 'memory', 'disk'], required: true },
    observedValue: { type: Number, required: true },
    threshold: { type: Number, required: true },
    severity: { type: String, enum: ['low', 'medium', 'high', 'critical'], required: true },
    status: { type: String, enum: ['active', 'acknowledged', 'resolved'], default: 'active' },
    triggeredAt: { type: Date, default: Date.now },
    acknowledgedAt: { type: Date },
    resolvedAt: { type: Date },
  },
  { timestamps: true }
);

alertSchema.index({ resource: 1, rule: 1, status: 1 });
alertSchema.index({ triggeredAt: -1 });

module.exports = mongoose.model('Alert', alertSchema);
