const mongoose = require('mongoose');

const documentSchema = new mongoose.Schema(
  {
    title: { type: String, required: true },
    fileName: { type: String, required: true },
    filePath: { type: String, required: true },
    fileType: { type: String },
    fileSize: { type: Number },
    uploadedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    sharedWith: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    version: { type: Number, default: 1 },
    status: {
      type: String,
      enum: ['draft', 'pending_signature', 'signed', 'archived'],
      default: 'draft'
    },
    signature: {
      signedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
      signatureImagePath: String,
      signedAt: Date
    }
  },
  { timestamps: true }
);

module.exports = mongoose.model('Document', documentSchema);
