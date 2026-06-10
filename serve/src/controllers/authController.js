import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import dotenv from "dotenv";
import { pool } from "../config/db.js";

dotenv.config();

function signToken(user) {
    return jwt.sign(
        { id: user.id, role: user.role, username: user.username },
        process.env.JWT_SECRET,
        { expiresIn: "7d" }
    );
}

// 简单手机号校验：中国大陆 11 位，1开头
function isValidCNPhone(phone) {
    return /^1\d{10}$/.test(String(phone || "").trim());
}

// 学号检验
function isValidStudentNo(username) {
    return /^[A-Za-z0-9_]{6,20}$/.test(String(username || "").trim());
}

// POST /api/auth/register  (学生注册)
export async function register(req, res) {
    try {
        const {
            username,
            password,
            class_name,
            phone,
            name = null
        } = req.body || {};

        const u = String(username || "").trim();
        const p = String(password || "");
        const c = String(class_name || "").trim();
        const ph = String(phone || "").trim();

        // 1) 必填校验
        if (!u) return res.status(400).json({ message: "学号不能为空" });
        if (!c) return res.status(400).json({ message: "班级不能为空" });
        if (!ph) return res.status(400).json({ message: "手机号不能为空" });
        if (!p) return res.status(400).json({ message: "密码不能为空" });

        // 2) 格式校验
        if (!isValidStudentNo(u)) {
            return res.status(400).json({ message: "学号格式不正确（建议6~20位字母/数字/下划线）" });
        }
        if (!isValidCNPhone(ph)) {
            return res.status(400).json({ message: "手机号格式不正确（需为11位数字且以1开头）" });
        }
        if (p.length < 6) {
            return res.status(400).json({ message: "密码至少6位" });
        }
        if (c.length > 50) {
            return res.status(400).json({ message: "班级名称过长（最多50字）" });
        }
        if (name && String(name).trim().length > 50) {
            return res.status(400).json({ message: "姓名过长（最多50字）" });
        }

        // 3) 提前查重（更友好提示）
        // 学号是否已注册
        const [uRows] = await pool.query(
            `SELECT id FROM users WHERE username = ? LIMIT 1`,
            [u]
        );
        if (uRows.length > 0) {
            return res.status(400).json({ message: "该学号已注册，请直接登录" });
        }

        // 手机号是否已注册
        const [pRows] = await pool.query(
            `SELECT id FROM users WHERE phone = ? LIMIT 1`,
            [ph]
        );
        if (pRows.length > 0) {
            return res.status(400).json({ message: "该手机号已被注册，请更换手机号" });
        }

        // 4) 入库
        const passwordHash = await bcrypt.hash(p, 10);

        const [result] = await pool.query(
            `INSERT INTO users (username, password_hash, role, name, class_name, phone)
       VALUES (?, ?, 'student', ?, ?, ?)`,
            [u, passwordHash, name ? String(name).trim() : null, c, ph]
        );

        const user = { id: result.insertId, username: u, role: "student" };
        const token = signToken(user);

        return res.json({ message: "注册成功", token, user });
    } catch (err) {
        // 兜底：唯一索引冲突（防并发）
        if (String(err?.code) === "ER_DUP_ENTRY") {
            const msg = String(err?.sqlMessage || "");
            // 根据报错里包含的索引名判断（索引名按你库里实际为准）
            if (msg.includes("username")) return res.status(400).json({ message: "该学号已注册，请直接登录" });
            if (msg.includes("phone")) return res.status(400).json({ message: "该手机号已被注册，请更换手机号" });
            return res.status(400).json({ message: "注册信息重复，请检查学号/手机号" });
        }
        console.error(err);
        return res.status(500).json({ message: "服务器错误，请稍后再试", error: String(err) });
    }
}

// POST /api/auth/login (学生/管理员登录)
export async function login(req, res) {
    try {
        const { username, password } = req.body || {};
        const u = String(username || "").trim();
        const p = String(password || "");

        if (!u || !p) {
            return res.status(400).json({ message: "请输入账号和密码" });
        }

        const [rows] = await pool.query(
            `SELECT id, username, password_hash, role, status
       FROM users
       WHERE username = ?
       LIMIT 1`,
            [u]
        );

        // 账号不存在
        if (rows.length === 0) {
            return res.status(400).json({ message: "账号或密码错误，请重新输入" });
        }

        const userRow = rows[0];

        // 账号被禁用
        if (userRow.status === 0) {
            return res.status(403).json({ message: "该账号已被禁用，请联系管理员" });
        }

        const ok = await bcrypt.compare(p, userRow.password_hash);
        if (!ok) {
            return res.status(400).json({ message: "账号或密码错误，请重新输入" });
        }

        const user = { id: userRow.id, username: userRow.username, role: userRow.role };
        const token = signToken(user);

        return res.json({ message: "登录成功", token, user });
    } catch (err) {
        console.error(err);
        return res.status(500).json({ message: "服务器错误，请稍后再试", error: String(err) });
    }
}
// PUT /api/auth/reset-password
// 登录页重置密码：通过账号 + 手机号验证身份
export async function resetPassword(req, res) {
    try {
        const { username, phone, newPassword, confirmPassword } = req.body || {};

        const u = String(username || "").trim();
        const ph = String(phone || "").trim();
        const newP = String(newPassword || "");
        const confirmP = String(confirmPassword || "");

        // 1. 必填校验
        if (!u || !ph || !newP || !confirmP) {
            return res.status(400).json({ message: "请完整填写重置密码信息" });
        }

        // 2. 手机号校验
        if (!isValidCNPhone(ph)) {
            return res.status(400).json({ message: "手机号格式不正确" });
        }

        // 3. 新密码校验
        if (newP.length < 6) {
            return res.status(400).json({ message: "新密码至少6位" });
        }

        if (newP !== confirmP) {
            return res.status(400).json({ message: "两次输入的新密码不一致" });
        }

        // 4. 查询账号和手机号是否匹配
        const [rows] = await pool.query(
            `
            SELECT id, username, phone
            FROM users
            WHERE username = ? AND phone = ?
            LIMIT 1
            `,
            [u, ph]
        );

        if (rows.length === 0) {
            return res.status(400).json({ message: "账号或手机号不匹配，无法重置密码" });
        }

        // 5. 加密新密码并更新
        const passwordHash = await bcrypt.hash(newP, 10);

        await pool.query(
            `
            UPDATE users
            SET password_hash = ?
            WHERE id = ?
            `,
            [passwordHash, rows[0].id]
        );

        return res.json({ message: "密码重置成功，请使用新密码登录" });
    } catch (err) {
        console.error("resetPassword error:", err);
        return res.status(500).json({ message: "服务器错误，请稍后再试", error: String(err) });
    }
}