import { pool } from "../config/db.js";

export async function listLectures(req, res) {
  try {
    const keyword = (req.query.keyword || "").trim();
    const status = (req.query.status || "published").trim();
    const page = Math.max(parseInt(req.query.page || "1", 10), 1);
    const pageSize = Math.min(Math.max(parseInt(req.query.pageSize || "10", 10), 1), 50);
    const offset = (page - 1) * pageSize;

    const statusFilter = status === "all" ? "" : status;

    const [countRows] = await pool.query(
      `
      SELECT COUNT(*) AS total
      FROM lectures l
      WHERE (
        ? = '' 
        OR l.title LIKE CONCAT('%', ?, '%') 
        OR l.speaker LIKE CONCAT('%', ?, '%')
        OR l.organizer LIKE CONCAT('%', ?, '%')
      )
      AND (? = '' OR l.status = ?)
      `,
      [keyword, keyword, keyword, keyword, statusFilter, statusFilter]
    );

    const total = countRows[0]?.total ?? 0;

    const [rows] = await pool.query(
      `
      SELECT 
        l.id, 
        l.title, 
        l.speaker, 
        l.location,
        l.organizer,
        l.start_time, 
        l.end_time, 
        l.signup_deadline,
        l.capacity, 
        l.status,
        IFNULL(c.name, '') AS category_name,
        (
          SELECT COUNT(*)
          FROM reservations r
          WHERE r.lecture_id = l.id
            AND r.status IN ('reserved', 'attended')
        ) AS reserved_count
      FROM lectures l
      LEFT JOIN lecture_categories c ON c.id = l.category_id
      WHERE (
        ? = '' 
        OR l.title LIKE CONCAT('%', ?, '%') 
        OR l.speaker LIKE CONCAT('%', ?, '%')
        OR l.organizer LIKE CONCAT('%', ?, '%')
      )
      AND (? = '' OR l.status = ?)
      ORDER BY l.start_time DESC
      LIMIT ? OFFSET ?
      `,
      [keyword, keyword, keyword, keyword, statusFilter, statusFilter, pageSize, offset]
    );

    res.json({ page, pageSize, total, data: rows });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "服务器异常，请稍后再试" });
  }
}