import express from "express";
import { listarArtigosOjs, getJournalInfo } from "../controllers/ojsController.js";

const router = express.Router();

router.get("/articles", listarArtigosOjs);
router.get("/journal", getJournalInfo);

export default router;
