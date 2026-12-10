# ConvoX — Real-Time Chat Application

ConvoX is a full-stack real-time chat application built using the MERN stack. It enables users to communicate through a responsive messaging interface with real-time message delivery.

**Live Demo:** https://convo-x-phi.vercel.app/

## Features

- **Real-Time Messaging:** Send and receive messages using Socket.IO.
- **User Authentication:** Authenticate users before accessing protected functionality.
- **Conversation Management:** View users and interact through conversations.
- **Responsive Interface:** Access the application through a web-based interface.
- **Full-Stack Architecture:** Separate frontend and backend applications.

## Tech Stack

### Frontend
- React.js
- JavaScript
- HTML and CSS
- Vite

### Backend
- Node.js
- Express.js
- Socket.IO

### Development Tools
- Git and GitHub
- npm
- Vercel


## Project Structure

```text
LIVE_CHAT_APP/
├── client/
│   ├── public/
│   ├── src/
│   ├── context/
│   ├── package.json
│   └── vite.config.js
├── server/
│   ├── controllers/
│   ├── lib/
│   ├── middleware/
│   ├── models/
│   ├── routes/
│   └── package.json
├── .gitignore
└── README.md
```

## Getting Started

Use Node.js 22.13 or newer (Node.js 24 is tested) and npm. From the project root, run the setup command once, then start the app.

~~~sh
npm run setup
npm start
~~~

Open http://localhost:5000. Create an account, then use a private browser window to create a second one. Select the other account in the sidebar to chat.

### Local data

The default start command builds the client and serves it with the API and Socket.IO on the same port. It starts a private MongoDB process on loopback. On the first launch it downloads the MongoDB binary (about 882 MB on Windows). Later launches reuse the cached binary. Accounts, messages, uploaded images and the local session key persist in the ignored server/.local folder. This local database starts empty and is separate from any configured cloud database. Use Ctrl+C to stop.

### Use an existing MongoDB database

Set MONGODB_URI and JWT_SECRET in server/.env. For image uploads, also set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY and CLOUDINARY_API_SECRET. Set PORT to change the default port of 5000. Then run:

~~~sh
npm run start:configured
~~~

For frontend hot reload, start the API with npm --prefix server start (configured database) or npm --prefix server run local (local database). In another terminal run npm --prefix client run dev. Set VITE_BACKEND_URL in client/.env when using a separate API host or a custom API port.

For a hosted deployment, run the configured backend on a persistent Node.js host that supports Socket.IO connections. The client can use the same host or a separate static host with VITE_BACKEND_URL set at build time.

## Author

**Keenoy Monteiro**

- GitHub: https://github.com/keenoy009
- LinkedIn: https://www.linkedin.com/in/keenoy-monteiro-08803b276/
- LeetCode: https://leetcode.com/u/keenoy009/

---

Built as a full-stack web development project to explore real-time communication and client-server application architecture.