import { pool } from "../config/db.js";

/** ---------- 权限检查 ---------- **/
async function checkLecturePermission(user, lectureId) {
    if (user.role === "admin") return true;

    if (user.role === "org") {
        const [rows] = await pool.query(`SELECT created_by FROM lectures WHERE id = ?`, [lectureId]);
        if (rows.length === 0) return false;
        return rows[0].created_by === user.id;
    }

    return false;
}

/** ---------- 简单校验工具（保底不崩） ---------- **/
function parseCapacity(capacity) {
    if (capacity === undefined || capacity === null || capacity === "") {
        return { ok: true, value: null }; // 允许不传（update 时）
    }
    const n = Number(capacity);
    if (!Number.isFinite(n) || !Number.isInteger(n) || n < 0) {
        return { ok: false, msg: "容量必须是 ≥0 的整数" };
    }
    return { ok: true, value: n };
}

function parseCategoryId(category_id) {
    if (category_id === undefined || category_id === null || category_id === "") {
        return { ok: true, value: null };
    }
    const n = Number(category_id);
    if (!Number.isFinite(n) || !Number.isInteger(n) || n <= 0) {
        return { ok: false, msg: "类别不合法" };
    }
    return { ok: true, value: n };
}

/**
 * GET /api/admin/lectures
 * ✅ 返回结构：{ page,pageSize,total,data }
 * ✅ 支持 keyword / status / 分页
 */
export async function adminListLectures(req, res) {
    try {
        const keyword = String(req.query.keyword || "").trim();
        const status = String(req.query.status || "all").trim();

        const page = Math.max(parseInt(req.query.page || "1", 10), 1);
        const pageSize = Math.min(Math.max(parseInt(req.query.pageSize || "10", 10), 1), 50);
        const offset = (page - 1) * pageSize;

        const statusFilter = status === "all" ? "" : status;

        const [countRows] = await pool.query(
            `
      SELECT COUNT(*) AS total
      FROM lectures l
      WHERE (? = '' OR l.title LIKE CONCAT('%', ?, '%') OR l.speaker LIKE CONCAT('%', ?, '%') OR l.organizer LIKE CONCAT('%', ?, '%'))
        AND (? = '' OR l.status = ?)
      `,
            [keyword, keyword, keyword, keyword, statusFilter, statusFilter]
        );

        const total = countRows[0]?.total ?? 0;

        const [rows] = await pool.query(
            `
      SELECT
        l.id, l.title, l.speaker, l.location, l.organizer,
        l.start_time, l.end_time, l.signup_deadline,
        l.capacity, l.status,
        l.category_id,
        IFNULL(c.name,'') AS category_name,
        u.username AS created_by_username,
        (
          SELECT COUNT(*)
          FROM reservations r
          WHERE r.lecture_id = l.id AND r.status='reserved'
        ) AS reserved_count
      FROM lectures l
      LEFT JOIN lecture_categories c ON c.id = l.category_id
      LEFT JOIN users u ON u.id = l.created_by
      WHERE (? = '' OR l.title LIKE CONCAT('%', ?, '%') OR l.speaker LIKE CONCAT('%', ?, '%') OR l.organizer LIKE CONCAT('%', ?, '%'))
        AND (? = '' OR l.status = ?)
      ORDER BY l.start_time DESC
      LIMIT ? OFFSET ?
      `,
            [keyword, keyword, keyword, keyword, statusFilter, statusFilter, pageSize, offset]
        );

        res.json({ page, pageSize, total, data: rows });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: "服务器异常" });
    }
}

/**
 * ✅ 你缺的就是这个：
 * GET /api/admin/lectures/:id
 */
export async function adminGetLecture(req, res) {
    try {
        const lectureId = Number(req.params.id);
        if (!lectureId || Number.isNaN(lectureId)) {
            return res.status(400).json({ message: "讲座ID不合法" });
        }

        const [rows] = await pool.query(
            `
      SELECT
        l.*,
        IFNULL(c.name,'') AS category_name
      FROM lectures l
      LEFT JOIN lecture_categories c ON c.id = l.category_id
      WHERE l.id = ?
      LIMIT 1
      `,
            [lectureId]
        );

        if (rows.length === 0) {
            return res.status(404).json({ message: "讲座不存在" });
        }

        res.json({ data: rows[0] });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: "服务器异常" });
    }
}

/**
 * POST /api/admin/lectures
 */
export async function createLecture(req, res) {
    try {
        const adminId = req.user.id;

        const {
            title,
            speaker,
            location,
            organizer,
            category_id,
            start_time,
            end_time,
            signup_deadline,
            capacity,
            description
        } = req.body || {};

        if (!title) return res.status(400).json({ message: "讲座标题不能为空" });
        if (!speaker) return res.status(400).json({ message: "主讲人不能为空" });
        if (!location) return res.status(400).json({ message: "地点不能为空" });
        if (!organizer) return res.status(400).json({ message: "发布机构不能为空" });

        const capParsed = parseCapacity(capacity);
        if (!capParsed.ok) return res.status(400).json({ message: capParsed.msg });

        const catParsed = parseCategoryId(category_id);
        if (!catParsed.ok) return res.status(400).json({ message: catParsed.msg });

        const [result] = await pool.query(
            `
      INSERT INTO lectures
      (title,speaker,location,organizer,category_id,start_time,end_time,signup_deadline,capacity,description,created_by,status)
      VALUES (?,?,?,?,?,?,?,?,?,?,?, 'draft')
      `,
            [
                title,
                speaker,
                location,
                organizer,
                catParsed.value,
                start_time,
                end_time,
                signup_deadline,
                capParsed.value ?? 0,
                description ?? null,
                adminId
            ]
        );

        res.json({ message: "创建成功", id: result.insertId });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: "服务器异常" });
    }
}

/**
 * PUT /api/admin/lectures/:id
 * ✅ 这里也做成“支持你前端传的字段”，避免编辑保存后丢字段
 */
export async function updateLecture(req, res) {
    try {
        const lectureId = Number(req.params.id);
        if (!lectureId || Number.isNaN(lectureId)) {
            return res.status(400).json({ message: "讲座ID不合法" });
        }

        const allowed = await checkLecturePermission(req.user, lectureId);
        if (!allowed) return res.status(403).json({ message: "没有权限操作该讲座" });

        const {
            title,
            speaker,
            location,
            organizer,
            category_id,
            start_time,
            end_time,
            signup_deadline,
            capacity,
            description
        } = req.body || {};

        const capParsed = parseCapacity(capacity);
        if (!capParsed.ok) return res.status(400).json({ message: capParsed.msg });

        const catParsed = parseCategoryId(category_id);
        if (!catParsed.ok) return res.status(400).json({ message: catParsed.msg });

        await pool.query(
            `
      UPDATE lectures
      SET
        title = COALESCE(?, title),
        speaker = COALESCE(?, speaker),
        location = COALESCE(?, location),
        organizer = COALESCE(?, organizer),
        category_id = COALESCE(?, category_id),
        start_time = COALESCE(?, start_time),
        end_time = COALESCE(?, end_time),
        signup_deadline = COALESCE(?, signup_deadline),
        capacity = COALESCE(?, capacity),
        description = COALESCE(?, description)
      WHERE id = ?
      `,
            [
                title ?? null,
                speaker ?? null,
                location ?? null,
                organizer ?? null,
                catParsed.value ?? null,
                start_time ?? null,
                end_time ?? null,
                signup_deadline ?? null,
                capParsed.value ?? null,
                description ?? null,
                lectureId
            ]
        );

        res.json({ message: "更新成功" });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: "服务器异常" });
    }
}

/**
 * PATCH /api/admin/lectures/:id/status
 */
export async function updateLectureStatus(req, res) {
    try {
        const lectureId = Number(req.params.id);
        if (!lectureId || Number.isNaN(lectureId)) {
            return res.status(400).json({ message: "讲座ID不合法" });
        }

        const allowed = await checkLecturePermission(req.user, lectureId);
        if (!allowed) return res.status(403).json({ message: "没有权限操作该讲座" });

        const { status } = req.body || {};
        const allowedSet = new Set(["draft", "published", "closed"]);
        if (!allowedSet.has(status)) {
            return res.status(400).json({ message: "讲座状态不合法（只能是 draft/published/closed）" });
        }

        await pool.query(`UPDATE lectures SET status=? WHERE id=?`, [status, lectureId]);
        res.json({ message: "状态更新成功" });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: "服务器异常" });
    }
}

/**
 * GET /api/admin/lectures/:id/reservations
 */
export async function lectureReservations(req, res) {
    try {
        const lectureId = Number(req.params.id);
        if (!lectureId || Number.isNaN(lectureId)) {
            return res.status(400).json({ message: "讲座ID不合法" });
        }

        const allowed = await checkLecturePermission(req.user, lectureId);
        if (!allowed) return res.status(403).json({ message: "没有权限查看预约名单" });

        const [rows] = await pool.query(
            `
      SELECT
        r.id AS reservation_id,
        r.status AS reservation_status,
        r.reserved_at,
        r.canceled_at,
        r.attended_at,
        u.id AS user_id,
        u.username,
        u.name,
        u.phone
      FROM reservations r
      JOIN users u ON u.id=r.user_id
      WHERE r.lecture_id=?
      ORDER BY r.reserved_at DESC
      `,
            [lectureId]
        );

        res.json({ data: rows });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: "服务器异常" });
    }
}

/**
 * POST /api/admin/lectures/:id/checkin
 */
export async function checkIn(req, res) {
    try {
        const lectureId = Number(req.params.id);
        if (!lectureId || Number.isNaN(lectureId)) {
            return res.status(400).json({ message: "讲座ID不合法" });
        }

        const allowed = await checkLecturePermission(req.user, lectureId);
        if (!allowed) return res.status(403).json({ message: "没有权限签到" });

        const { user_id } = req.body || {};
        if (!user_id) return res.status(400).json({ message: "缺少参数：user_id" });

        const [result] = await pool.query(
            `
      UPDATE reservations
      SET status='attended', attended_at=NOW()
      WHERE lecture_id=? AND user_id=? AND status='reserved'
      `,
            [lectureId, user_id]
        );

        if (result.affectedRows === 0) {
            return res.status(400).json({ message: "签到失败：该用户没有可签到的有效预约（可能已取消/已签到）" });
        }

        res.json({ message: "签到成功" });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: "服务器异常" });
    }
}

/**
 * POST /api/admin/lectures/:id/mark-no-show
 */
export async function markNoShow(req, res) {
    try {
        const lectureId = Number(req.params.id);
        if (!lectureId || Number.isNaN(lectureId)) {
            return res.status(400).json({ message: "讲座ID不合法" });
        }

        const allowed = await checkLecturePermission(req.user, lectureId);
        if (!allowed) return res.status(403).json({ message: "没有权限操作" });

        const [result] = await pool.query(
            `
      UPDATE reservations
      SET status='no_show'
      WHERE lecture_id=? AND status='reserved'
      `,
            [lectureId]
        );

        res.json({ message: "标记完成", affected: result.affectedRows });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: "服务器异常" });
    }
}