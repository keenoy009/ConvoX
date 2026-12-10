import mongoose from "mongoose";
import Message from "../models/Message.js";
import User from "../models/User.js";
import { storeImage } from "../lib/cloudinary.js";

function conversation(a, b) {
    return { $or: [{ senderId: a, receiverId: b }, { senderId: b, receiverId: a }] };
}

export async function getUsersForSidebar(req, res) {
    const me = req.user._id;
    const [users, counts] = await Promise.all([
        User.find({ _id: { $ne: me } }).select("-password"),
        Message.aggregate([
            { $match: { receiverId: me, seen: false } },
            { $group: { _id: "$senderId", count: { $sum: 1 } } },
        ]),
    ]);
    const unseenMessages = Object.fromEntries(counts.map(({ _id, count }) => [String(_id), count]));
    res.json({ success: true, users, unseenMessages });
}

export async function getMessages(req, res) {
    const me = req.user._id;
    const peer = req.params.id;
    const messages = await Message.find(conversation(me, peer)).sort({ createdAt: 1, _id: 1 }).lean();
    const unread = messages.filter(message => !message.seen && message.receiverId.equals(me));
    if (unread.length) {
        await Message.updateMany({ _id: { $in: unread.map(message => message._id) } }, { seen: true });
        for (const message of unread) message.seen = true;
        req.app.get("io").to(String(me)).emit("usersChanged");
    }
    res.json({ success: true, messages });
}

export async function markMessageAsSeen(req, res) {
    const result = await Message.updateOne({ _id: req.params.id, receiverId: req.user._id }, { seen: true });
    if (!result.matchedCount) return res.status(404).json({ success: false, message: "Message not found." });
    req.app.get("io").to(String(req.user._id)).emit("usersChanged");
    res.json({ success: true });
}

export async function sendMessage(req, res) {
    const { text, image } = req.body || {};
    const body = typeof text === "string" ? text.trim() : "";
    if (!body && !image) return res.status(400).json({ success: false, message: "Enter a message or choose an image." });
    const receiverId = req.params.id;
    const senderId = req.user._id;
    if (senderId.equals(receiverId) || !await User.exists({ _id: receiverId })) {
        return res.status(404).json({ success: false, message: "Recipient not found." });
    }
    const newMessage = await Message.create({
        senderId, receiverId, text: body || undefined, image: image ? await storeImage(image) : undefined,
    });
    req.app.get("io").to(String(senderId)).to(receiverId).emit("newMessage", newMessage);
    res.status(201).json({ success: true, newMessage });
}

export async function deleteMessage(req, res) {
    const message = await Message.findOneAndDelete({ _id: req.params.id, senderId: req.user._id });
    if (!message) return res.status(404).json({ success: false, message: "Message not found or not yours to delete." });
    const { senderId, receiverId } = message;
    req.app.get("io").to(String(senderId)).to(String(receiverId)).emit("conversationChanged", { senderId, receiverId });
    res.json({ success: true, message: "Message deleted" });
}

export async function deleteChat(req, res) {
    const senderId = req.user._id;
    const receiverId = req.params.id;
    await Message.deleteMany(conversation(senderId, receiverId));
    req.app.get("io").to(String(senderId)).to(receiverId).emit("conversationChanged", { senderId, receiverId });
    res.json({ success: true, message: "Chat deleted" });
}

export function validateId(req, res, next, id) {
    if (!mongoose.isObjectIdOrHexString(id)) return res.status(400).json({ success: false, message: "Invalid ID." });
    next();
}
