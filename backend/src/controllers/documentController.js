const path = require('path');
const fs = require('fs');
const Document = require('../models/Document');

// @route POST /api/documents/upload   (multipart/form-data, field: "file")
const uploadDocument = async (req, res) => {
  if (!req.file) return res.status(400).json({ message: 'No file uploaded' });

  const { title, sharedWith } = req.body;

  const doc = await Document.create({
    title: title || req.file.originalname,
    fileName: req.file.originalname,
    filePath: `/uploads/${req.file.filename}`,
    fileType: req.file.mimetype,
    fileSize: req.file.size,
    uploadedBy: req.user._id,
    sharedWith: sharedWith ? JSON.parse(sharedWith) : []
  });

  res.status(201).json(doc);
};

// @route GET /api/documents  - docs I uploaded or that are shared with me
const getMyDocuments = async (req, res) => {
  const docs = await Document.find({
    $or: [{ uploadedBy: req.user._id }, { sharedWith: req.user._id }]
  })
    .populate('uploadedBy', 'name email')
    .sort({ createdAt: -1 });

  res.json(docs);
};

// @route GET /api/documents/:id
const getDocumentById = async (req, res) => {
  const doc = await Document.findById(req.params.id).populate('uploadedBy', 'name email');
  if (!doc) return res.status(404).json({ message: 'Document not found' });

  const isAllowed =
    String(doc.uploadedBy._id) === String(req.user._id) ||
    doc.sharedWith.some((id) => String(id) === String(req.user._id));

  if (!isAllowed) return res.status(403).json({ message: 'Not authorized to view this document' });

  res.json(doc);
};

// @route POST /api/documents/:id/sign   (multipart/form-data, field: "signature")
const signDocument = async (req, res) => {
  const doc = await Document.findById(req.params.id);
  if (!doc) return res.status(404).json({ message: 'Document not found' });

  const isAllowed =
    String(doc.uploadedBy) === String(req.user._id) ||
    doc.sharedWith.some((id) => String(id) === String(req.user._id));
  if (!isAllowed) return res.status(403).json({ message: 'Not authorized to sign this document' });

  if (!req.file) return res.status(400).json({ message: 'Signature image is required' });

  doc.signature = {
    signedBy: req.user._id,
    signatureImagePath: `/uploads/${req.file.filename}`,
    signedAt: new Date()
  };
  doc.status = 'signed';
  await doc.save();

  res.json(doc);
};

// @route DELETE /api/documents/:id
const deleteDocument = async (req, res) => {
  const doc = await Document.findById(req.params.id);
  if (!doc) return res.status(404).json({ message: 'Document not found' });

  if (String(doc.uploadedBy) !== String(req.user._id)) {
    return res.status(403).json({ message: 'Only the uploader can delete this document' });
  }

  const filePath = path.join(__dirname, '../../', doc.filePath);
  fs.unlink(filePath, () => {}); // best-effort cleanup, ignore errors

  await doc.deleteOne();
  res.json({ message: 'Document deleted' });
};

module.exports = { uploadDocument, getMyDocuments, getDocumentById, signDocument, deleteDocument };
