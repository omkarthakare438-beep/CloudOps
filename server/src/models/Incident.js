const mongoose = require('mongoose');

const incidentSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    description: { type: String, trim: true },
    priority: { type: String, enum: ['low', 'medium', 'high', 'critical'], default: 'medium' },
    status: { type: String, enum: ['Open', 'Acknowledged', 'In Progress', 'Resolved', 'Closed'], default: 'Open' },
    resource: { type: mongoose.Schema.Types.ObjectId, ref: 'Resource' },
    alert: { type: mongoose.Schema.Types.ObjectId, ref: 'Alert' },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    assignee: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    resolutionNotes: { type: String, trim: true },
    resolvedAt: { type: Date },
    closedAt: { type: Date },
  },
  { timestamps: true }
);

incidentSchema.index({ status: 1 });
incidentSchema.index({ createdBy: 1 });
incidentSchema.index({ resource: 1 });

const VALID_TRANSITIONS = {
  Open: ['Acknowledged', 'In Progress', 'Resolved', 'Closed'],
  Acknowledged: ['In Progress', 'Resolved', 'Closed'],
  'In Progress': ['Resolved', 'Closed'],
  Resolved: ['Open', 'Closed'],
  Closed: [],
};

incidentSchema.statics.isValidTransition = (from, to) => {
  return VALID_TRANSITIONS[from] && VALID_TRANSITIONS[from].includes(to);
};

module.exports = mongoose.model('Incident', incidentSchema);
