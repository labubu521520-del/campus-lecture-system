import express from "express";
import { listLectures } from "../controllers/lecturesController.js";

const router = express.Router();

router.get("/", listLectures);

export default router;