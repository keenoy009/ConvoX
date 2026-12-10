import { after, before, describe, test } from "node:test";
import assert from "node:assert/strict";
import { MongoMemoryServer } from "mongodb-memory-server-core";
import mongoose from "mongoose";
import { io as connect } from "socket.io-client";

let mongo;
let app;
let base;
const sockets = [];

async function api(path, { token, method = "GET", body } = {}) {
    const response = await fetch(base + path, {
        method,
        headers: { ...(body && { "Content-Type": "application/json" }), ...(token && { token }) },
        body: body && JSON.stringify(body),
    });
    return { status: response.status, headers: response.headers, data: await response.json() };
}

function listen(token) {
    const socket = connect(base, { auth: { token }, transports: ["websocket"] });
    sockets.push(socket);
    return new Promise((resolve, reject) => {
        socket.once("connect", () => resolve(socket));
        socket.once("connect_error", reject);
    });
}

before(async () => {
    mongo = await MongoMemoryServer.create({ instance: { ip: "127.0.0.1" } });
    Object.assign(process.env, {
        MONGODB_URI: mongo.getUri("convox-test"),
        JWT_SECRET: "test-secret",
        CONVOX_LOCAL: "1",
        HOST: "127.0.0.1",
        PORT: "0",
    });
    ({ default: app } = await import("../server.js"));
    base = `http://127.0.0.1:${app.get("httpServer").address().port}`;
});

after(async () => {
    for (const socket of sockets) socket.disconnect();
    app.get("io").close();
    await mongoose.disconnect();
    await mongo.stop();
});

describe("ConvoX API", () => {
    const alice = { fullName: "Alice", email: "alice@example.com", password: "secret1", bio: "Hi" };
    const bob = { fullName: "Bob", email: "bob@example.com", password: "secret2", bio: "Hey" };
    let aliceToken, bobToken, aliceId, bobId, messageId;

    test("reports a healthy database and sends security headers", async () => {
        const { status, data, headers } = await api("/api/status");
        assert.equal(status, 200);
        assert.equal(data.database, "connected");
        assert.match(headers.get("content-security-policy"), /default-src 'self'/);
        assert.equal(headers.get("x-powered-by"), null);
    });

    test("signs up two accounts without exposing password hashes", async () => {
        const a = await api("/api/auth/signup", { method: "POST", body: alice });
        const b = await api("/api/auth/signup", { method: "POST", body: bob });
        assert.equal(a.status, 201);
        assert.equal(b.status, 201);
        assert.equal(a.data.user.password, undefined);
        ({ token: aliceToken, user: { _id: aliceId } } = a.data);
        ({ token: bobToken, user: { _id: bobId } } = b.data);
    });

    test("rejects duplicate accounts and bad input", async () => {
        assert.equal((await api("/api/auth/signup", { method: "POST", body: alice })).status, 409);
        assert.equal((await api("/api/auth/signup", { method: "POST", body: { ...alice, email: "x@example.com", password: "123" } })).status, 400);
    });

    test("logs in only with the right password", async () => {
        assert.equal((await api("/api/auth/login", { method: "POST", body: { email: alice.email, password: "wrong" } })).status, 401);
        const { status, data } = await api("/api/auth/login", { method: "POST", body: { email: alice.email, password: alice.password } });
        assert.equal(status, 200);
        assert.ok(data.token);
    });

    test("protects authenticated routes", async () => {
        assert.equal((await api("/api/auth/check")).status, 401);
        assert.equal((await api("/api/auth/check", { token: "not-a-token" })).status, 401);
        const { status, data } = await api("/api/auth/check", { token: aliceToken });
        assert.equal(status, 200);
        assert.equal(data.user.email, alice.email);
    });

    test("delivers a new message to the recipient in real time", async () => {
        const socket = await listen(bobToken);
        const received = new Promise(resolve => socket.once("newMessage", resolve));
        const { status, data } = await api(`/api/messages/send/${bobId}`, { method: "POST", token: aliceToken, body: { text: "Hello Bob" } });
        assert.equal(status, 201);
        messageId = data.newMessage._id;
        const message = await received;
        assert.equal(message.text, "Hello Bob");
        assert.equal(message.senderId, aliceId);
    });

    test("tracks unread messages until the conversation is opened", async () => {
        let { data } = await api("/api/messages/users", { token: bobToken });
        assert.equal(data.unseenMessages[aliceId], 1);
        assert.ok(data.users.every(user => user.password === undefined));
        ({ data } = await api(`/api/messages/${aliceId}`, { token: bobToken }));
        assert.equal(data.messages.length, 1);
        assert.equal(data.messages[0].seen, true);
        ({ data } = await api("/api/messages/users", { token: bobToken }));
        assert.equal(data.unseenMessages[aliceId], undefined);
    });

    test("validates message input", async () => {
        assert.equal((await api(`/api/messages/send/${bobId}`, { method: "POST", token: aliceToken, body: { text: "   " } })).status, 400);
        assert.equal((await api("/api/messages/send/not-an-id", { method: "POST", token: aliceToken, body: { text: "hi" } })).status, 400);
        assert.equal((await api(`/api/messages/send/${aliceId}`, { method: "POST", token: aliceToken, body: { text: "me" } })).status, 404);
        assert.equal((await api(`/api/messages/send/${bobId}`, { method: "POST", token: aliceToken, body: { image: "data:text/html;base64,AAAA" } })).status, 400);
    });

    test("lets only the sender delete a message", async () => {
        assert.equal((await api(`/api/messages/delete-message/${messageId}`, { method: "DELETE", token: bobToken })).status, 404);
        assert.equal((await api(`/api/messages/delete-message/${messageId}`, { method: "DELETE", token: aliceToken })).status, 200);
        const { data } = await api(`/api/messages/${bobId}`, { token: aliceToken });
        assert.equal(data.messages.length, 0);
    });

    test("returns JSON for unknown API routes", async () => {
        const { status, data } = await api("/api/nope");
        assert.equal(status, 404);
        assert.equal(data.success, false);
    });
});
