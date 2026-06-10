import express from "express";
import { register, login, resetPassword } from "../controllers/authController.js";

const router = express.Router();

router.post("/register", register);
router.post("/login", login);

// µÇÂ¼Ò³ÖØÖÃÃÜÂë£ºÕËºÅ + ÊÖ»úºÅ + ĞÂÃÜÂë
router.put("/reset-password", resetPassword);

export default router;