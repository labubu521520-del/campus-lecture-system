import express from "express";
import { authRequired, requireRole } from "../middleware/auth.js";
import {
  hotLectures,
  attendanceRate,
  attendanceByLecture,
  categoryStats
} from "../controllers/adminStatsController.js";

const router = express.Router();
router.use(authRequired, requireRole("admin"));

router.get("/hot-lectures", hotLectures);
router.get("/attendance-rate", attendanceRate);
router.get("/attendance-by-lecture", attendanceByLecture);
router.get("/category", categoryStats);

export default router;