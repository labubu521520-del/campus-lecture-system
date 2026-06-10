import express from "express";
import { authRequired } from "../middleware/auth.js";
import { reserveLecture, cancelReservation, myReservations } from "../controllers/reservationsController.js";

const router = express.Router();

router.get("/me/reservations", authRequired, myReservations);
router.post("/lectures/:id/reserve", authRequired, reserveLecture);
router.post("/lectures/:id/cancel", authRequired, cancelReservation);

export default router;