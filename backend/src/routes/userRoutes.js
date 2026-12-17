import express from "express";
import { getAllUsers, getUserById } from "../controllers/userController.js";
import { verifyToken, isAdmin } from "../middlewares/authmiddleware.js";

const router = express.Router();

router.use(verifyToken);

// Lista de usuários (com e-mails): somente administradores
router.get('/', isAdmin, getAllUsers);
router.get('/me/:id', getUserById);

export default router;
