const mongoose = require('mongoose');

const agentCredentialSchema = new mongoose.Schema(
  {
    resource: { type: mongoose.Schema.Types.ObjectId, ref: 'Resource', required: true },
    tokenHash: { type: String, required: true },
    status: { type: String, enum: ['active', 'revoked'], default: 'active' },
    lastUsedAt: { type: Date },
  },
  { timestamps: true }
);

agentCredentialSchema.index({ resource: 1, status: 1 });
agentCredentialSchema.index({ tokenHash: 1 });

module.exports = mongoose.model('AgentCredential', agentCredentialSchema);
