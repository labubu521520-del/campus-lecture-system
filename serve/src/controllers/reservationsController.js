import { pool } from "../config/db.js";

export async function reserveLecture(req, res) {
    const userId = req.user.id;

    const lectureId = Number(req.params.id);
    if (!lectureId || Number.isNaN(lectureId)) {
        return res.status(400).json({ message: "无效的讲座ID" });
    }

    const conn = await pool.getConnection();

    try {
        await conn.beginTransaction();

        const [lectures] = await conn.query(
            `SELECT id, capacity, status, signup_deadline
             FROM lectures
             WHERE id = ?
             FOR UPDATE`,
            [lectureId]
        );

        if (lectures.length === 0) {
            await conn.rollback();
            return res.status(404).json({ message: "未找到该讲座" });
        }

        const lecture = lectures[0];

        if (lecture.status !== "published") {
            await conn.rollback();
            return res.status(400).json({ message: "讲座不开放预约" });
        }

        const deadline = new Date(lecture.signup_deadline).getTime();
        if (Date.now() > deadline) {
            await conn.rollback();
            return res.status(400).json({ message: "报名截止日期已过" });
        }

        // 注意：已签到 attended 也应该占用名额
        const [countRows] = await conn.query(
            `SELECT COUNT(*) AS reserved_count
             FROM reservations
             WHERE lecture_id = ?
               AND status IN ('reserved', 'attended')`,
            [lectureId]
        );

        if (Number(countRows[0].reserved_count) >= Number(lecture.capacity)) {
            await conn.rollback();
            return res.status(400).json({ message: "讲座已满" });
        }

        const [existingRows] = await conn.query(
            `SELECT id, status
             FROM reservations
             WHERE lecture_id = ? AND user_id = ?
             FOR UPDATE`,
            [lectureId, userId]
        );

        if (existingRows.length > 0) {
            const existing = existingRows[0];

            if (existing.status === "reserved") {
                await conn.rollback();
                return res.status(400).json({ message: "您已经预约了这场讲座" });
            }

            if (existing.status === "attended") {
                await conn.rollback();
                return res.status(400).json({ message: "您已经参加过这场讲座" });
            }

            // 如果之前取消过，允许重新预约
            await conn.query(
                `UPDATE reservations
                 SET status = 'reserved',
                     reserved_at = NOW(),
                     canceled_at = NULL,
                     attended_at = NULL
                 WHERE id = ?`,
                [existing.id]
            );

            await conn.commit();
            return res.json({ message: "预约成功" });
        }

        await conn.query(
            `INSERT INTO reservations (lecture_id, user_id, status, reserved_at)
             VALUES (?, ?, 'reserved', NOW())`,
            [lectureId, userId]
        );

        await conn.commit();
        return res.json({ message: "预约成功" });
    } catch (err) {
        await conn.rollback();

        if (String(err?.code) === "ER_DUP_ENTRY") {
            return res.status(400).json({ message: "您已经预约了这场讲座" });
        }

        console.error(err);
        return res.status(500).json({ message: "服务器错误", error: String(err) });
    } finally {
        conn.release();
    }
}

export async function cancelReservation(req, res) {
    const userId = req.user.id;

    const lectureId = Number(req.params.id);
    if (!lectureId || Number.isNaN(lectureId)) {
        return res.status(400).json({ message: "无效的讲座ID" });
    }

    try {
        const [result] = await pool.query(
            `UPDATE reservations
             SET status = 'canceled',
                 canceled_at = NOW()
             WHERE lecture_id = ?
               AND user_id = ?
               AND status = 'reserved'`,
            [lectureId, userId]
        );

        if (result.affectedRows === 0) {
            return res.status(400).json({ message: "没有可取消的有效预约" });
        }

        return res.json({ message: "取消预约成功" });
    } catch (err) {
        console.error(err);
        return res.status(500).json({ message: "服务器错误", error: String(err) });
    }
}

export async function myReservations(req, res) {
    const userId = req.user.id;

    try {
        const [rows] = await pool.query(
            `
            SELECT
                r.id AS reservation_id,
                r.status AS reservation_status,
                r.reserved_at,
                r.canceled_at,
                r.attended_at,
                l.id AS lecture_id,
                l.title,
                l.speaker,
                l.location,
                l.start_time,
                l.end_time,
                l.signup_deadline,
                l.status AS lecture_status
            FROM reservations r
            JOIN lectures l ON l.id = r.lecture_id
            WHERE r.user_id = ?
            ORDER BY r.reserved_at DESC
            `,
            [userId]
        );

        return res.json({ data: rows });
    } catch (err) {
        console.error(err);
        return res.status(500).json({ message: "服务器错误", error: String(err) });
    }
}