import User from "../models/User.js";
import jwt from "jsonwebtoken";

export async function authenticate(token) {
    const { userId } = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(userId).select("-password");
    if (!user) throw new Error("Unknown user");
    return user;
}

export async function protectRoute(req, res, next) {
    try {
        req.user = await authenticate(req.headers.token);
        next();
    } catch {
        res.status(401).json({ success: false, message: "Please sign in again." });
    }
}
