import { pool } from "../config/db.js";

/**
 * GET /api/admin/stats/hot-lectures
 * 热门讲座 Top10（按“有效预约人数”排序）
 * 有效预约人数 = reserved + attended + no_show（不包含 canceled）
 * ? 已结束/已关闭讲座也会统计（因为不筛选 lectures 状态）
 */
export async function hotLectures(req, res) {
  try {
    const [rows] = await pool.query(`
      SELECT 
        l.id,
        l.title,
        SUM(CASE WHEN r.status IN ('reserved','attended','no_show') THEN 1 ELSE 0 END) AS booking_count
      FROM lectures l
      LEFT JOIN reservations r ON r.lecture_id = l.id
      GROUP BY l.id
      ORDER BY booking_count DESC
      LIMIT 10
    `);

    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
}

/**
 * GET /api/admin/stats/attendance-rate
 * 全局出勤率：attended / (reserved+attended+no_show)
 */
export async function attendanceRate(req, res) {
  try {
    const [bookedRows] = await pool.query(`
      SELECT COUNT(*) AS total
      FROM reservations
      WHERE status IN ('reserved', 'attended', 'no_show')
    `);

    const [attendedRows] = await pool.query(`
      SELECT COUNT(*) AS total
      FROM reservations
      WHERE status = 'attended'
    `);

    const booked = bookedRows[0].total;
    const attended = attendedRows[0].total;
    const rate = booked === 0 ? 0 : ((attended / booked) * 100).toFixed(2);

    res.json({ booked, attended, rate: Number(rate) });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
}

/**
 * ? 新增：每场讲座出勤率（表格用）
 * GET /api/admin/stats/attendance-by-lecture
 * 返回最近50场讲座：booked/attended/rate
 */
export async function attendanceByLecture(req, res) {
  try {
    const [rows] = await pool.query(`
      SELECT
        l.id,
        l.title,
        l.start_time,
        l.end_time,
        SUM(CASE WHEN r.status IN ('reserved','attended','no_show') THEN 1 ELSE 0 END) AS booked_count,
        SUM(CASE WHEN r.status = 'attended' THEN 1 ELSE 0 END) AS attended_count,
        ROUND(
          CASE 
            WHEN SUM(CASE WHEN r.status IN ('reserved','attended','no_show') THEN 1 ELSE 0 END) = 0 THEN 0
            ELSE (SUM(CASE WHEN r.status = 'attended' THEN 1 ELSE 0 END) / 
                  SUM(CASE WHEN r.status IN ('reserved','attended','no_show') THEN 1 ELSE 0 END) * 100)
          END
        , 2) AS attendance_rate
      FROM lectures l
      LEFT JOIN reservations r ON r.lecture_id = l.id
      GROUP BY l.id
      ORDER BY l.start_time DESC
      LIMIT 50
    `);

    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
}

/**
 * GET /api/admin/stats/category
 * 分类统计（保持不变）
 */
export async function categoryStats(req, res) {
  try {
    const [rows] = await pool.query(`
      SELECT 
        c.name AS category,
        COUNT(l.id) AS lecture_count
      FROM lecture_categories c
      LEFT JOIN lectures l ON l.category_id = c.id
      GROUP BY c.id
      ORDER BY lecture_count DESC
    `);

    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
}