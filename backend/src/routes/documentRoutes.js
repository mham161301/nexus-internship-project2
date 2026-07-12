const express = require('express');
const {
  uploadDocument,
  getMyDocuments,
  getDocumentById,
  signDocument,
  deleteDocument
} = require('../controllers/documentController');
const { protect } = require('../middleware/auth');
const upload = require('../config/upload');

const router = express.Router();

router.use(protect);
router.post('/upload', upload.single('file'), uploadDocument);
router.get('/', getMyDocuments);
router.get('/:id', getDocumentById);
router.post('/:id/sign', upload.single('signature'), signDocument);
router.delete('/:id', deleteDocument);

module.exports = router;
