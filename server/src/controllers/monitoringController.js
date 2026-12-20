const monitoringService = require('../services/monitoringService');
const resourceService = require('../services/resourceService');

const ingest = async (req, res, next) => {
  try {
    const { resourceId, cpu, memory, disk, hostname, agentVersion, collectedAt } = req.body;
    const metric = await monitoringService.ingestMetric({
      resourceId,
      cpu,
      memory,
      disk,
      hostname,
      agentVersion,
      collectedAt,
    });
    res.status(201).json({ success: true, data: { metric } });
  } catch (error) {
    next(error);
  }
};

const getMetrics = async (req, res, next) => {
  try {
    const { id: resourceId } = req.params;
    const { start, end, page = 1, limit = 50 } = req.query;
    const result = await monitoringService.getMetrics(resourceId, start, end, parseInt(page), parseInt(limit));
    res.json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
};

const agentIngest = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        success: false,
        error: { code: 'UNAUTHENTICATED', message: 'Agent token required' },
      });
    }

    const token = authHeader.split(' ')[1];
    const auth = await resourceService.authenticateAgent(token);
    if (!auth) {
      return res.status(401).json({
        success: false,
        error: { code: 'UNAUTHENTICATED', message: 'Invalid or revoked agent token' },
      });
    }

    const { resourceId } = auth;
    const { cpu, memory, disk, hostname, agentVersion, collectedAt } = req.body;

    const metric = await monitoringService.ingestMetric({
      resourceId,
      cpu,
      memory,
      disk,
      hostname,
      agentVersion,
      collectedAt,
    });

    res.status(201).json({ success: true, data: { metric } });
  } catch (error) {
    next(error);
  }
};

module.exports = { ingest, getMetrics, agentIngest };
