import express from 'express';
import { mergePdf, imageToPdf, compressPdf } from '../controllers/pdf.controller.js';
import { uploadPdf, uploadImage } from '../middlewares/upload.middleware.js';

const router = express.Router();

// POST /api/pdf/merge
router.post('/merge', uploadPdf.array('files', 50), mergePdf);

// POST /api/pdf/image-to-pdf
router.post('/image-to-pdf', uploadImage.array('files', 100), imageToPdf);

// POST /api/pdf/compress
router.post('/compress', uploadPdf.single('file'), compressPdf);

export default router;
