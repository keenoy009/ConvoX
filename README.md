<div align="center">

<img src="client/public/convologo.png" alt="ConvoX logo" width="96" />

# ConvoX

**Real-time one-to-one chat built with React, Express, Socket.IO and MongoDB.**

[![Live demo](https://img.shields.io/badge/demo-live-7c3aed?logo=render&logoColor=white)](https://convox-g5dt.onrender.com)
[![CI](https://github.com/keenoy009/ConvoX/actions/workflows/ci.yml/badge.svg)](https://github.com/keenoy009/ConvoX/actions/workflows/ci.yml)
![Node.js](https://img.shields.io/badge/node-24-339933?logo=nodedotjs&logoColor=white)
![React](https://img.shields.io/badge/react-19-61dafb?logo=react&logoColor=black)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

[**Live demo**](https://convox-g5dt.onrender.com) · [Deployment guide](docs/deployment.md) · [Report a bug](https://github.com/keenoy009/ConvoX/issues)

</div>

![ConvoX showing a conversation, the contact list and shared media](docs/chat-preview.jpg)

> The demo runs on Render's free plan, so the first request after a quiet spell can take up to a minute while the server wakes up. Create two accounts (one in a private window) to chat with yourself.

## Features

- **Instant messaging.** Messages are saved to MongoDB and pushed to both participants over WebSockets, so every open tab and device updates at once.
- **Online presence.** A green dot shows who is connected right now, across multiple tabs per user.
- **Unread counts.** Each contact shows how many messages you haven't read; opening the conversation marks them as seen.
- **Photo sharing.** Send JPG, PNG, GIF or WebP images up to 2 MB and browse a conversation's shared media.
- **Profiles.** Update your display name, bio and profile photo.
- **Conversation controls.** Delete your own messages or clear a whole conversation for both people.
- **Responsive.** Three-column layout on desktop, with a **Details** panel on mobile.

## Tech stack

| Layer | Tools |
| --- | --- |
| Frontend | React 19, Vite, Tailwind CSS 4, React Router, Axios, socket.io-client |
| Backend | Node.js 24, Express 5, Socket.IO 4, Mongoose 9 |
| Data | MongoDB (Atlas in production, an embedded MongoDB locally), optional Cloudinary for images |
| Security | bcrypt password hashing, JWT sessions, Helmet (CSP, HSTS), rate-limited sign-in, input validation |
| Quality | ESLint, Node test runner API tests, GitHub Actions CI |
| Hosting | Render Blueprint (`render.yaml`), one web service serving the API, sockets and the built frontend |

## Architecture

```text
 Browser (React SPA)
   │  REST  /api/auth/*  /api/messages/*      (JWT in the "token" header)
   │  WebSocket /socket.io                     (JWT in the handshake)
   ▼
 Express 5 + Socket.IO  ──────────────►  MongoDB Atlas
   • serves client/dist                    users, messages
   • one socket room per user              (images inline or on Cloudinary)
   • emits newMessage / usersChanged / conversationChanged / getOnlineUsers
```

The frontend and API share one origin in production, so there is no CORS setup and no separate frontend host. When a message is sent, the server stores it and emits `newMessage` to the sender's and recipient's rooms; clients then refresh the affected conversation and contact list.

## Getting started

**Requirements:** Node.js 22.13 or later (24 recommended, see [`.nvmrc`](.nvmrc)) and npm.

```sh
git clone https://github.com/keenoy009/ConvoX.git
cd ConvoX
npm run setup
npm start
```

Open [localhost:5000](http://localhost:5000). `npm start` builds the frontend and starts the server with an embedded MongoDB. No database setup or `.env` file is needed. The first launch downloads a MongoDB binary; local accounts, messages and the session key persist in `server/.local/`.

To use your own MongoDB instead, copy `server/.env.example` to `server/.env`, fill in `MONGODB_URI` and `JWT_SECRET`, and run `npm run start:configured`.

### Scripts

| Command (from the repository root) | What it does |
| --- | --- |
| `npm run setup` | Install client and server dependencies |
| `npm start` | Build the frontend and run everything locally with an embedded database |
| `npm run start:configured` | Build and run against the MongoDB in `server/.env` |
| `npm --prefix server run local` + `npm --prefix client run dev` | API on :5000 plus Vite hot reload on :5173 (two terminals) |
| `npm run lint` | Lint the frontend |
| `npm test` | Run the API test suite against a throwaway in-memory MongoDB |
| `npm run build` | Build the frontend into `client/dist` for Express to serve |

### Environment variables

| Variable | Required | Description |
| --- | --- | --- |
| `MONGODB_URI` | Yes | MongoDB connection string, including the database name (for example `.../convox?retryWrites=true`). |
| `JWT_SECRET` | Yes | Long random string used to sign sessions. Render generates one automatically. |
| `PORT` | No | Port to listen on. Defaults to `5000`; Render sets it for you. |
| `HOST` | No | Interface to bind. Render uses `0.0.0.0`. |
| `NODE_ENV` | No | Set to `production` in hosted environments. |
| `CLIENT_ORIGIN` | No | Comma-separated origins allowed by CORS, only if you host the frontend on another domain. |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | No | Set all three to store images on Cloudinary instead of in MongoDB. |

## API

All routes return JSON. Routes marked 🔒 need the `token` header returned by sign-up or login.

| Method | Route | Description |
| --- | --- | --- |
| `GET` | `/api/status` | Health check with database state |
| `POST` | `/api/auth/signup` | Create an account (`fullName`, `email`, `password`, `bio`) |
| `POST` | `/api/auth/login` | Sign in with `email` and `password` |
| `GET` | `/api/auth/check` 🔒 | Return the signed-in user |
| `PUT` | `/api/auth/update-profile` 🔒 | Update `fullName`, `bio` and optional `profilePic` |
| `GET` | `/api/messages/users` 🔒 | Contacts plus unread counts |
| `GET` | `/api/messages/:id` 🔒 | Conversation history (marks incoming messages as seen) |
| `POST` | `/api/messages/send/:id` 🔒 | Send `text` and/or `image` |
| `PUT` | `/api/messages/mark/:id` 🔒 | Mark one message as seen |
| `DELETE` | `/api/messages/delete-message/:id` 🔒 | Delete one of your messages |
| `DELETE` | `/api/messages/delete/:id` 🔒 | Clear a conversation |

## Project structure

```text
.
├── client/                   React frontend (Vite)
│   ├── public/               Favicon and background served from the site root
│   └── src/
│       ├── assets/           Icons and logos
│       ├── components/       Contact list, conversation, details sidebar
│       ├── context/          Auth session, socket and chat state
│       ├── lib/              Image reading and time formatting
│       └── pages/            Login, home and profile screens
├── server/                   Express + Socket.IO API
│   ├── controllers/          Account and message handlers
│   ├── lib/                  Config, database, media and token helpers
│   ├── middleware/           JWT authentication
│   ├── models/               Mongoose user and message schemas
│   ├── routes/               HTTP endpoints
│   ├── test/                 API tests (node:test)
│   ├── local.js              Starts an embedded MongoDB for local runs
│   └── server.js             App entry point
├── docs/                     Screenshot and deployment guide
├── .github/workflows/ci.yml  Lint, build and test on every push
└── render.yaml               Render Blueprint
```

## Deployment

ConvoX deploys to Render as a single free web service from [`render.yaml`](render.yaml), backed by a free MongoDB Atlas cluster. Every push to `main` redeploys automatically. See the [deployment guide](docs/deployment.md) for step-by-step instructions.

## License

[MIT](LICENSE) © Keenoy Monteiro

## Author

**Keenoy Monteiro** · [GitHub](https://github.com/keenoy009) · [LinkedIn](https://www.linkedin.com/in/keenoy-monteiro-08803b276/)
