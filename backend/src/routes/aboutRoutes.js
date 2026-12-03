import { Router } from 'express';
import { verifyToken, isAdmin } from '../middlewares/authmiddleware.js';
import {
  getAboutData,
  upsertAboutTexts,
  addBoardMember,
  updateBoardMember,
  removeBoardMember,
  addAboutDocument,
  updateAboutDocument,
  removeAboutDocument,
} from '../controllers/aboutController.js';

const router = Router();

// Rota pública para a página "Sobre a Academia"
router.get('/', getAboutData);

// Textos institucionais (Ata, Missão, Visão, Gestão)
router.put('/', verifyToken, isAdmin, upsertAboutTexts);

// Gestão dinâmica das Diretorias e Conselho Fiscal
router.post('/board', verifyToken, isAdmin, addBoardMember);
router.patch('/board/:id', verifyToken, isAdmin, updateBoardMember);
router.delete('/board/:id', verifyToken, isAdmin, removeBoardMember);

// Gestão dinâmica dos Documentos Institucionais (Estatuto, Regimento, etc.)
router.post('/documents', verifyToken, isAdmin, addAboutDocument);
router.patch('/documents/:id', verifyToken, isAdmin, updateAboutDocument);
router.delete('/documents/:id', verifyToken, isAdmin, removeAboutDocument);

export default router;import { Router } from 'express';
import { verifyToken, isAdmin } from '../middlewares/authMiddleware.js';
import {
  getAboutData,
  upsertAboutTexts,
  addBoardMember,
  updateBoardMember,
  removeBoardMember,
  addAboutDocument,
  updateAboutDocument,
  removeAboutDocument,
} from '../controllers/aboutController.js';

const router = Router();

// Rota pública para a página "Sobre a Academia"
router.get('/', getAboutData);

// Textos institucionais (Ata, Missão, Visão, Gestão)
router.put('/', verifyToken, isAdmin, upsertAboutTexts);

// Gestão dinâmica das Diretorias e Conselho Fiscal
router.post('/board', verifyToken, isAdmin, addBoardMember);
router.patch('/board/:id', verifyToken, isAdmin, updateBoardMember);
router.delete('/board/:id', verifyToken, isAdmin, removeBoardMember);

// Gestão dinâmica dos Documentos Institucionais (Estatuto, Regimento, etc.)
router.post('/documents', verifyToken, isAdmin, addAboutDocument);
router.patch('/documents/:id', verifyToken, isAdmin, updateAboutDocument);
router.delete('/documents/:id', verifyToken, isAdmin, removeAboutDocument);

export default router;