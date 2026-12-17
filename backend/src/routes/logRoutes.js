import express from 'express';
import { getActionsLog, cleanupLogs } from '../controllers/logController.js';
import { verifyToken, isAdmin } from '../middlewares/authmiddleware.js';

const router = express.Router();

router.get('/', verifyToken, getActionsLog);
router.delete('/cleanup', verifyToken, isAdmin, cleanupLogs);

export default router;
