import express from "express";
import {createEvent, getAllEvents, getEventById, updateEvent, deleteEvent, registerForEvent, exportRegistrations} from '../controllers/EventController.js'
import { verifyToken, isAdmin } from '../middlewares/authmiddleware.js';
const router = express.Router();

// Públicas
router.get('/', getAllEvents);
router.get('/:id', getEventById);
router.post('/:id/register', registerForEvent);

// Administração de eventos e dados pessoais dos inscritos: somente ADMIN
router.post('/', verifyToken, isAdmin, createEvent);
router.put('/:id', verifyToken, isAdmin, updateEvent);
router.delete('/:id', verifyToken, isAdmin, deleteEvent);
router.get('/:id/export', verifyToken, isAdmin, exportRegistrations);

export default router;
