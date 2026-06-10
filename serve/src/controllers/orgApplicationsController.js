import { pool } from "../config/db.js";
import bcrypt from "bcrypt";

/**
 * POST /api/org/apply
 * 机构提交申请
 */
export async function createOrgApplication(req, res) {
    try {
        const {
            org_name,
            department,
            contact_name,
            contact_phone,
            contact_email,
            description
        } = req.body || {};

        if (!org_name) {
            return res.status(400).json({ message: "机构名称不能为空" });
        }

        if (!contact_name) {
            return res.status(400).json({ message: "联系人不能为空" });
        }

        if (!contact_phone) {
            return res.status(400).json({ message: "联系电话不能为空" });
        }

        if (!contact_email) {
            return res.status(400).json({ message: "联系邮箱不能为空" });
        }

        const [result] = await pool.query(
            `INSERT INTO org_applications
            (org_name, department, contact_name, contact_phone, contact_email, description)
            VALUES (?, ?, ?, ?, ?, ?)`,
            [
                org_name,
                department || null,
                contact_name,
                contact_phone,
                contact_email,
                description || null
            ]
        );

        res.json({
            message: "申请提交成功，请等待管理员审核",
            id: result.insertId
        });

    } catch (err) {
        console.error(err);
        res.status(500).json({ message: "服务器异常，请稍后再试" });
    }
}


/**
 * GET /api/admin/org-applications
 * 管理员查看申请列表
 */
export async function listOrgApplications(req, res) {
    try {

        const [rows] = await pool.query(
            `SELECT *
             FROM org_applications
             ORDER BY created_at DESC`
        );

        res.json({ data: rows });

    } catch (err) {
        console.error(err);
        res.status(500).json({ message: "服务器异常" });
    }
}


/**
 * POST /api/admin/org-applications/:id/approve
 * 管理员通过申请
 */
export async function approveOrgApplication(req, res) {
    try {

        const id = Number(req.params.id);

        const [rows] = await pool.query(
            `SELECT * FROM org_applications WHERE id = ?`,
            [id]
        );

        if (rows.length === 0) {
            return res.status(404).json({ message: "申请不存在" });
        }

        const app = rows[0];

        if (app.status !== "pending") {
            return res.status(400).json({ message: "该申请已处理" });
        }

        // 自动生成机构账号
        const username = `org_${Date.now()}`;
        const password = Math.random().toString(36).slice(-8);

        const passwordHash = await bcrypt.hash(password, 10);

        await pool.query(
            `INSERT INTO users
            (username, password_hash, role, name, phone)
            VALUES (?, ?, 'org', ?, ?)`,
            [
                username,
                passwordHash,
                app.org_name,
                app.contact_phone
            ]
        );

        await pool.query(
            `UPDATE org_applications
             SET status='approved',
             reviewed_by=?,
             reviewed_at=NOW()
             WHERE id=?`,
            [req.user.id, id]
        );

        res.json({
            message: "机构申请已通过",
            account: username,
            password: password
        });

    } catch (err) {
        console.error(err);
        res.status(500).json({ message: "服务器异常" });
    }
}


/**
 * POST /api/admin/org-applications/:id/reject
 * 驳回申请
 */
export async function rejectOrgApplication(req, res) {
    try {

        const id = Number(req.params.id);

        await pool.query(
            `UPDATE org_applications
             SET status='rejected',
             reviewed_by=?,
             reviewed_at=NOW()
             WHERE id=?`,
            [req.user.id, id]
        );

        res.json({ message: "申请已驳回" });

    } catch (err) {
        console.error(err);
        res.status(500).json({ message: "服务器异常" });
    }
}