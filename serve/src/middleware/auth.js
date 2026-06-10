import jwt from "jsonwebtoken";
import dotenv from "dotenv";

dotenv.config();

export function authRequired(req, res, next) {
    const auth = req.header("Authorization") || "";
    const [type, token] = auth.split(" ");

    if (type !== "Bearer" || !token) {
        return res.status(401).json({ message: "Missing or invalid Authorization header" });
    }

    try {
        const payload = jwt.verify(token, process.env.JWT_SECRET);
        req.user = payload; // { id, role, username }
        return next();
    } catch {
        // 这里建议返回 token 无效，而不是“账号或密码错误”
        return res.status(401).json({ message: "Invalid or expired token" });
    }
}

// 原来的单角色保留（兼容你旧代码）
export function requireRole(role) {
    return (req, res, next) => {
        if (!req.user) return res.status(401).json({ message: "Unauthorized" });
        if (req.user.role !== role) return res.status(403).json({ message: "Forbidden" });
        return next();
    };
}

// ✅ 新增：多角色允许
export function requireRoles(roles = []) {
    const allow = new Set(roles);
    return (req, res, next) => {
        if (!req.user) return res.status(401).json({ message: "Unauthorized" });
        if (!allow.has(req.user.role)) return res.status(403).json({ message: "Forbidden" });
        return next();
    };
}