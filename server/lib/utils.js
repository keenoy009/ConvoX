import jwt from "jsonwebtoken";

// Sessions last a week; the client signs out on the next 401.
export function generateToken(userId) {
    return jwt.sign({ userId }, process.env.JWT_SECRET, { expiresIn: "7d" });
}
