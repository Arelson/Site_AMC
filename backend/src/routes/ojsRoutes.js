import express from "express";
import {
  listarArtigosOjs,
  listarRevistasOjs,
  getJournalInfo,
} from "../controllers/ojsController.js";

const router = express.Router();

router.get("/articles", listarArtigosOjs);
router.get("/journals", listarRevistasOjs);
router.get("/journal", getJournalInfo);

export default router;

