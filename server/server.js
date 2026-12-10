import "./lib/config.js";
import express from "express";
import cors from "cors";
import http from "node:http";
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import mongoose from "mongoose";
import { Server } from "socket.io";
import { connectDB } from "./lib/db.js";
import { authenticate } from "./middleware/auth.js";
import userRouter from "./routes/userRoutes.js";
import messageRouter from "./routes/messageRoutes.js";

const app = express();
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: "*" } });
app.set("io", io);
app.set("httpServer", server);

io.use(async (socket, next) => {
    try {
        const user = await authenticate(socket.handshake.auth.token);
        socket.data.userId = String(user._id);
        next();
    } catch {
        next(new Error("Please sign in again."));
    }
});

const online = new Map();
io.on("connection", socket => {
    const id = socket.data.userId;
    socket.join(id);
    online.set(id, (online.get(id) || 0) + 1);
    io.emit("getOnlineUsers", [...online.keys()]);
    socket.on("disconnect", () => {
        const remaining = online.get(id) - 1;
        if (remaining) online.set(id, remaining);
        else online.delete(id);
        io.emit("getOnlineUsers", [...online.keys()]);
    });
});

app.use(cors());
app.use(express.json({ limit: "4mb" }));
app.get("/api/status", (req, res) => res.send("Server is live"));
app.use("/api/auth", userRouter);
app.use("/api/messages", messageRouter);
app.use("/api", (req, res) => res.status(404).json({ success: false, message: "Unknown API route" }));

const index = fileURLToPath(new URL("../client/dist/index.html", import.meta.url));
if (existsSync(index)) {
    app.use(express.static(fileURLToPath(new URL("../client/dist", import.meta.url))));
    app.get(["/", "/login", "/profile"], (req, res) => res.sendFile(index));
}
app.use((err, req, res, next) => {
    if (res.headersSent) return next(err);
    const status = err.status || 500;
    const message = status === 413 ? "The upload is too large." : status < 500 ? err.message : "The request could not be completed.";
    res.status(status).json({ success: false, message });
});

await connectDB();
if (!process.env.VERCEL || process.env.CONVOX_LOCAL === "1") {
    const port = Number(process.env.PORT || 5000);
    await new Promise((resolve, reject) => {
        server.once("error", reject);
        server.listen(port, process.env.HOST, resolve);
    });
    console.log(`ConvoX is running at http://localhost:${server.address().port}`);
    const close = () => {
        io.close();
        mongoose.disconnect();
    };
    process.once("SIGTERM", close);
    process.once("SIGINT", close);
}

export default app;
