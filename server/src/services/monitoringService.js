const Metric = require('../models/Metric');
const AlertRule = require('../models/AlertRule');
const Alert = require('../models/Alert');

const ingestMetric = async ({ resourceId, cpu, memory, disk, hostname, agentVersion, collectedAt }) => {
  const metric = await Metric.create({
    resource: resourceId,
    cpu,
    memory,
    disk,
    hostname,
    agentVersion,
    collectedAt: new Date(collectedAt),
  });

  await evaluateAlerts(resourceId, cpu, memory, disk);

  return metric;
};

const getMetrics = async (resourceId, start, end, page, limit) => {
  const query = { resource: resourceId };
  if (start || end) {
    query.collectedAt = {};
    if (start) query.collectedAt.$gte = new Date(start);
    if (end) query.collectedAt.$lte = new Date(end);
  }

  const skip = (page - 1) * limit;
  const [metrics, total] = await Promise.all([
    Metric.find(query).sort({ collectedAt: -1 }).skip(skip).limit(limit),
    Metric.countDocuments(query),
  ]);

  return { metrics, total, page, limit };
};

const evaluateAlerts = async (resourceId, cpu, memory, disk) => {
  const metricValues = { cpu, memory, disk };
  const rules = await AlertRule.find({ resource: resourceId, enabled: true });

  const now = new Date();
  const cooldownMs = 5 * 60 * 1000; // 5 minutes

  for (const rule of rules) {
    const value = metricValues[rule.metric];
    const breached =
      rule.operator === 'gt' && value > rule.threshold ||
      rule.operator === 'gte' && value >= rule.threshold ||
      rule.operator === 'lt' && value < rule.threshold ||
      rule.operator === 'lte' && value <= rule.threshold;

    if (!breached) continue;

    const activeAlert = await Alert.findOne({
      resource: resourceId,
      rule: rule._id,
      status: 'active',
    });

    if (activeAlert) {
      // Update observed value and timestamp; no duplicate active alert
      activeAlert.observedValue = value;
      activeAlert.threshold = rule.threshold;
      activeAlert.severity = rule.severity;
      activeAlert.triggeredAt = now;
      await activeAlert.save();
      continue;
    }

    // Check cooldown: if a resolved alert exists within cooldown, skip
    const recentResolved = await Alert.findOne({
      resource: resourceId,
      rule: rule._id,
      status: 'resolved',
      resolvedAt: { $gte: new Date(now - cooldownMs) },
    });

    if (recentResolved) continue;

    await Alert.create({
      resource: resourceId,
      rule: rule._id,
      metric: rule.metric,
      observedValue: value,
      threshold: rule.threshold,
      severity: rule.severity,
      status: 'active',
    });
  }
};

module.exports = { ingestMetric, getMetrics };
