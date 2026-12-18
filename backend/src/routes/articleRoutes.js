import express from "express";
import { criarArtigo, listarArtigos, getArtigoById, updateArticle, deleteArticle } from '../controllers/articleController.js';
import { verifyToken } from '../middlewares/authmiddleware.js';
import { uploadArticle } from '../middlewares/uploadMiddleware.js';

const router = express.Router();

const uploadArtigoFields = uploadArticle.fields([
  { name: 'pdf', maxCount: 1 },
  { name: 'banner', maxCount: 1 },
]);

router.post('/', verifyToken, uploadArtigoFields, criarArtigo);
router.put('/:id', verifyToken, uploadArtigoFields, updateArticle);
router.get("/reader", listarArtigos);
router.get('/:id', getArtigoById);
router.delete('/:id', verifyToken, deleteArticle);


export default router;
