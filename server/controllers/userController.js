import { generateToken } from "../lib/utils.js";
import User from "../models/User.js";
import bcrypt from "bcryptjs";
import { storeImage } from "../lib/cloudinary.js";

export async function signup(req, res) {
    const { fullName, email, password, bio } = req.body || {};
    if (![fullName, email, password, bio].every(value => typeof value === "string" && value.trim())) {
        return res.status(400).json({ success: false, message: "Enter your name, email, password and bio." });
    }
    if (password.length < 6) {
        return res.status(400).json({ success: false, message: "Use at least 6 characters for your password." });
    }
    try {
        const user = await User.create({
            fullName: fullName.trim(), email: email.trim(),
            password: await bcrypt.hash(password, 10), bio: bio.trim(),
        });
        req.app.get("io").emit("usersChanged");
        res.status(201).json({ success: true, user, token: generateToken(user._id), message: "Account created" });
    } catch (error) {
        if (error.code !== 11000) throw error;
        res.status(409).json({ success: false, message: "Account already exists." });
    }
}

export async function login(req, res) {
    const { email, password } = req.body || {};
    const user = typeof email === "string" && await User.findOne({ email: email.trim() });
    if (!user || typeof password !== "string" || !await bcrypt.compare(password, user.password)) {
        return res.status(401).json({ success: false, message: "Incorrect email or password." });
    }
    res.json({ success: true, user, token: generateToken(user._id), message: "Login successful" });
}

export function checkAuth(req, res) {
    res.json({ success: true, user: req.user });
}

export async function updateProfile(req, res) {
    const { profilePic, bio, fullName } = req.body || {};
    if (typeof fullName !== "string" || !fullName.trim() || typeof bio !== "string") {
        return res.status(400).json({ success: false, message: "Enter your name and bio." });
    }
    const updates = { fullName: fullName.trim(), bio: bio.trim() };
    if (profilePic) updates.profilePic = await storeImage(profilePic);
    const user = await User.findByIdAndUpdate(req.user._id, updates, { returnDocument: "after", runValidators: true });
    req.app.get("io").emit("usersChanged");
    res.json({ success: true, user });
}
