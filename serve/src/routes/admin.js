import express from "express";
import { authRequired, requireRole, requireRoles } from "../middleware/auth.js";

import {
    adminListLectures,
    adminGetLecture,
    createLecture,
    updateLecture,
    updateLectureStatus,
    lectureReservations,
    checkIn,
    markNoShow
} from "../controllers/adminLecturesController.js";

import {
    listOrgApplications,
    approveOrgApplication,
    rejectOrgApplication
} from "../controllers/orgApplicationsController.js";

const router = express.Router();

// ✅ 所有 /api/admin 都必须登录
router.use(authRequired);

/* ===========================
   讲座管理（admin + org 都能用）
=========================== */
router.get("/lectures", requireRoles(["admin", "org"]), adminListLectures);
router.get("/lectures/:id", requireRoles(["admin", "org"]), adminGetLecture);

router.post("/lectures", requireRoles(["admin", "org"]), createLecture);
router.put("/lectures/:id", requireRoles(["admin", "org"]), updateLecture);
router.patch("/lectures/:id/status", requireRoles(["admin", "org"]), updateLectureStatus);

router.get("/lectures/:id/reservations", requireRoles(["admin", "org"]), lectureReservations);
router.post("/lectures/:id/checkin", requireRoles(["admin", "org"]), checkIn);
router.post("/lectures/:id/mark-no-show", requireRoles(["admin", "org"]), markNoShow);

/* ===========================
   机构申请审核（只允许 admin）
=========================== */
router.get("/org-applications", requireRole("admin"), listOrgApplications);
router.post("/org-applications/:id/approve", requireRole("admin"), approveOrgApplication);
router.post("/org-applications/:id/reject", requireRole("admin"), rejectOrgApplication);

export default router;