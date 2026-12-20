const mongoose = require('mongoose');

const alertRuleSchema = new mongoose.Schema(
  {
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    resource: { type: mongoose.Schema.Types.ObjectId, ref: 'Resource', required: true },
    metric: { type: String, enum: ['cpu', 'memory', 'disk'], required: true },
    operator: { type: String, enum: ['gt', 'gte', 'lt', 'lte'], required: true },
    threshold: { type: Number, required: true },
    severity: { type: String, enum: ['low', 'medium', 'high', 'critical'], default: 'medium' },
    enabled: { type: Boolean, default: true },
    cooldownMinutes: { type: Number, default: 5 },
  },
  { timestamps: true }
);

alertRuleSchema.index({ resource: 1, metric: 1, enabled: 1 });

module.exports = mongoose.model('AlertRule', alertRuleSchema);
