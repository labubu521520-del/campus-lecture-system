import express from "express";
import { authRequired, requireRole } from "../middleware/auth.js";

import {
    createOrgApplication
} from "../controllers/orgApplicationsController.js";

const router = express.Router();

/**
 * 机构提交申请
 * 不需要登录
 */
router.post("/apply", createOrgApplication);

export default router;