import "./lib/config.js";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import { rateLimit } from "express-rate-limit";
import http from "node:http";
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import mongoose from "mongoose";
import { Server } from "socket.io";
import { connectDB } from "./lib/db.js";
import { authenticate } from "./middleware/auth.js";
import userRouter from "./routes/userRoutes.js";
import messageRouter from "./routes/messageRoutes.js";

const production = process.env.NODE_ENV === "production";
// Only needed when the frontend is served from another origin. Same-origin deployments leave it unset.
const allowedOrigins = process.env.CLIENT_ORIGIN?.split(",").map(origin => origin.trim()).filter(Boolean);
const corsOptions = allowedOrigins?.length ? { origin: allowedOrigins } : null;

const app = express();
const server = http.createServer(app);
const io = new Server(server, corsOptions ? { cors: corsOptions } : {});
app.set("io", io);
app.set("httpServer", server);
// Render and most hosts sit behind one reverse proxy; trust it so rate limits see the real client IP.
app.set("trust proxy", 1);
app.disable("x-powered-by");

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

app.use(helmet({
    contentSecurityPolicy: {
        directives: {
            defaultSrc: ["'self'"],
            scriptSrc: ["'self'"],
            styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
            fontSrc: ["'self'", "https://fonts.gstatic.com"],
            imgSrc: ["'self'", "data:", "blob:", "https://res.cloudinary.com"],
            connectSrc: ["'self'", "ws:", "wss:"],
            objectSrc: ["'none'"],
            frameAncestors: ["'none'"],
            upgradeInsecureRequests: production ? [] : null,
        },
    },
}));
if (corsOptions) app.use(cors(corsOptions));
app.use(express.json({ limit: "4mb" }));

const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 30,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: { success: false, message: "Too many sign-in attempts. Try again in a few minutes." },
});
const apiLimiter = rateLimit({
    windowMs: 60 * 1000,
    limit: 300,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: { success: false, message: "Too many requests. Slow down and try again." },
});

app.get("/api/status", (req, res) => {
    const database = mongoose.connection.readyState === 1 ? "connected" : "disconnected";
    res.status(database === "connected" ? 200 : 503).json({ status: database === "connected" ? "ok" : "degraded", database, uptime: Math.round(process.uptime()) });
});
app.use("/api", apiLimiter);
app.use(["/api/auth/login", "/api/auth/signup"], authLimiter);
app.use("/api/auth", userRouter);
app.use("/api/messages", messageRouter);
app.use("/api", (req, res) => res.status(404).json({ success: false, message: "Unknown API route" }));

const dist = fileURLToPath(new URL("../client/dist", import.meta.url));
const index = `${dist}/index.html`;
if (existsSync(index)) {
    // Vite fingerprints everything under /assets, so those files can be cached forever.
    app.use("/assets", express.static(`${dist}/assets`, { immutable: true, maxAge: "1y", fallthrough: false }));
    app.use(express.static(dist, { index: false, maxAge: "1h" }));
    app.get(["/", "/login", "/profile"], (req, res) => {
        res.set("Cache-Control", "no-cache");
        res.sendFile(index);
    });
}
app.use((err, req, res, next) => {
    if (res.headersSent) return next(err);
    const status = err.status || err.statusCode || 500;
    if (status >= 500) console.error(err);
    const message = status === 413 ? "The upload is too large." : status < 500 ? err.message : "The request could not be completed.";
    res.status(status).json({ success: false, message });
});

await connectDB();
const port = Number(process.env.PORT || 5000);
await new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(port, process.env.HOST, resolve);
});
console.log(`ConvoX is running at http://localhost:${server.address().port}`);

let closing = false;
function shutdown(signal) {
    if (closing) return;
    closing = true;
    console.log(`${signal} received, closing connections.`);
    // io.close() also closes the HTTP server; local mode stops its database when that happens.
    io.close();
    mongoose.disconnect();
    setTimeout(() => process.exit(1), 10000).unref();
}
process.once("SIGTERM", () => shutdown("SIGTERM"));
process.once("SIGINT", () => shutdown("SIGINT"));

export default app;
