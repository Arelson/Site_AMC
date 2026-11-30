import express from "express";
import {createEvent, getAllEvents, getEventById, updateEvent, deleteEvent, registerForEvent, exportRegistrations} from '../controllers/EventController.js'
import { verifyToken } from '../middlewares/authmiddleware.js';
const router = express.Router();

router.get('/', getAllEvents);
router.get('/:id', getEventById);

router.post('/', verifyToken, createEvent);
router.put('/:id', verifyToken, updateEvent);
router.delete('/:id', verifyToken, deleteEvent);
router.post('/:id/register', registerForEvent);
router.get('/:id/export', verifyToken, exportRegistrations); // Rota do Admin

export default router;
