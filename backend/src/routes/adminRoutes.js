import express from "express";
import { generateInviteCode, getInvites, deleteInvite, updateUser, getAllPostsAdmin, updatePostStatusAdmin, deletePostAdmin, criarMembroAdmin, atualizarMembroAdmin, deleteMember, getMe } from "../controllers/adminController.js";
import { verifyToken, isAdmin} from "../middlewares/authmiddleware.js";
import { uploadAvatar } from "../middlewares/uploadMiddleware.js";

const router = express.Router();

// Todas as rotas abaixo exigem token válido E papel ADMIN (checado no banco)
router.use(verifyToken);
router.use(isAdmin);

router.post('/invites', generateInviteCode);
router.get('/invites', getInvites);
router.delete('/invites/:id', deleteInvite);
router.patch('/update', uploadAvatar.single('foto'), updateUser);
router.get('/posts', getAllPostsAdmin);
router.patch('/posts/:id/status', updatePostStatusAdmin);
router.delete('/posts/:id', deletePostAdmin);
router.post('/members', uploadAvatar.single('foto'), criarMembroAdmin);
router.patch('/members/:id', uploadAvatar.single('foto'), atualizarMembroAdmin);
router.delete('/member/:id', deleteMember);
router.get('/me', getMe);

export default router;
