import express from "express";
import {
  createEvent,
  getAllEvents,
  getEventById,
  updateEvent,
  deleteEvent,
  registerForEvent,
  getEventRegistrations,
  exportRegistrations,
  exportRegistrationsPdf,
} from '../controllers/EventController.js';
import { verifyToken, isAdmin } from '../middlewares/authmiddleware.js';
import { uploadEventBanner } from '../middlewares/uploadMiddleware.js';

const router = express.Router();

// Públicas
router.get('/', getAllEvents);
router.get('/:id', getEventById);
router.post('/:id/register', registerForEvent);

// Administração de eventos e dados pessoais dos inscritos: somente ADMIN
router.post('/', verifyToken, isAdmin, uploadEventBanner.single('banner'), createEvent);
router.put('/:id', verifyToken, isAdmin, uploadEventBanner.single('banner'), updateEvent);
router.delete('/:id', verifyToken, isAdmin, deleteEvent);
router.get('/:id/registrations', verifyToken, isAdmin, getEventRegistrations);
router.get('/:id/export', verifyToken, isAdmin, exportRegistrations);
router.get('/:id/export/pdf', verifyToken, isAdmin, exportRegistrationsPdf);

export default router;
