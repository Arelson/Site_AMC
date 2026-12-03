import express from 'express';
import { createDocs, listDocuments, deleteDocs } from '../controllers/PublicDocsController.js';
import { verifyToken, isAdmin } from '../middlewares/authmiddleware.js'; // Ajuste conforme seu middleware
import { uploadDocument } from '../middlewares/uploadMiddleware.js';

const router = express.Router();
// 1. Rotas Públicas Fixas
router.get('/', listDocuments);

router.post(
  "/",
  verifyToken,
  isAdmin,
  uploadDocument.single("arquivo"),
  createDocs,
);
router.delete("/:id", verifyToken, isAdmin, deleteDocs);

export default router;