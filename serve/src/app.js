import express from "express";
import cors from "cors";
import dotenv from "dotenv";

import authRouter from "./routes/auth.js";
import lecturesRouter from "./routes/lectures.js";
import reservationsRouter from "./routes/reservations.js";
import adminRouter from "./routes/admin.js";
import adminStatsRouter from "./routes/adminStats.js";

// 新增：机构申请路由
import orgApplicationsRouter from "./routes/orgApplications.js";

dotenv.config();

const app = express();

app.use(cors());
app.use(express.json());

app.get("/api/health", (req, res) => {
    res.json({ message: "ok" });
});

// auth
app.use("/api/auth", authRouter);

// lectures
app.use("/api/lectures", lecturesRouter);

// reservations (JWT protected)
app.use("/api", reservationsRouter);

// admin (JWT + admin role)
app.use("/api/admin", adminRouter);

// admin stats
app.use("/api/admin/stats", adminStatsRouter);

// 新增：机构申请
app.use("/api/org", orgApplicationsRouter);

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
    console.log(`Server running at http://localhost:${PORT}`);
});