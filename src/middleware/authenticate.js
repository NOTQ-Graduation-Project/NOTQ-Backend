import jwt from "jsonwebtoken";
import { env } from "../config/env.js";

export function authenticate(req, res, next) {
    const authorization = req.get("authorization");

    if (!authorization?.startsWith("Bearer ")) {
        return res.status(401).json({
            error: "Missing or invalid access token",
        });
    }

    const token = authorization.slice(7).trim();

    if (!token) {
        return res.status(401).json({
            error: "Missing or invalid access token",
        });
    }

    try {
        const payload = jwt.verify(token, env.JWT_SECRET);

        if (
            typeof payload === "string" ||
            typeof payload.sub !== "string"
        ) {
            return res.status(401).json({
                error: "Invalid access token",
            });
        }

        req.user = {
            id: payload.sub,
        };

        return next();
    } catch {
        return res.status(401).json({
            error: "Invalid or expired access token",
        });
    }
}